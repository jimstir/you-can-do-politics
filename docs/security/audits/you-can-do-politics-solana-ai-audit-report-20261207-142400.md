# Solana Multi-Lens AI Security Audit Report — `you-can-do-politics`

- **Execution Mode**: `Mode: Orchestrator Sequential 12-Lens Fallback`
- **Audit Timestamp**: `2026-12-07 14:24:00 EST`
- **Read-Only Guarantee**: Zero `.rs` or `Cargo.toml` files were modified during this audit.

---

## 1. In-Scope Program Files

| Program | File | Lines |
| :--- | :--- | :--- |
| `ycdp_platform` | `programs/ycdp_platform/src/lib.rs` | 112 |
| `ycdp_platform` | `programs/ycdp_platform/src/state.rs` | 120 |
| `ycdp_platform` | `programs/ycdp_platform/src/errors.rs` | 18 |
| `ycdp_platform` | `programs/ycdp_platform/src/instructions/initialize_config.rs` | 91 |
| `ycdp_platform` | `programs/ycdp_platform/src/instructions/subscribe.rs` | 164 |
| `ycdp_platform` | `programs/ycdp_platform/src/instructions/create_market.rs` | 97 |
| `ycdp_platform` | `programs/ycdp_platform/src/instructions/trade.rs` | 160 |
| `ycdp_platform` | `programs/ycdp_platform/src/instructions/settle.rs` | 217 |
| `ycdp_oracle` | `programs/ycdp_oracle/src/lib.rs` | 87 |
| `ycdp_oracle` | `programs/ycdp_oracle/src/state.rs` | 81 |
| `ycdp_oracle` | `programs/ycdp_oracle/src/errors.rs` | 20 |
| `ycdp_oracle` | `programs/ycdp_oracle/src/instructions/initialize_oracle_config.rs` | 87 |
| `ycdp_oracle` | `programs/ycdp_oracle/src/instructions/register_request.rs` | 97 |
| `ycdp_oracle` | `programs/ycdp_oracle/src/instructions/propose_and_dispute.rs` | 185 |
| `ycdp_oracle` | `programs/ycdp_oracle/src/instructions/finalize.rs` | 212 |

---

## 2. Confirmed Findings by Severity

### [HIGH] `FIND-01` — Unconstrained Vault PDA & Recipient Owner Checks (`protocol_usdc_vault`, `market_fee_vault`, `resolver_usdc_ata`)
- **Lens**: Lens 1 (Signer/Owner Validation) & Lens 3 (PDA Substitution)
- **Location**: `programs/ycdp_platform/src/instructions/subscribe.rs:34-38`, `programs/ycdp_platform/src/instructions/settle.rs:28-32`
- **Exploit Scenario**: `SubscribeOrTopup::protocol_usdc_vault` only checks `token::mint = usdc_mint` without constraining `seeds` or `token::authority = global_config`. A malicious user can pass their own USDC ATA as `protocol_usdc_vault`, transferring USDC to themselves while receiving full on-chain `creation_allowance_usdc` and `trade_allowance_usdc` for free. Additionally, `OnOracleFinalized::resolver_usdc_ata` does not assert `resolver_usdc_ata.owner == successful_resolver`.
- **Recommended Fix**: Constrain `protocol_usdc_vault` with `seeds = [b"vault", b"sub_pool"], bump, token::authority = global_config`; constrain `market_fee_vault` with `seeds = [b"vault", b"fees", market_registry.key().as_ref()], bump, token::authority = global_config`; and require `ctx.accounts.resolver_usdc_ata.owner == successful_resolver`.

### [HIGH] `FIND-02` — Unbounded User-Supplied `max_positions_period` & `trade_unit_cap_usdc` in `subscribe_or_topup`
- **Lens**: Lens 7 (`init_if_needed` / Parameter Spoofing) & Lens 6 (Rent Draining)
- **Location**: `programs/ycdp_platform/src/instructions/subscribe.rs:64-110`
- **Exploit Scenario**: `subscribe_or_topup` accepts `max_positions_period: u16` and `trade_unit_cap_usdc: u64` directly from the user without bounding them to protocol-approved tiers. A user can pass `max_positions_period = u16::MAX` (65,535 permanent `SubscriberPosition` PDAs whose SOL rent is paid by `platform_signer`) and drain `platform_signer`'s SOL balance.
- **Recommended Fix**: Bound `max_positions_period` (e.g., derived from `trade_add_usdc / trade_unit_cap_usdc` and capped at a protocol maximum like `MAX_POSITIONS_PER_PERIOD = 100`) and enforce `trade_unit_cap_usdc > 0` whenever `trade_add_usdc > 0`.

### [MEDIUM] `FIND-03` — Missing Program-Owner Assertion on `OnOracleFinalized::oracle_request`
- **Lens**: Lens 1 (Owner Validation) & Lens 11 (`SPEC-001 REQ-STL-01`)
- **Location**: `programs/ycdp_platform/src/instructions/settle.rs:14`
- **Exploit Scenario**: `OnOracleFinalized` checks `has_one = oracle_request` and `Signer<'info>`, but does not verify `oracle_request.owner == &global_config.oracle_program`. If a misconfigured market ever registered an EOA as `oracle_request`, that EOA could finalize directly without `ycdp_oracle`.
- **Recommended Fix**: Add `constraint = oracle_request.owner == &global_config.oracle_program @ PlatformError::Unauthorized`.

### [MEDIUM] `FIND-04` — Stranded Remainder of Slashed Bond When `disputer_slash_reward_bps < 10_000`
- **Lens**: Lens 8 (Arithmetic & Accounting)
- **Location**: `programs/ycdp_oracle/src/instructions/finalize.rs:155-190`
- **Exploit Scenario**: When a dispute resolves with `disputer_slash_reward_bps < 10_000`, `OracleBondVault` holds `2 * bond_amount_usdc` while the winner receives `bond + (bond * slash_bps / 10_000)`, stranding the unallocated remainder permanently in `OracleBondVault`.
- **Recommended Fix**: Require `disputer_slash_reward_bps == 10_000` (100% of slashed bond to winner) or route the remainder to an arbitrator/treasury ATA in the same instruction.

### [LOW] `FIND-05` — Explicit `creator_subscription.user == creator_wallet.key()` Check
- **Lens**: Lens 1 (`UncheckedAccount` Defense-in-Depth)
- **Location**: `programs/ycdp_platform/src/instructions/create_market.rs:23-31`
- **Recommended Fix**: Add `constraint = creator_subscription.user == creator_wallet.key() @ PlatformError::Unauthorized` on `creator_subscription`.

---

## 3. Summary Table

| Severity | Count | Finding IDs |
| :--- | :--- | :--- |
| **Critical** | 0 | — |
| **High** | 2 | `FIND-01`, `FIND-02` |
| **Medium** | 2 | `FIND-03`, `FIND-04` |
| **Low** | 1 | `FIND-05` |

---

## 4. AI Security Audit Disclaimer
This report is generated by an automated multi-lens AI security auditor (`solana-audit-house-rules`) and does not replace a formal human third-party smart-contract audit prior to mainnet production with real user funds.
