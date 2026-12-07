# Guided Workflow Stage Tracker (Solana / Anchor)

> **CRITICAL DIRECTIVE FOR AI AGENTS**:
> Read this file at the start of **every** turn (`AGENTS.md §1.3`) to verify completed prerequisites, catch accidentally skipped stages, update progress after approved executions, and prompt the developer with the exact **Next Recommended Stage**.

---

## 1. Current Stage Overview

- **Active Product / PRD Reference**: `docs/product-overview.md`
- **Current Active Stage**: `Stage 6 COMPLETE — Ready for Developer Commit, Localnet Test & Devnet Deploy`
- **Anchor IDL Lock Status**: `LOCKED (Stage 4 Security & FIND-01..05 Remediation Complete)`
- **Recommended Next Action**: Developer commits/pushes PR, runs **Localnet** (`solana-test-validator`) E2E verification, then deploys to **Solana Devnet** (with Mainnet migration path ready).

---

## 2. Stage Completion Checklist

| Stage | Name | Status | Primary Artifacts | Notes / Sign-Off |
| :--- | :--- | :--- | :--- | :--- |
| **Stage 0** | Project Workflow Scaffolding | `COMPLETE` | `AGENTS.md`, `.agents/`, `docs/ui-components.md` | Installed via `solana/scripts/setup-project.sh` |
| **Stage 1** | COSS Solana Spec Authoring | `COMPLETE` | `SPEC-001` (`ycdp_platform`), `SPEC-002` (`ycdp_oracle`), `SPEC-003` (Backend/MCP/UI) | Approved by developer; isolated UMA-lite oracle into `SPEC-002` |
| **Stage 2** | Two-Wave GitHub User Stories | `COMPLETE` | `docs/req/user-stories.md` (Wave 1: `US-0.1..0.3`; Wave 2: `US-1.1..1.3`, `US-2.1..2.3`) | Added to GitHub Issues by developer; 100% `REQ-*` coverage |
| **Stage 3** | Base & Functional Rust Programs | `COMPLETE` | `programs/ycdp_platform/`, `programs/ycdp_oracle/` | `US-0.1`, `US-1.1`, `US-1.2`, `US-1.3` complete (`cargo fmt`, `clippy -D warnings`, all unit tests pass) |
| **Stage 4** | Adversarial Solana Security | `COMPLETE` | `docs/security/audits/you-can-do-politics-solana-ai-audit-report-20261207-142400.md` | `FIND-01..05` remediated & verified; **IDL Status: LOCKED** |
| **Stage 5** | Codama / `@solana/kit` & Card-Grid UI | `COMPLETE` | `apps/web/` (`US-0.2`, `US-0.3`, `US-2.1`, `US-2.2`, `US-2.3`), `docs/ui-components.md` | `npx tsc --noEmit` passes; zero Summary Hub banners; MetaMask & Phantom supported |
| **Stage 6** | Pre-PR Conformance & Release | `COMPLETE` | `docs/AUDIT-EXECUTION-LOG.md`, Stage 6 Diff Review | Release order: **Localnet (`solana-test-validator`) → Devnet → Mainnet** (developer-controlled) |

---

## 3. Story Execution Progress

| Wave | Story / Issue ID | Summary | Cited Spec `§Section` & `REQ-*` | Stage 3/5 Build | Stage 4 Security | Stage 6 Diff Gate |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `Wave 1` | `US-0.1` | Anchor Workspace, Shared PDAs & Errors (`ycdp_platform` + `ycdp_oracle`) | `SPEC-001 §1`, `SPEC-002 §1` (`REQ-PDA-*`, `REQ-SEC-01`) | `COMPLETE` | `COMPLETE` | `PENDING` |
| `Wave 1` | `US-0.2` | Backend DB, SIWS Wallet Auth & `PlatformSigner` (`Coinbase CDP`) | `SPEC-003 §1.1-1.2` (`REQ-API-01..03`, `REQ-AUTH-01..02`) | `COMPLETE` | `N/A` | `PENDING` |
| `Wave 1` | `US-0.3` | Next.js Web Shell, Wallet Standard (`MetaMask`/`Phantom`) & Card-Grid Base | `SPEC-003 §3` (`REQ-UI-01..03`, `REQ-UI-07`) | `COMPLETE` | `N/A` | `PENDING` |
| `Wave 2` | `US-1.1` | USDC Subscriptions, Modular Allowances & Micro-Seeded Market Creation | `SPEC-001 §2 Flows 1-2` (`REQ-SUB-*`, `REQ-MKT-*`) | `COMPLETE` | `COMPLETE` | `PENDING` |
| `Wave 2` | `US-1.2` | Direct/Subscriber Trading, Fee Splits & Settlement Claims | `SPEC-001 §2 Flows 3-4` (`REQ-TRD-*`, `REQ-STL-*`) | `COMPLETE` | `COMPLETE` | `PENDING` |
| `Wave 2` | `US-1.3` | Standalone UMA-Lite Optimistic Oracle (`ycdp_oracle`) | `SPEC-002 §2 Flows 1-5` (`REQ-ORC-01..10`) | `COMPLETE` | `COMPLETE` | `PENDING` |
| `Wave 2` | `US-2.1` | Programmatic Resolver API & IPFS HTTPS Gateway | `SPEC-003 §1.3` (`REQ-RES-01..03`) | `COMPLETE` | `N/A` | `PENDING` |
| `Wave 2` | `US-2.2` | ChatGPT App (MCP Server — "Politics Portal") | `SPEC-003 §2` (`REQ-MCP-01..05`) | `COMPLETE` | `N/A` | `PENDING` |
| `Wave 2` | `US-2.3` | Web Platform Card-Grid Views, Two-Stage Modals & Copyable JSON | `SPEC-003 §1.1, §3` (`REQ-API-04`, `REQ-UI-04..06`) | `COMPLETE` | `N/A` | `PENDING` |
