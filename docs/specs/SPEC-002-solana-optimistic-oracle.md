---
title: SPEC-002-SOLANA-OPTIMISTIC-ORACLE
name: Solana-Native UMA-Inspired Optimistic Oracle Specification (v1 Lite)
status: draft
category: Standards Track (Solana / Anchor)
contributors: You Can Do Politics Contributors
prd_reference: docs/product-overview.md
---

## Abstract

This specification defines `ycdp_oracle`, a standalone, modular Rust/Anchor Optimistic Oracle inspired by UMA Optimistic Oracle V3 and adapted natively to Solana's PDA account model. Isolating the oracle into its own program allows future upgrades (such as staked commit-reveal arbitration committees or verified institutional resolvers) without modifying `ycdp_platform` (`SPEC-001`) or `sparkfun-labs/pm-amm`.

## Motivation

Prediction markets whose real-world evidence has not yet materialized require permissionless, evidence-backed resolution without centralized manual gatekeeping. Separating `ycdp_oracle` into its own Anchor program establishes a clean boundary: callers register requests with a `criteria_hash` and callback target, independent resolvers post bonded IPFS CID proposals, disputers challenge invalid claims within a liveness window, and finalization triggers settlement CPIs.

### Approved Solana Architecture Posture
- **Token Standard**: `anchor_spl::token_interface` (`transfer_checked`) is used for all USDC bond escrow and payout transfers.
- **Non-Custodial Bond Security**: `admin` and `arbitrator` have no instruction capable of withdrawing escrowed proposer/disputer bonds outside valid finalization or dispute resolution paths.
- **Permanent Historical Auditability**: `OracleRequest` PDAs remain on-chain permanently after finalization (never closed), preserving an immutable audit trail of every proposal CID, dispute CID, proposer, disputer, and final outcome.
- **Deterministic Account Space**: All identifiers (`external_request_id`, `criteria_hash`, `proposal_cid`, `dispute_cid`) use fixed-size byte arrays (`[u8; 32]` / `[u8; 64]`).

## Specification

