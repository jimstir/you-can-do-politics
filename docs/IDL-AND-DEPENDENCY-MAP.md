# Anchor IDL & Full-Stack Dependency Map (Solana)

> **Purpose**: Tracks how every Anchor instruction, PDA `#[account]` struct, custom `#[error_code]`, and `#[event]` connects to Codama-generated `@solana/kit` bindings, off-chain indexers, and Card-Grid UI components (`skills/solana-idl-and-client`).

---

## 1. Program & IDL Registry

| Program Crate | Source Path | Compiled IDL Path | Stage 4 Security Status | Devnet / Mainnet Program ID |
| :--- | :--- | :--- | :--- | :--- |
| *Example: `treasury_vault`* | `programs/treasury_vault/src/lib.rs` | `target/idl/treasury_vault.json` | `UNLOCKED / LOCKED` | `TBD` |

---

## 2. Instruction, PDA Account, Error & Event Consumer Lineage

| Program Member | Type | PDA Seeds / Discriminator | COSS `REQ-*` | Off-Chain / Indexer Consumer | `@solana/kit` / Codama Binding | UI Component / Modal |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| *e.g. `VaultState`* | `#[account]` | `[b"vault", mint, creator]` | `REQ-PDA-01` | — | `fetchVaultState` | `VaultCard.tsx` + Modal Stage 1 |
| *e.g. `deposit`* | `instruction` | — | `REQ-FLOW1-01..03` | — | `getDepositInstructionAsync` | `DepositVaultModal.tsx` (Stage 2) |
| *e.g. `DepositedEvent`* | `#[event]` | — | `REQ-FLOW1-03` | `indexer/heliusWebhook.ts` | `decodeDepositedEvent` | `VaultCard.tsx` |

| `ycdp_oracle` | `propose_outcome` / `dispute_outcome` | `apps/web/src/app/api/resolver/prepare-proposal/route.ts`, `prepare-dispute/route.ts` | `SPEC-003 §1.3` (`REQ-RES-02`) |
