# You Can Do Politics — GitHub User Stories (Copy-Ready)

> Each story below is formatted in the GitHub Issue structure for easy reading and copying using the indicated **Title** and **Labels**.

## GitHub Labels Reference

Create these labels once in your repository before opening the issues below:

| Label | Description |
| :--- | :--- |
| story | User story tracking a spec-cited deliverable |
| foundation | Wave 1 base infrastructure required before feature stories |
| feature | Wave 2 end-to-end user or protocol capability |
| wave-1 | Execution Wave 1 (Base Foundation) |
| wave-2 | Execution Wave 2 (Core Features) |
| solana | On-chain Rust / Anchor Solana program work |
| backend | Off-chain API, database, and server-signer work |
| mcp | ChatGPT App / Model Context Protocol server work |
| ui | Next.js Web Platform frontend work |

---

## Wave 1: Base Foundation Stories

### US-0.1
- **GitHub Title**: [Story - Foundation]: US-0.1 Anchor Workspace, Shared PDAs & Errors (ycdp_platform & ycdp_oracle)
- **Labels**: story, foundation, solana, wave-1

## 1. Story Classification & Wave Dependency
- **Story Wave:** Wave 1 (Base Foundation)
- **Depends On Issues:** None (Wave 1 root)
- **Governing Workflow Skill(s):** `solana-program-dev-and-security` (Phase A)
- **Wave Placement Rationale:** Both Anchor programs (`ycdp_platform` and `ycdp_oracle`), their canonical PDA seeds, `#[derive(InitSpace)]` layouts, `overflow-checks = true`, and custom error enums must exist before any instruction flows can be built or unit-tested in LiteSVM.

## 2. COSS Specification Lineage & Justifications (Mandatory)
- **COSS Spec File:** `docs/specs/SPEC-001-solana-platform-program.md`, `docs/specs/SPEC-002-solana-optimistic-oracle.md`
- **Referenced Spec Section(s):** `SPEC-001 §1 Account Topology, PDA Derivations & Byte Space`; `SPEC-002 §1 Account Topology, PDA Derivations & Byte Space`
- **Covered Requirement IDs (`REQ-*`):** `REQ-PDA-01`, `REQ-PDA-02`, `REQ-SEC-01`, `REQ-ORC-PDA-01`, `REQ-ORC-PDA-02`, `REQ-ORC-SEC-01`

## 3. User Story Statement
- **As a** Protocol Developer
- **I want to** scaffold the Anchor workspace with `ycdp_platform` and `ycdp_oracle` config/state PDAs, error enums, and `pm-amm` interfaces
- **So that** all Wave 2 on-chain flows share deterministic PDA byte space, canonical bumps, and non-custodial security boundaries.

## 4. Acceptance Criteria (BDD / Gherkin)

```gherkin
Scenario: Initialize GlobalConfig and OracleConfig with canonical bumps
  Given a fresh Anchor workspace with ycdp_platform and ycdp_oracle
  When admin initializes GlobalConfig and OracleConfig
  Then canonical bumps are persisted and verified on subsequent calls, anchor build emits valid IDLs, and cargo clippy passes with zero warnings

Scenario: Enforce permanent historical PDAs and non-custodial boundaries
  Given MarketRegistry, OracleRequest, and SubscriberPosition structs
  When all program instructions are inspected
  Then no instruction closes settled PDAs and no admin/platform_signer instruction can withdraw user bonds, creator fees, resolver pools, or winning redemptions
```

## 5. Definition of Done (DoD)
- [ ] Scoped Implementation Plan approved by developer in chat.
- [ ] `cargo fmt`, `cargo clippy --all-targets -- -D warnings`, `anchor build`, and LiteSVM unit tests pass.
- [ ] Stage 4 security & IDL lock completed before Stage 5 live `@solana/kit` wiring.
- [ ] Stage 6 Pre-PR Diff Review completed; `docs/WORKFLOW-STATE.md` updated.

---

### US-0.2
- **GitHub Title**: [Story - Foundation]: US-0.2 Backend DB Schema, SIWS Wallet Auth & PlatformSigner (Coinbase CDP)
- **Labels**: story, foundation, backend, wave-1