The key words "MUST", "MUST NOT", "REQUIRED", "SHALL", "SHALL NOT", "SHOULD", "SHOULD NOT", "RECOMMENDED", "MAY", and "OPTIONAL" in this document are to be interpreted as described in [RFC 2119](https://datatracker.ietf.org/doc/html/rfc2119).

---

### 1. Account Topology, PDA Derivations & Byte Space

All PDAs MUST store their canonical `bump: u8` on `init` and verify `bump = account.bump` on subsequent calls (`REQ-ORC-PDA-01`).

| Account Struct | PDA Seeds | Payer | Exact Space (`8 + InitSpace`) | Lifecycle / Close Policy |
| :--- | :--- | :--- | :--- | :--- |
| `OracleConfig` | `[b"oracle_config"]` | `admin` | `8 + 32 + 32 + 32 + 8 + 8 + 2 + 1 + 1 = 124 bytes` | Never closed |
| `OracleRequest` | `[b"oracle_req", caller_program.key().as_ref(), external_request_id.as_ref()]` | `payer` | `8 + 32 + 32 + 32 + 32 + 32 + 32 + 32 + 32 + 64 + 64 + 8 + 8 + 8 + 8 + 1 + 1 + 1 + 1 = 428 bytes` | Permanent historical record (Never closed) |
| `OracleBondVault` (ATA/PDA) | `[b"bond_vault", oracle_request.key().as_ref()]` | `payer` | SPL Token Account (`165 bytes`) | Authority = `oracle_request` PDA |

```rust
use anchor_lang::prelude::*;

#[account]
#[derive(InitSpace)]
pub struct OracleConfig {
    pub admin: Pubkey,                   // 32 - multisig/admin authority
    pub default_arbitrator: Pubkey,      // 32 - designated v1 arbitration authority (upgradeable hook)
    pub bond_mint: Pubkey,               // 32 - USDC mint for proposer/disputer bonds
    pub min_bond_usdc: u64,              // 8  - minimum allowed bond floor
    pub min_liveness_secs: i64,          // 8  - minimum allowed challenge window (seconds)
    pub disputer_slash_reward_bps: u16,  // 2  - % of losing bond awarded to winning party (e.g., 5000-10000)
    pub paused: bool,                    // 1  - pauses new requests only (never blocks finalization/disputes)
    pub bump: u8,                        // 1
}

#[account]
#[derive(InitSpace)]
pub struct OracleRequest {
    pub external_request_id: [u8; 32],   // 32 - e.g., platform_market_id
    pub criteria_hash: [u8; 32],         // 32 - SHA-256 of canonical public JSON Resolver Requirements
    pub caller_program: Pubkey,          // 32 - e.g., ycdp_platform program ID
    pub target_market: Pubkey,           // 32 - e.g., MarketRegistry PDA
    pub target_pm_amm_pool: Pubkey,      // 32 - linked pm-amm pool for settlement CPI
    pub proposer: Pubkey,                // 32 - Pubkey::default() until proposed
    pub disputer: Pubkey,                // 32 - Pubkey::default() until disputed
    pub arbitrator: Pubkey,              // 32 - snapshotted arbitration authority / policy address
    pub proposal_cid: [u8; 64],          // 64 - UTF-8 padded IPFS CID of proposer evidence
    pub dispute_cid: [u8; 64],           // 64 - UTF-8 padded IPFS CID of disputer counter-evidence
    pub bond_amount_usdc: u64,           // 8  - required proposer & disputer USDC bond
    pub proposed_at_ts: i64,             // 8  - unix timestamp of proposal
    pub liveness_secs: i64,              // 8  - challenge window duration in seconds
    pub finalized_at_ts: i64,            // 8  - unix timestamp of finalization
    pub proposed_outcome: u8,            // 1  - 0=NONE, 1=YES, 2=NO, 3=INVALID
    pub final_outcome: u8,               // 1  - 0=NONE, 1=YES, 2=NO, 3=INVALID
    pub state: u8,                       // 1  - 0=PENDING, 1=PROPOSED, 2=DISPUTED, 3=FINALIZED
    pub bump: u8,                        // 1
}

#[error_code]
pub enum OracleError {
    #[msg("Caller is not authorized")]
    Unauthorized,
    #[msg("Oracle is paused for new requests")]
    OraclePaused,
    #[msg("Arithmetic overflow")]
    MathOverflow,
    #[msg("Invalid oracle state transition")]
    InvalidState,
    #[msg("Bond amount or liveness below protocol minimum")]
    InvalidParameters,
    #[msg("Invalid outcome value or empty IPFS CID")]
    InvalidProposalInput,
    #[msg("Liveness challenge window has not elapsed")]
    LivenessNotElapsed,
    #[msg("Liveness challenge window has expired")]
    LivenessExpired,
}
```

### 2. Optimistic Oracle Instruction Flows

#### Flow 1: Register Request (`register_request`)
- MUST verify `!oracle_config.paused`, `bond_amount_usdc >= oracle_config.min_bond_usdc`, and `liveness_secs >= oracle_config.min_liveness_secs` (`REQ-ORC-01`).
- MUST initialize `OracleRequest` (`state = PENDING`, `arbitrator = oracle_config.default_arbitrator`, zero base protocol reward) and `OracleBondVault` (`REQ-ORC-02`).

#### Flow 2: Bonded Outcome Proposal (`propose_outcome`)
- Permissionless—callable via Web UI or programmatic **Resolver API**.
- MUST verify `request.state == PENDING`, `proposed_outcome in {1..=3}` (`YES`, `NO`, `INVALID`), and `proposal_cid` is non-empty (`REQ-ORC-03`).
- MUST transfer `request.bond_amount_usdc` from `proposer` into `OracleBondVault` via `token_interface::transfer_checked`, set `proposer`, `proposal_cid`, `proposed_at_ts = Clock::get()?.unix_timestamp`, and `state = PROPOSED` (`REQ-ORC-04`).

#### Flow 3: Bonded Dispute (`dispute_outcome`)
- Permissionless within liveness window—callable via Web UI or **Resolver API**.
- MUST verify `request.state == PROPOSED`, `now < proposed_at_ts.checked_add(liveness_secs)`, and non-empty `dispute_cid` (`REQ-ORC-05`).
- MUST transfer matching `request.bond_amount_usdc` from `disputer` into `OracleBondVault`, record `disputer` and `dispute_cid`, and transition `state = DISPUTED` (`REQ-ORC-06`).

#### Flow 4: Unchallenged Finalization (`finalize_unchallenged`)
- Permissionless once liveness elapses.
- MUST verify `request.state == PROPOSED` and `now >= proposed_at_ts.checked_add(liveness_secs)` (`REQ-ORC-07`).
- MUST set `state = FINALIZED`, `final_outcome = proposed_outcome`, `finalized_at_ts = now`, return `bond_amount_usdc` from `OracleBondVault` to `proposer`, and execute settlement CPIs (`ycdp_platform::on_oracle_finalized` to release the market's **Resolver Pool** + `pm-amm::resolve_market`) (`REQ-ORC-08`).

#### Flow 5: Dispute Arbitration (`resolve_dispute`)
- MUST verify `signer == request.arbitrator` and `request.state == DISPUTED` and `final_outcome in {1..=3}` (`REQ-ORC-09`).
- MUST set `state = FINALIZED`, `finalized_at_ts = now`:
  - If `final_outcome == proposed_outcome`: `proposer` is the **Successful Resolver** (receives own bond + slashed disputer bond share).
  - Otherwise: `disputer` is the **Successful Resolver** (receives own bond + slashed proposer bond share).
- MUST execute settlement CPIs (`ycdp_platform::on_oracle_finalized` + `pm-amm::resolve_market`) (`REQ-ORC-10`).

---

### 3. State Transitions

```text
  PENDING ──(propose_outcome + USDC bond + IPFS CID)──► PROPOSED
                                                           │
                  ┌──(now >= proposed_at + liveness)───────┤
                  │                                        │ (dispute_outcome + USDC bond + CID)
                  ▼                                        ▼
             FINALIZED ◄──────(resolve_dispute)──────── DISPUTED
                  │
                  └──(CPI ycdp_platform::on_oracle_finalized + pm-amm::resolve_market)
```

---

### 4. Normative Requirement Checklist (`REQ-*`)

| Req ID | Section | Keyword | Normative Requirement | Rationale |
| :--- | :--- | :--- | :--- | :--- |
| `REQ-ORC-PDA-01` | `§1` | MUST | Every PDA MUST store canonical bump on `init` and verify `bump = account.bump` thereafter. | Prevents bump spoofing |
| `REQ-ORC-PDA-02` | `§1` | MUST NOT | `OracleRequest` PDAs MUST NOT be closed after finalization. | Immutable evidence/outcome audit trail |
| `REQ-ORC-SEC-01` | `§Motivation` | MUST NOT | `admin`/`arbitrator` MUST NOT withdraw escrowed bonds outside valid finalization/dispute paths. | Non-custodial bond safety |
| `REQ-ORC-01` | `§2 Flow 1` | MUST | `register_request` MUST enforce `min_bond_usdc` and `min_liveness_secs`. | Prevents zero-bond spam |
| `REQ-ORC-03` | `§2 Flow 2` | MUST | `propose_outcome` MUST require `state == PENDING`, valid outcome, non-empty `proposal_cid`, and escrowed USDC bond. | Evidence-backed optimistic security |
| `REQ-ORC-05` | `§2 Flow 3` | MUST | `dispute_outcome` MUST only succeed strictly within `proposed_at_ts + liveness_secs` with matching bond + `dispute_cid`. | Deterministic challenge window |
| `REQ-ORC-07` | `§2 Flow 4` | MUST | `finalize_unchallenged` MUST require `now >= proposed_at_ts + liveness_secs` and return bond + trigger settlement CPIs. | Trustless unchallenged settlement |
| `REQ-ORC-09` | `§2 Flow 5` | MUST | `resolve_dispute` MUST verify `signer == request.arbitrator`, slash losing bond, reward winner, and trigger settlement CPIs. | Modular arbitration upgrade path |

## Security Considerations

- **Monotonic State Machine**: `state` transitions strictly forward (`PENDING -> PROPOSED -> [DISPUTED ->] FINALIZED`), preventing duplicate finalization or re-proposal attacks.
- **Modular Escalation Upgrade Path**: Snapshotting `request.arbitrator` per request enables swapping in a staked commit-reveal DVM program PDA in v2 without breaking in-flight v1 requests.

## Copyright

Copyright and related rights waived via [CC0](https://creativecommons.org/publicdomain/zero/1.0/).

## References

- [UMA Optimistic Oracle V3](https://github.com/UMAprotocol/protocol)
- [SPEC-001 Solana Platform Program](./SPEC-001-solana-platform-program.md)
