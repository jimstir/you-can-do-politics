---
title: SPEC-001-SOLANA-PLATFORM-PROGRAM
name: You Can Do Politics — Solana Platform Program (Subscriptions, Registry & pm-AMM Wrapper)
status: draft
category: Standards Track (Solana / Anchor)
contributors: You Can Do Politics Contributors
prd_reference: docs/product-overview.md
---

## Abstract

This specification defines the `ycdp_platform` Rust/Anchor program for **You Can Do Politics**, managing USDC subscriptions and modular allowances, platform-controlled market registration and `sparkfun-labs/pm-amm` CPI integration, Creator-to-Resolver fee splits, and permanent `SubscriberPosition` PDAs. Optimistic market resolution is isolated in `SPEC-002` (`ycdp_oracle`).

## Motivation

Isolating platform subscription/market economics (`ycdp_platform`) from optimistic resolution (`ycdp_oracle`, `SPEC-002`) allows the UMA-inspired oracle to evolve independently while keeping `sparkfun-labs/pm-amm`'s AMM invariant untouched.

### Approved Solana Architecture Posture
- **Token Standard**: `anchor_spl::token_interface` (`transfer_checked`) is used for all protocol USDC vault transfers, preserving legacy SPL Token compatibility for `sparkfun-labs/pm-amm` CPIs.
- **Admin & Execution Authority**: Multisig `admin` controls global config (pause flag, fee bounds, oracle program ID) and `PlatformSigner` (`Coinbase CDP Server Wallet`) executes market deployment and subscriber allowance co-signing. Neither `admin` nor `PlatformSigner` can withdraw user Creator fees, Resolver Pools, or winning redemptions.
- **Permanent Historical Auditability**: `MarketRegistry` and `SubscriberPosition` PDAs remain on-chain permanently (never closed after settlement). Rent for `SubscriberPosition` PDAs is budgeted within each subscription tier's monthly position cap.
- **Deterministic Account Space**: All on-chain IDs (`platform_market_id`, `criteria_hash`) use fixed-size `[u8; 32]` arrays so `8 + InitSpace` is 100% deterministic.

## Specification