## 1. Story Classification & Wave Dependency
- **Story Wave:** Wave 1 (Base Foundation)
- **Depends On Issues:** None (Wave 1 root)
- **Governing Workflow Skill(s):** `solana-idl-and-client`
- **Wave Placement Rationale:** Establishes PostgreSQL tables (users, preferences, markets with internal tags + public record fields, political event anchors), SIWS wallet auth for MetaMask/Phantom, OAuth linking for ChatGPT, canonical public JSON `SHA-256` (`criteria_hash`), and the `PlatformSigner` abstraction (`Coinbase CDP` / local Devnet signer).

## 2. COSS Specification Lineage & Justifications (Mandatory)
- **COSS Spec File:** `docs/specs/SPEC-003-platform-backend-mcp-and-ui.md`
- **Referenced Spec Section(s):** `§1.1 Canonical Off-Chain Storage & Copyable Public JSON`, `§1.2 Authentication, Wallet Linking & PlatformSigner`
- **Covered Requirement IDs (`REQ-*`):** `REQ-API-01`, `REQ-API-02`, `REQ-API-03`, `REQ-AUTH-01`, `REQ-AUTH-02`

## 3. User Story Statement
- **As a** Platform Developer
- **I want to** stand up the PostgreSQL schema, wallet-based account auth, canonical public JSON hashing, and `PlatformSigner` abstraction
- **So that** the Web Platform, Resolver API, and ChatGPT MCP server share one secure, verifiable backend foundation.

## 4. Acceptance Criteria (BDD / Gherkin)

```gherkin
Scenario: Serve canonical public JSON matching on-chain criteria_hash
  Given a market stored with internal tags and public Resolver Requirements
  When GET /api/markets/:id/public-record is called
  Then deterministic JSON is returned excluding all internal tags and its SHA-256 equals on-chain criteria_hash

Scenario: Protect PlatformSigner (Coinbase CDP) credentials
  Given PlatformSigner configured for Devnet or Mainnet
  When backend signs a Solana transaction
  Then no private key or CDP secret is ever exposed in browser bundles, API responses, or MCP outputs
```

## 5. Definition of Done (DoD)
- [ ] Scoped Implementation Plan approved by developer in chat.
- [ ] TypeScript compilation (`npx tsc --noEmit`) and unit/integration tests pass.
- [ ] Stage 6 Pre-PR Diff Review completed; `docs/WORKFLOW-STATE.md` updated.

---

### US-0.3
- **GitHub Title**: [Story - Foundation]: US-0.3 Next.js Web Shell, Wallet Standard (MetaMask & Phantom) & Card-Grid Base
- **Labels**: story, foundation, ui, wave-1

## 1. Story Classification & Wave Dependency
- **Story Wave:** Wave 1 (Base Foundation)
- **Depends On Issues:** `US-0.2`
- **Governing Workflow Skill(s):** `ui-development`, `ui-card-grid`
- **Wave Placement Rationale:** Establishes the Next.js Web Platform shell (zero AI chat UI), Solana Wallet Standard (`@metamask/connect-solana` + Phantom), pluggable `EntityDataSource<T>` adapter, `Top Header + Clickable Card Grid` base components, and initial `docs/ui-components.md` decisions.

## 2. COSS Specification Lineage & Justifications (Mandatory)
- **COSS Spec File:** `docs/specs/SPEC-003-platform-backend-mcp-and-ui.md`
- **Referenced Spec Section(s):** `§3 Next.js Web Platform UI`
- **Covered Requirement IDs (`REQ-*`):** `REQ-UI-01`, `REQ-UI-02`, `REQ-UI-03`, `REQ-UI-07`

## 3. User Story Statement
- **As a** Web Platform User
- **I want to** connect my MetaMask or Phantom wallet inside a clean Card-Grid web shell
- **So that** I can authenticate my account and navigate markets without Summary Hub clutter or duplicate chat UI.

## 4. Acceptance Criteria (BDD / Gherkin)

