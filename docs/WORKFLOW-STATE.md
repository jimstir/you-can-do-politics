# Guided Workflow Stage Tracker (Solana / Anchor)

> **CRITICAL DIRECTIVE FOR AI AGENTS**:
> Read this file at the start of **every** turn (`AGENTS.md §1.3`) to verify completed prerequisites, catch accidentally skipped stages, update progress after approved executions, and prompt the developer with the exact **Next Recommended Stage**.

---

## 1. Current Stage Overview

- **Active Product / PRD Reference**: `TBD`
- **Current Active Stage**: `Stage 1 — COSS / RFC-1 Solana Specification`
- **Anchor IDL Lock Status**: `UNLOCKED (Stage 4 Security Not Yet Completed)`
- **Recommended Next Action**: Share your PRD / product requirements in chat so the agent can propose Spec Topology and ask RFC 2119 + `SPL`/`Token-2022` calibration questions (`coss-spec-solana`).

---

## 2. Stage Completion Checklist

| Stage | Name | Status | Primary Artifacts | Notes / Sign-Off |
| :--- | :--- | :--- | :--- | :--- |
| **Stage 0** | Project Workflow Scaffolding | `COMPLETE` | `AGENTS.md`, `.agents/`, `docs/ui-components.md` | Installed via `solana/scripts/setup-project.sh` |
| **Stage 1** | COSS Solana Spec Authoring | `PENDING` | `docs/specs/SPEC-xxx.md` | Approve topology, PDA seeds/space, RFC 2119 & Token-2022 posture |
| **Stage 2** | Two-Wave GitHub User Stories | `PENDING` | Wave 1 (`Foundation`) + Wave 2 (`Feature`) Issues | Every story must cite `SPEC §Section` & `REQ-*` |
| **Stage 3** | Base & Functional Rust Programs | `PENDING` | `programs/*/src/*.rs`, LiteSVM `tests/` | Wave 1 before Wave 2; `cargo fmt`/`clippy` + LiteSVM pass |
| **Stage 4** | Adversarial Solana Security | `PENDING` | `cargo audit`, Trident `trident-tests/`, `docs/security/audits/*.md` | **Must complete before wiring live Stage 5 `@solana/kit` hooks** |
| **Stage 5** | Codama / `@solana/kit` & Card-Grid UI | `PENDING` | `src/lib/adapters/`, `src/components/`, `docs/ui-components.md` | Verify `npx tsc --noEmit` & zero Hub banners |
| **Stage 6** | Pre-PR Conformance & Release | `PENDING` | `docs/AUDIT-EXECUTION-LOG.md`, PR Summary | Developer controls commit, PR merge & `anchor deploy` |

---

## 3. Story Execution Progress

| Wave | Story / Issue ID | Summary | Cited Spec `§Section` & `REQ-*` | Stage 3/5 Build | Stage 4 Security | Stage 6 Diff Gate |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `Wave 1` | *Pending Stage 2* | — | — | `PENDING` | `N/A` | `PENDING` |