The key words "MUST", "MUST NOT", "REQUIRED", "SHALL", "SHALL NOT", "SHOULD", "SHOULD NOT", "RECOMMENDED", "MAY", and "OPTIONAL" in this document are to be interpreted as described in [RFC 2119](https://datatracker.ietf.org/doc/html/rfc2119).

---

### 1. Account Topology, PDA Derivations & Byte Space

All PDAs MUST derive canonical bumps on `init`, store `bump: u8`, and verify `bump = account.bump` on every subsequent instruction (`REQ-PDA-01`).

| Account Struct | PDA Seeds | Payer | Exact Space (`8 + InitSpace`) | Lifecycle / Close Policy |
| :--- | :--- | :--- | :--- | :--- |
| `GlobalConfig` | `[b"config"]` | `admin` | `8 + 32 + 32 + 32 + 32 + 32 + 8 + 2 + 1 + 1 = 180 bytes` | Never closed |
| `SubscriptionAccount` | `[b"sub", user.key().as_ref()]` | `user` | `8 + 32 + 8 + 8 + 8 + 8 + 8 + 8 + 2 + 2 + 1 + 1 = 94 bytes` | Never closed |
| `MarketRegistry` | `[b"market", platform_market_id.as_ref()]` | `platform_signer` | `8 + 32 + 32 + 32 + 32 + 32 + 32 + 8 + 8 + 8 + 2 + 2 + 1 + 1 + 1 = 231 bytes` | Permanent historical record (Never closed) |
| `SubscriberPosition` | `[b"sub_pos", market.key().as_ref(), user.key().as_ref()]` | `platform_signer` | `8 + 32 + 32 + 8 + 8 + 8 + 1 + 1 + 1 = 99 bytes` | Permanent historical record (Never closed) |
| `ProtocolUsdcVault` (ATA/PDA) | `[b"vault", b"sub_pool"]` / `[b"vault", b"fees", market.key().as_ref()]` | `admin` / `platform_signer` | SPL Token Account (`165 bytes`) | Owned by token program; authority = PDA |

```rust
use anchor_lang::prelude::*;

#[account]
#[derive(InitSpace)]
pub struct GlobalConfig {
    pub admin: Pubkey,               // 32 - multisig/admin authority
    pub platform_signer: Pubkey,     // 32 - Coinbase CDP Server Wallet authority
    pub oracle_program: Pubkey,      // 32 - SPEC-002 ycdp_oracle program ID
    pub usdc_mint: Pubkey,           // 32 - collateral & subscription mint
    pub pm_amm_program: Pubkey,      // 32 - sparkfun-labs/pm-amm program ID
    pub base_sub_fee_usdc: u64,      // 8  - fixed base subscription profit portion (6 decimals)
    pub max_creator_fee_bps: u16,    // 2  - upper bound on creator-configured fee (e.g., 500 = 5%)
    pub paused: bool,                // 1  - pauses new markets/trades (never blocks withdrawals)
    pub bump: u8,                    // 1
}

#[account]
#[derive(InitSpace)]
pub struct SubscriptionAccount {
    pub user: Pubkey,                    // 32 - user's MetaMask/Phantom wallet
    pub creation_allowance_usdc: u64,    // 8  - remaining USDC for micro-seeding new markets
    pub trade_allowance_usdc: u64,       // 8  - remaining USDC for capped subscriber trades
    pub trade_unit_cap_usdc: u64,        // 8  - fixed capped USDC amount per allowance trade
    pub reward_ledger_usdc: u64,         // 8  - accrued winnings (offsets next sub first; surplus redeemable)
    pub period_end_ts: i64,              // 8  - current billing cycle expiration
    pub monthly_base_due_usdc: u64,      // 8  - base renewal cost offsettable by reward_ledger_usdc
    pub positions_used_period: u16,      // 2  - positions opened this billing cycle
    pub max_positions_period: u16,       // 2  - tier cap on monthly positions (budgets permanent PDA rent)
    pub active: bool,                    // 1
    pub bump: u8,                        // 1
}

#[account]
#[derive(InitSpace)]
pub struct MarketRegistry {
    pub platform_market_id: [u8; 32],    // 32 - canonical off-chain platform UUID/hash
    pub criteria_hash: [u8; 32],         // 32 - SHA-256 of canonical public JSON (excludes internal tags)
    pub creator_wallet: Pubkey,          // 32 - attributed Market Creator wallet
    pub pm_amm_pool: Pubkey,             // 32 - linked sparkfun-labs/pm-amm pool address
    pub oracle_request: Pubkey,          // 32 - linked SPEC-002 OracleRequest PDA
    pub resolver_wallet: Pubkey,         // 32 - Pubkey::default() until finalized; Successful Resolver
    pub initial_seed_usdc: u64,          // 8  - micro-seed funded from creator's creation_allowance_usdc
    pub accrued_creator_fees: u64,       // 8  - claimable USDC creator fee balance
    pub accrued_resolver_pool: u64,      // 8  - accumulated USDC resolver bounty (0 base subsidy)
    pub creator_fee_bps: u16,            // 2  - creator-configured fee bps (<= max_creator_fee_bps)
    pub resolver_fee_share_bps: u16,     // 2  - creator-configured % of creator fee -> Resolver Pool (0..=10000)
    pub pool_variant: u8,                // 1  - 0 = STATIC (open-ended), 1 = DYNAMIC (fixed deadline)
    pub status: u8,                      // 1  - 0=OPEN, 1=RESOLVED, 2=SETTLED
    pub bump: u8,                        // 1
}

#[account]
#[derive(InitSpace)]
pub struct SubscriberPosition {
    pub market: Pubkey,                  // 32 - MarketRegistry PDA
    pub user: Pubkey,                    // 32 - subscriber's MetaMask/Phantom wallet
    pub total_usdc_spent: u64,           // 8  - cumulative capped USDC spent
    pub yes_shares: u64,                 // 8  - outcome YES shares held in PDA custody
    pub no_shares: u64,                  // 8  - outcome NO shares held in PDA custody
    pub settled: bool,                   // 1  - prevents duplicate settlement
    pub credited_to_ledger: bool,        // 1  - confirms payout routed to SubscriptionAccount.reward_ledger_usdc
    pub bump: u8,                        // 1
}

#[error_code]
pub enum PlatformError {
    #[msg("Caller is not authorized for this instruction")]
    Unauthorized,
    #[msg("Protocol is currently paused")]
    ProtocolPaused,
    #[msg("Arithmetic overflow or division by zero")]
    MathOverflow,
    #[msg("Invalid fee or resolver share basis points")]
    InvalidFeeConfig,
    #[msg("Insufficient subscription allowance or monthly position cap reached")]
    AllowanceExceeded,
    #[msg("Invalid market lifecycle state")]
    InvalidLifecycleState,
    #[msg("No claimable balance available")]
    NothingToClaim,
}
```

### 2. End-to-End Platform Flows

#### Flow 1: USDC Subscription Purchase / Renewal (`subscribe_or_topup`)
1. **Preconditions**: Connected user wallet (`MetaMask` or `Phantom`, `Signer`) with USDC; protocol not paused.
2. **Execution**:
   - MUST transfer `base_sub_fee_usdc` + predefined `creation_allowance_usdc` + optional `trade_allowance_usdc` via `token_interface::transfer_checked` (`REQ-SUB-01`).
   - On renewal when `reward_ledger_usdc > 0`, MUST apply `min(reward_ledger_usdc, monthly_base_due_usdc)` to offset renewal cost first (`REQ-SUB-02`).
   - MUST reset `positions_used_period = 0`, set `max_positions_period`, and update `period_end_ts` (`REQ-SUB-03`).

#### Flow 2: Platform-Controlled Market Deployment & Micro-Seeding (`create_market`)
1. **Execution**:
   - MUST verify `platform_signer == global_config.platform_signer` and `!global_config.paused` (`REQ-MKT-01`).
   - MUST verify `creator_fee_bps <= global_config.max_creator_fee_bps` and `resolver_fee_share_bps <= 10_000` (`REQ-MKT-02`).
   - MUST debit `initial_seed_usdc` from `creator`'s `SubscriptionAccount.creation_allowance_usdc` using `checked_sub` (`REQ-MKT-03`).
   - MUST initialize `MarketRegistry` (storing `platform_market_id`, `criteria_hash`, `creator_wallet`, fee config) and CPI `ycdp_oracle::register_request` (`SPEC-002`) + `sparkfun-labs/pm-amm` pool initialization with the `OracleRequest` PDA as pool resolution authority (`REQ-MKT-04`).

#### Flow 3: Direct Wallet Trade & Subscriber Allowance Trade (`execute_subscriber_trade`)
1. **Fee Split**: Swap fees MUST split into `accrued_creator_fees` and `accrued_resolver_pool` using checked `u128` math (`REQ-TRD-01`).
2. **Subscriber Allowance Trade (`0 SOL / 0 USDC` User Wallet)**:
   - Both `user` (`MetaMask`/`Phantom` `Signer`) AND `platform_signer` (`Coinbase CDP` `Signer` + SOL `feePayer`) MUST sign (`REQ-TRD-02`).
   - MUST enforce `trade_amount == sub.trade_unit_cap_usdc`, `sub.trade_allowance_usdc >= trade_amount`, and `sub.positions_used_period < sub.max_positions_period` (`REQ-TRD-03`).
   - MUST debit `sub.trade_allowance_usdc`, execute `pm-amm` swap CPI from Subscription Vault, call `.reload()?` post-CPI, and record shares inside permanent `SubscriberPosition` PDA (`REQ-TRD-04`).

#### Flow 4: Oracle Resolution Callback, Settlement & Claims
1. **`on_oracle_finalized`** (called strictly by `SPEC-002` `ycdp_oracle` PDA authority):
   - MUST verify caller matches `market.oracle_request` PDA owned by `global_config.oracle_program`, record `market.resolver_wallet = successful_resolver`, transfer `market.accrued_resolver_pool` to `successful_resolver`, and set `market.status = RESOLVED` (`REQ-STL-01`).
2. **`settle_subscriber_position`**:
   - MUST verify `market.status >= RESOLVED` and `!position.settled`, redeem winning shares from `pm-amm` into the Subscription Vault, set `position.settled = true` (leaving PDA permanently on-chain), and credit `SubscriptionAccount.reward_ledger_usdc` (`REQ-STL-02`).
3. **`redeem_surplus_rewards` & `claim_creator_fees`**:
   - MUST remain callable even when `global_config.paused == true`, transferring surplus `reward_ledger_usdc` (above `monthly_base_due_usdc`) to `user` and `accrued_creator_fees` strictly to `market.creator_wallet` (`REQ-STL-03`).

---

### 3. Normative Requirement Checklist (`REQ-*`)

| Req ID | Section | Keyword | Normative Requirement | Rationale |
| :--- | :--- | :--- | :--- | :--- |
| `REQ-PDA-01` | `§1` | MUST | Every PDA MUST store canonical bump on `init` and verify `bump = account.bump` thereafter. | Prevents bump spoofing & saves CUs |
| `REQ-PDA-02` | `§1` | MUST NOT | `MarketRegistry` and `SubscriberPosition` PDAs MUST NOT be closed after settlement. | Permanent historical auditability |
| `REQ-SEC-01` | `§Motivation` | MUST NOT | `admin` and `platform_signer` MUST NOT be able to withdraw creator fees, resolver pools, or user winnings. | Non-custodial user fund safety |
| `REQ-SUB-01` | `§2 Flow 1` | MUST | Subscriptions MUST transfer fixed USDC base fee + predefined allowance add-ons via `transfer_checked`. | Guarantees fixed profit + token safety |
| `REQ-SUB-02` | `§2 Flow 1` | MUST | Renewal MUST offset `monthly_base_due_usdc` from `reward_ledger_usdc` first. | Subscription-first reward accounting |
| `REQ-MKT-01` | `§2 Flow 2` | MUST | Only `platform_signer` MAY deploy markets via `create_market`. | Platform-controlled market quality |
| `REQ-MKT-02` | `§2 Flow 2` | MUST | `creator_fee_bps <= max_creator_fee_bps` and `resolver_fee_share_bps <= 10_000`. | Bounds fee extraction & math safety |
| `REQ-MKT-03` | `§2 Flow 2` | MUST | Initial micro-seed MUST be debited from `creator`'s `creation_allowance_usdc`. | Creator-funded micro-seeding |
| `REQ-TRD-02` | `§2 Flow 3` | MUST | Subscriber trades MUST require both `user` and `platform_signer` signatures. | Zero-balance user intent + gas sponsorship |
| `REQ-TRD-03` | `§2 Flow 3` | MUST | Subscriber trades MUST enforce `trade_unit_cap_usdc`, remaining allowance, and `max_positions_period`. | Capped exposure & PDA rent budgeting |
| `REQ-TRD-04` | `§2 Flow 3` | MUST | Post-CPI token accounts MUST call `.reload()?`; shares remain in `SubscriberPosition` PDA. | Prevents stale CPI state & ledger bypass |
| `REQ-STL-01` | `§2 Flow 4` | MUST | Only `global_config.oracle_program` MAY invoke `on_oracle_finalized` to release `accrued_resolver_pool`. | Prevents unauthorized resolver payout |
| `REQ-STL-03` | `§2 Flow 4` | MUST | Surplus reward withdrawal & creator fee claims MUST remain available when `paused == true`. | Prevents admin fund lockup |

## Security Considerations

- **CPI Target Validation**: Every CPI to `sparkfun-labs/pm-amm` and `ycdp_oracle` MUST verify program IDs against `global_config`.
- **Checked Math**: `overflow-checks = true` in workspace `[profile.release]` and checked `u64`/`u128` arithmetic everywhere.

## Copyright

Copyright and related rights waived via [CC0](https://creativecommons.org/publicdomain/zero/1.0/).

## References

- [sparkfun-labs/pm-amm](https://github.com/sparkfun-labs/pm-amm)
- [SPEC-002 Solana Optimistic Oracle](./SPEC-002-solana-optimistic-oracle.md)