```gherkin
Scenario: Connect MetaMask or Phantom on Solana Devnet/Mainnet
  Given the Next.js Web Platform shell
  When a user opens the Connect Wallet modal
  Then both MetaMask and Phantom are available via Solana Wallet Standard and zero AI chat UI exists

Scenario: Enforce Card-Grid governance and live data integrity
  Given an empty collection response from EntityDataSource<T>
  When the Card-Grid view renders
  Then it renders EmptyStateCard with zero Summary Hub banners and passes npx tsc --noEmit
```

## 5. Definition of Done (DoD)
- [ ] Scoped Implementation Plan approved by developer in chat.
- [ ] Verified against `docs/ui-components.md` (zero Summary Hub banners; `npx tsc --noEmit` passes).
- [ ] Stage 6 Pre-PR Diff Review completed; `docs/WORKFLOW-STATE.md` updated.

---

## Wave 2: Core Feature Stories

### US-1.1
- **GitHub Title**: [Story - Feature]: US-1.1 USDC Subscriptions, Modular Allowances & Micro-Seeded Market Creation
- **Labels**: story, feature, solana, wave-2

## 1. Story Classification & Wave Dependency
- **Story Wave:** Wave 2 (Core Feature)
- **Depends On Issues:** `US-0.1`
- **Governing Workflow Skill(s):** `solana-program-dev-and-security` (Phase A)
- **Wave Placement Rationale:** Builds core on-chain USDC subscription funding (`base_sub_fee_usdc` + predefined creation/trade allowances + renewal reward offsets) and `platform_signer`-controlled micro-seeded market deployment.

## 2. COSS Specification Lineage & Justifications (Mandatory)
- **COSS Spec File:** `docs/specs/SPEC-001-solana-platform-program.md`
- **Referenced Spec Section(s):** `§2 Flow 1: USDC Subscription Purchase / Renewal`, `§2 Flow 2: Platform-Controlled Market Deployment & Micro-Seeding`
- **Covered Requirement IDs (`REQ-*`):** `REQ-SUB-01`, `REQ-SUB-02`, `REQ-SUB-03`, `REQ-MKT-01`, `REQ-MKT-02`, `REQ-MKT-03`, `REQ-MKT-04`

## 3. User Story Statement
- **As a** Subscriber & Market Creator
- **I want to** pay my modular USDC subscription on-chain and launch micro-seeded markets with custom Creator/Resolver fee splits
- **So that** I can originate markets within my allowance without managing smart contracts directly.

## 4. Acceptance Criteria (BDD / Gherkin)

```gherkin
Scenario: Renew subscription with reward_ledger_usdc offset
  Given a subscriber with accrued reward_ledger_usdc > 0
  When subscribe_or_topup executes
  Then monthly_base_due_usdc is offset first using checked math and remaining USDC transfers via transfer_checked

Scenario: Reject unauthorized market creation or invalid fee bounds
  Given a non-platform_signer caller or creator_fee_bps > max_creator_fee_bps
  When create_market is invoked
  Then it reverts with PlatformError::Unauthorized or PlatformError::InvalidFeeConfig in LiteSVM tests
```

## 5. Definition of Done (DoD)
- [ ] Scoped Implementation Plan approved by developer in chat.
- [ ] `cargo fmt`, `cargo clippy --all-targets -- -D warnings`, `anchor build`, and LiteSVM unit tests pass.
- [ ] Stage 4 Trident fuzzing & 12-lens audit completed before IDL lock.
- [ ] Stage 6 Pre-PR Diff Review completed; `docs/WORKFLOW-STATE.md` updated.

---

### US-1.2
- **GitHub Title**: [Story - Feature]: US-1.2 Direct & Subscriber Allowance Trading, Fee Splits & Settlement Claims
- **Labels**: story, feature, solana, wave-2

## 1. Story Classification & Wave Dependency
- **Story Wave:** Wave 2 (Core Feature)
- **Depends On Issues:** `US-1.1`
- **Governing Workflow Skill(s):** `solana-program-dev-and-security` (Phase A)
- **Wave Placement Rationale:** Completes `ycdp_platform` trading and settlement mechanics: dual-signed capped subscriber trades into permanent `SubscriberPosition` PDAs, Creator ↔ Resolver Pool fee splits, `on_oracle_finalized` callback, and pause-resistant claims.

