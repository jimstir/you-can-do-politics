# Project Instructions for AI Coding Agents (Solana / Rust + Anchor)

> **Location**: Project root (`AGENTS.md`). Every AI agent working in this repository MUST follow these rules on every turn.

---

## 1. Guided Step-by-Step Execution Protocol (Non-Negotiable)

1. **Never Build Everything at Once**: Execute strictly **one stage or approved story slice** at a time.
2. **Never Auto-Commit, Auto-Push, or Auto-Deploy Programs**: Never run `git commit`, `git push`, `gh pr create`, `anchor deploy`, `anchor upgrade`, or `solana program deploy` unless explicitly instructed by the developer in the current chat message.
3. **Mandatory 5-Part Turn Loop**:
   - **Pre-Flight & Skipped-Stage Check**: Read `docs/WORKFLOW-STATE.md`, active COSS specs in `docs/specs/`, and (for UI work) `docs/ui-components.md`. If a prerequisite stage was skipped (e.g., coding before a COSS Spec exists, building Wave 2 features before Wave 1 foundation, or wiring live `@solana/kit` hooks before Stage 4 Security locks `target/idl/*.json`), **pause**, explain which stage was missed, and suggest running that stage first.
   - **Plan with Explicit Citations**: Present a concise Implementation Plan where every decision cites its governing COSS Spec `§Section` (`REQ-*` ID), GitHub Story `#ID`, and workflow skill.
   - **Wait for Approval**: Do not edit code until the developer approves the plan.
   - **Scoped Execution & Local Checks**: Implement only the approved plan, run non-destructive checks (`cargo clippy`, LiteSVM tests, `npx tsc --noEmit`), and update `docs/WORKFLOW-STATE.md`.
   - **Prompt Next Stage**: Conclude by stating what stage completed and recommending the exact **Next Stage**.

---

## 2. Mandatory Skill Routing (`.agents/skills/`)

| Stage / Task | Required Skill(s) | Core Rules |
| :--- | :--- | :--- |
| **Stage 1: Specs** | `coss-spec-solana` | Propose 1 vs. modular specs; ask RFC 2119 & `SPL`/`Token-2022` Qs; define PDA seeds/bumps, byte space (`INIT_SPACE`), flows & `REQ-*`. |
| **Stage 2: Stories** | `story-and-backlog-planner` | Wave 1 (`Foundation`) then Wave 2 (`Feature`); every story MUST cite COSS Spec `§Sections` & `REQ-*` IDs. |
| **Stage 3: Programs** | `solana-program-dev-and-security` (Phase A) | Anchor Rust (`overflow-checks = true`, checked math, canonical bumps, post-CPI `.reload()?`); `cargo fmt`/`clippy` + **LiteSVM** unit tests. |
| **Stage 4: Security** | `solana-program-dev-and-security` (Phase B) + `solana-audit-house-rules` | Run *after* LiteSVM unit tests pass: `cargo audit`, **Ackee Trident** fuzzing, and 12-Lens Read-Only Solana Audit (`.md` report only, no `.rs` edits). |
| **Stage 5: IDL / Client** | `solana-idl-and-client` | Sync locked `target/idl/*.json` via **Codama** + **`@solana/kit`** and `docs/IDL-AND-DEPENDENCY-MAP.md`. |
| **Stage 5: Frontend UI** | `ui-development` + `ui-card-grid` | Read `docs/ui-components.md` first; `Top Header + Clickable Card Grid` only (no Summary Hubs); keep live data; Two-Stage Modal (`owner == PROGRAM_ID` + discriminator); `npx tsc --noEmit`. |
| **Stage 6: Pre-PR Gate** | `pr-solana-diff-review` | Audit `git diff` against `REQ-*` checklist, Stage 4 IDL lock, keypair safety, and `docs/ui-components.md`. |

---

## 3. Hard Security & Safety Boundaries (`.agents/permissions.json`)

- **Keypairs & Secrets**: Never read, print, or stage `~/.config/solana/*.json`, `*-keypair.json` authority keys, `.env*`, or seed phrases.
- **Test Integrity**: Never delete, `#[ignore]`, or weaken failing LiteSVM or Trident fuzz assertions.
- **Build Safety**: Never run `next build` while `next dev` may be active; always validate types via `npx tsc --noEmit`.