## 2. COSS Specification Lineage & Justifications (Mandatory)
- **COSS Spec File:** `docs/specs/SPEC-001-solana-platform-program.md`
- **Referenced Spec Section(s):** `§2 Flow 3: Direct Wallet Trade & Subscriber Allowance Trade`, `§2 Flow 4: Oracle Resolution Callback, Settlement & Claims`
- **Covered Requirement IDs (`REQ-*`):** `REQ-TRD-01`, `REQ-TRD-02`, `REQ-TRD-03`, `REQ-TRD-04`, `REQ-STL-01`, `REQ-STL-02`, `REQ-STL-03`

## 3. User Story Statement
- **As a** Prediction Trader Subscriber or Market Creator
- **I want to** sign capped allowance predictions with a 0 SOL / 0 USDC wallet and claim creator fees or surplus rewards
- **So that** I can participate with real financial conviction while winnings automatically offset my subscription first.

## 4. Acceptance Criteria (BDD / Gherkin)

```gherkin
Scenario: Execute dual-signed subscriber allowance trade into permanent SubscriberPosition PDA
  Given a subscriber with 0 SOL / 0 USDC signing alongside platform_signer within trade_unit_cap_usdc and max_positions_period
  When execute_subscriber_trade runs
  Then post-CPI token accounts call .reload()? and outcome shares are recorded in the permanent SubscriberPosition PDA

Scenario: Withdraw surplus rewards and creator fees while protocol is paused
  Given global_config.paused == true
  When a user calls redeem_surplus_rewards or claim_creator_fees
  Then withdrawals still succeed without admin lockup
```

## 5. Definition of Done (DoD)
- [ ] Scoped Implementation Plan approved by developer in chat.
- [ ] `cargo fmt`, `cargo clippy --all-targets -- -D warnings`, `anchor build`, and LiteSVM unit tests pass.
- [ ] Stage 4 Trident fuzzing & 12-lens audit completed before IDL lock.
- [ ] Stage 6 Pre-PR Diff Review completed; `docs/WORKFLOW-STATE.md` updated.

---

### US-1.3
- **GitHub Title**: [Story - Feature]: US-1.3 Standalone UMA-Lite Optimistic Oracle (ycdp_oracle)
- **Labels**: story, feature, solana, wave-2

## 1. Story Classification & Wave Dependency
- **Story Wave:** Wave 2 (Core Feature)
- **Depends On Issues:** `US-0.1`, `US-1.2`
- **Governing Workflow Skill(s):** `solana-program-dev-and-security` (Phase A)
- **Wave Placement Rationale:** Implements the isolated `ycdp_oracle` Anchor program (request registration, bonded IPFS CID proposals, liveness disputes, arbitration slashing, and settlement CPIs) so Stage 4 Security & IDL Lock can finalize both Anchor programs before Stage 5.

## 2. COSS Specification Lineage & Justifications (Mandatory)
- **COSS Spec File:** `docs/specs/SPEC-002-solana-optimistic-oracle.md`
- **Referenced Spec Section(s):** `§2 Optimistic Oracle Instruction Flows (Flows 1–5)`, `§3 State Transitions`
- **Covered Requirement IDs (`REQ-*`):** `REQ-ORC-01`, `REQ-ORC-02`, `REQ-ORC-03`, `REQ-ORC-04`, `REQ-ORC-05`, `REQ-ORC-06`, `REQ-ORC-07`, `REQ-ORC-08`, `REQ-ORC-09`, `REQ-ORC-10`

## 3. User Story Statement
- **As an** Independent Investigative Resolver or Disputer
- **I want to** submit bonded outcome proposals or challenges with IPFS evidence CIDs
- **So that** open-ended political markets settle trustlessly and reward honest evidence-gathering resolvers.

## 4. Acceptance Criteria (BDD / Gherkin)

```gherkin
Scenario: Enforce liveness window before unchallenged finalization
  Given a PROPOSED oracle request whose liveness window has not elapsed
  When finalize_unchallenged is called
  Then it reverts with OracleError::LivenessNotElapsed; once elapsed it returns the bond, triggers settlement CPIs, and keeps OracleRequest permanently on-chain

Scenario: Resolve disputed proposal via arbitrator with bond slashing
  Given a DISPUTED oracle request with counter-evidence dispute_cid
  When request.arbitrator calls resolve_dispute
  Then the winning party receives their bond plus slashed share and settlement CPIs execute
```

## 5. Definition of Done (DoD)
- [ ] Scoped Implementation Plan approved by developer in chat.
- [ ] `cargo fmt`, `cargo clippy --all-targets -- -D warnings`, `anchor build`, and LiteSVM unit tests pass.
- [ ] Stage 4 Trident fuzzing & 12-lens audit completed; `IDL Status: LOCKED` in `docs/WORKFLOW-STATE.md`.
- [ ] Stage 6 Pre-PR Diff Review completed; `docs/WORKFLOW-STATE.md` updated.

---

### US-2.1
- **GitHub Title**: [Story - Feature]: US-2.1 Programmatic Resolver API & IPFS HTTPS Gateway Integration
- **Labels**: story, feature, backend, wave-2

## 1. Story Classification & Wave Dependency
- **Story Wave:** Wave 2 (Core Feature)
- **Depends On Issues:** `US-0.2`, `US-1.3` *(Stage 4 IDL Locked)*
- **Governing Workflow Skill(s):** `solana-idl-and-client`
- **Wave Placement Rationale:** Wires the Stage 4 locked `ycdp_oracle` IDL into programmatic endpoints so multi-market resolvers and automated agents can discover Resolver Pools and submit IPFS CID proposals/disputes without manual UI clicks.

## 2. COSS Specification Lineage & Justifications (Mandatory)
- **COSS Spec File:** `docs/specs/SPEC-003-platform-backend-mcp-and-ui.md`
- **Referenced Spec Section(s):** `§1.3 Programmatic Resolver API`
- **Covered Requirement IDs (`REQ-*`):** `REQ-RES-01`, `REQ-RES-02`, `REQ-RES-03`

## 3. User Story Statement
- **As an** Independent Resolver or Resolution Agent
- **I want to** query open markets with locked Resolver Requirements and prepare unsigned proposal/dispute transactions via API
- **So that** I can submit IPFS evidence across multiple markets programmatically without uploading files to the platform.

## 4. Acceptance Criteria (BDD / Gherkin)

```gherkin
Scenario: Prepare unsigned proposal transaction via Resolver API
  Given an open market with a locked criteria_hash
  When POST /api/resolver/prepare-proposal is called with a valid IPFS CID
  Then it returns a serialized unsigned ycdp_oracle::propose_outcome transaction without running an IPFS node or accepting uploads

Scenario: Fetch IPFS evidence safely over HTTPS gateway
  Given a submitted proposal_cid
  When the platform retrieves evidence for display
  Then it enforces strict timeout and byte-size caps and sanitizes untrusted text
```

## 5. Definition of Done (DoD)
- [ ] Scoped Implementation Plan approved by developer in chat.
- [ ] `docs/IDL-AND-DEPENDENCY-MAP.md` updated; `npx tsc --noEmit` and API tests pass.
- [ ] Stage 6 Pre-PR Diff Review completed; `docs/WORKFLOW-STATE.md` updated.

---

### US-2.2
- **GitHub Title**: [Story - Feature]: US-2.2 ChatGPT App (MCP Server — "Politics Portal")
- **Labels**: story, feature, mcp, wave-2

## 1. Story Classification & Wave Dependency
- **Story Wave:** Wave 2 (Core Feature)
- **Depends On Issues:** `US-0.2`, `US-2.1`
- **Governing Workflow Skill(s):** `solana-idl-and-client`
- **Wave Placement Rationale:** Implements the four explicit MCP tools powering the ChatGPT Politics Portal (`get_portal_home`, `get_up_to_speed`, `enrich_political_context`, `validate_and_draft_market`) with zero passive monitoring and Web Platform deep links.

## 2. COSS Specification Lineage & Justifications (Mandatory)
- **COSS Spec File:** `docs/specs/SPEC-003-platform-backend-mcp-and-ui.md`
- **Referenced Spec Section(s):** `§2 ChatGPT App (MCP / Apps SDK — "Politics Portal")`
- **Covered Requirement IDs (`REQ-*`):** `REQ-MCP-01`, `REQ-MCP-02`, `REQ-MCP-03`, `REQ-MCP-04`, `REQ-MCP-05`

## 3. User Story Statement
- **As a** ChatGPT Politics Portal User
- **I want to** get personalized political briefings, enrich my investigations with collective market context, and draft qualified markets
- **So that** I can uncover layered prediction markets naturally and launch or trade them on the Web Platform.

## 4. Acceptance Criteria (BDD / Gherkin)

```gherkin
Scenario: Guided dual YES/NO validation on asymmetric market proposal
  Given a user proposing a market without a clear NO resolution condition
  When validate_and_draft_market is invoked
  Then it returns structured follow-up questions proposing the best-fitting NO format before saving a draft

Scenario: Restart Get Up to Speed excluding previously shown events
  Given a user pivoting their briefing topic or requesting newer events
  When get_up_to_speed is called with exclude_event_ids[]
  Then previously surfaced events are excluded and every market link points to the Web Platform (zero in-chat trading)
```

## 5. Definition of Done (DoD)
- [ ] Scoped Implementation Plan approved by developer in chat.
- [ ] `npx tsc --noEmit` and MCP tool schema tests pass.
- [ ] Stage 6 Pre-PR Diff Review completed; `docs/WORKFLOW-STATE.md` updated.

---

### US-2.3
- **GitHub Title**: [Story - Feature]: US-2.3 Web Platform Card-Grid Views, Two-Stage Modals & Copyable Public JSON
- **Labels**: story, feature, ui, wave-2

## 1. Story Classification & Wave Dependency
- **Story Wave:** Wave 2 (Core Feature)
- **Depends On Issues:** `US-0.3`, `US-1.3` *(Stage 4 IDL Locked)*, `US-2.1`
- **Governing Workflow Skill(s):** `solana-idl-and-client`, `ui-development`, `ui-card-grid`
- **Wave Placement Rationale:** Wires Stage 4 locked Codama + `@solana/kit` bindings into the Open Markets, My Drafts, and Resolver Bounties Card-Grid views, Two-Stage Modals, public wallet actor displays, IPFS evidence preview, and one-click Copy Public JSON.

## 2. COSS Specification Lineage & Justifications (Mandatory)
- **COSS Spec File:** `docs/specs/SPEC-003-platform-backend-mcp-and-ui.md`
- **Referenced Spec Section(s):** `§1.1 Canonical Off-Chain Storage & Copyable Public JSON`, `§3 Next.js Web Platform UI`
- **Covered Requirement IDs (`REQ-*`):** `REQ-API-04`, `REQ-UI-04`, `REQ-UI-05`, `REQ-UI-06`

## 3. User Story Statement
- **As a** Web Platform Trader, Creator, or Resolver
- **I want to** inspect markets in a Card-Grid UI, execute verified Two-Stage Modal trades/resolutions, and copy canonical Public JSON
- **So that** I can trade, launch drafts, submit IPFS evidence, and independently verify market records against Solana.

## 4. Acceptance Criteria (BDD / Gherkin)

```gherkin
Scenario: Stage-1 pre-flight verification before modal execution
  Given a user clicking a Market Card on Open Markets or Resolver Bounties
  When the action modal opens
  Then Stage 1 verifies MarketRegistry/OracleRequest owner == PROGRAM_ID and 8-byte discriminator before unlocking Stage 2 execution

Scenario: Copyable Public JSON without bulk download endpoints
  Given an open or resolved market detail modal
  When the user clicks Copy Public JSON
  Then canonical public JSON (excluding internal tags) is copied to clipboard, actor wallet addresses are displayed, and zero Summary Hub banners exist
```

## 5. Definition of Done (DoD)
- [ ] Scoped Implementation Plan approved by developer in chat.
- [ ] Verified against `docs/ui-components.md` and `docs/IDL-AND-DEPENDENCY-MAP.md`; `npx tsc --noEmit` passes.
- [ ] Stage 6 Pre-PR Diff Review completed; `docs/WORKFLOW-STATE.md` updated.
