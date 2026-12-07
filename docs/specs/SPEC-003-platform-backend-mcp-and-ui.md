---
title: SPEC-003-PLATFORM-BACKEND-MCP-AND-UI
name: You Can Do Politics — Backend API, ChatGPT MCP App & Web Platform UI Specification
status: draft
category: Standards Track (Full-Stack Solana / MCP / Next.js)
contributors: You Can Do Politics Contributors
prd_reference: docs/product-overview.md
---

## Abstract

This specification defines the off-chain and frontend architecture of **You Can Do Politics** integrating with `SPEC-001` (`ycdp_platform`), `SPEC-002` (`ycdp_oracle`), and `sparkfun-labs/pm-amm`: (1) the Platform Backend, PostgreSQL schema, `PlatformSigner` (`Coinbase CDP Server Wallets`), copyable public JSON endpoints, and programmatic **Resolver API**; (2) the **ChatGPT App (MCP / Apps SDK)** Politics Portal and schema-driven conversational workflows; and (3) the **Next.js Card-Grid Web Platform** supporting **MetaMask** and **Phantom** via `@solana/kit` and Codama.

## Motivation

Keeping conversational research inside ChatGPT (at zero LLM cost to the platform), market metadata off-chain on the Platform (with copyable public JSON + on-chain `criteria_hash`), resolver evidence on IPFS (via CID), and financial execution strictly on the Solana Web Platform requires clean, verifiable contracts between the MCP server, backend APIs, Solana RPCs, and UI components.

## Specification

The key words "MUST", "MUST NOT", "REQUIRED", "SHALL", "SHALL NOT", "SHOULD", "SHOULD NOT", "RECOMMENDED", "MAY", and "OPTIONAL" in this document are to be interpreted as described in [RFC 2119](https://datatracker.ietf.org/doc/html/rfc2119).

---

### 1. Platform Backend & Data Model

#### 1.1 Canonical Off-Chain Storage & Copyable Public JSON
- The Platform PostgreSQL database MUST be the sole canonical store for market titles, descriptions, **Resolver Requirements**, structured tags, and user preference settings (`REQ-API-01`).
- **Copyable Public JSON (No Bulk Download, No Internal Tags)**:
  - `GET /api/markets/:platform_market_id/public-record` MUST return a deterministic, canonical JSON object containing *only* public fields (`platform_market_id`, `title`, `description`, `yes_condition`, `no_condition`, `no_resolution_type`, `resolution_criteria`, `accepted_evidence_types`, `minimum_proof_standard`, `invalid_rules`, `creator_wallet`, `resolver_wallet`, `created_at`, `proposal_cid`, `dispute_cid`) and MUST NOT include internal platform tagging attributes (`REQ-API-02`).
  - `criteria_hash` stored on-chain (`SPEC-001 §1`, `SPEC-002 §1`) MUST equal `SHA-256(canonical_public_json_at_launch)` so any third party copying the JSON can independently verify integrity against Solana (`REQ-API-03`).
  - The Web Platform UI MUST provide a one-click **"Copy Public JSON"** control and MUST NOT expose bulk export/download endpoints (`REQ-API-04`).

#### 1.2 Authentication, Wallet Linking & `PlatformSigner` (`Coinbase CDP`)
- Users MUST authenticate via Solana wallet signature (**MetaMask** or **Phantom** SIWS/Sign-In With Solana) to create a Platform Account; the account MAY then be linked to the ChatGPT App via OAuth 2.0 / bearer token (`REQ-AUTH-01`).
- Backend signing MUST be abstracted behind a `PlatformSigner` TypeScript interface backed by **Coinbase Developer Platform (CDP) Server Wallets** in staging/production (and a local Devnet test keypair in isolated test runs). Private keys or CDP secrets MUST NEVER be exposed to the browser or MCP tool outputs (`REQ-AUTH-02`).

#### 1.3 Programmatic Resolver API (For Independent Journalists & Agents)
- `GET /api/resolver/open-markets` MUST list open markets with their `platform_market_id`, `pm_amm_pool`, `oracle_request`, locked **Resolver Requirements**, `criteria_hash`, required `bond_amount_usdc`, and current `accrued_resolver_pool` (`REQ-RES-01`).
- `POST /api/resolver/prepare-proposal` and `POST /api/resolver/prepare-dispute` MUST accept `{ platform_market_id, wallet_address, outcome, ipfs_cid }`, validate CID format and market state, and return a serialized unsigned Solana transaction targeting `SPEC-002` (`ycdp_oracle::propose_outcome` / `dispute_outcome`) ready for programmatic signing (`REQ-RES-02`).
- IPFS evidence retrieval MUST fetch submitted CIDs strictly over HTTPS gateways (with response size and timeout caps) and MUST NOT require running an IPFS node or accepting file uploads (`REQ-RES-03`).

---

### 2. ChatGPT App (MCP / Apps SDK — "Politics Portal")

#### 2.1 Explicit MCP Tool Schemas (Zero Passive Chat Monitoring)
The ChatGPT App MUST NOT passively monitor unrelated user chats. All platform interactions occur strictly within an active Politics Portal session via explicit MCP tools (`REQ-MCP-01`):

| MCP Tool Name | Trigger Condition (System Instruction) | Behavior |
| :--- | :--- | :--- |
| `get_portal_home` | User enters Politics Portal | Returns user's created/joined markets, resolution updates, and greeting offering **Investigate a Topic** or **Get Up to Speed**. |
| `get_up_to_speed` | User chooses "Get up to speed" or refines/pivots briefing | Queries platform using saved **User Preferences** + created/joined market history; returns active markets grouped by `political_event_id`. Accepts `exclude_event_ids[]` and updated filters when restarting (`REQ-MCP-02`). |
| `enrich_political_context` | **Stage B** — only after prompt + response establish clear political/policy/downstream substance (never called during Stage A) | Returns matching open markets, relevant resolved markets, and collective platform signals (newly launched markets, most-shared markets across conversations, probability shifts—never individual trader positions) (`REQ-MCP-03`). |
| `validate_and_draft_market` | **Stage C** (organic revelation) or **Direct User Request** to create a market | Checks deduplication, binary clarity, **dual `YES` and `NO` resolvability**, and path-to-future-evidence. If `NO` is unresolvable or criteria are incomplete, returns structured follow-up questions so ChatGPT prompts the user (suggesting the best-fitting `NO` format: mutually exclusive outcome, premise termination, opposing commitment, milestone, or optional end date) before saving a `DRAFT` (`REQ-MCP-04`). |

- Every MCP tool response linking to market launch, trading, or resolution MUST return a **Web Platform deep link** and MUST NOT attempt in-chat wallet signing or trade execution (`REQ-MCP-05`).

---

### 3. Next.js Web Platform UI (`ui-development` & `ui-card-grid`)

The Web Platform contains **no AI chat UI** (`REQ-UI-01`) and strictly follows `docs/ui-components.md` and `ui-card-grid`:
- **Layout Archetype**: Every collection view (**Open Markets**, **My Drafts**, **Resolver Bounties**) MUST use the `Top Header + Clickable Card Grid` layout (`Title + Count Badge + Search + Refresh + Primary CTA`) with **zero Summary Hub banners** above the grid (`REQ-UI-02`).
- **Wallet Standard (`MetaMask` & `Phantom`)**: Connect Wallet modal MUST support **MetaMask** (`@metamask/connect-solana`) and **Phantom** via the Solana Wallet Standard on Devnet/Mainnet (`REQ-UI-03`).
- **Public Actor Attribution**: Market cards and detail modals MUST display truncated/copyable wallet addresses for **Market Creator**, **Successful Resolver**, and active participants (`REQ-UI-04`).
- **Two-Stage Modals**:
  - **Stage 1 (Locked Pre-Flight)**: Verify on-chain `MarketRegistry` (`SPEC-001`) and `OracleRequest` (`SPEC-002`) PDA `owner == PROGRAM_ID` and 8-byte Anchor discriminator via Codama + `@solana/kit` before enabling trade, launch, or bond submission controls (`REQ-UI-05`).
  - **Stage 2 (Constrained Execution)**: Support both **Direct Wallet USDC Swap** and **Subscriber Allowance Trade** (displaying capped unit size and `0 SOL / 0 USDC` wallet sponsorship), plus **Copy Public JSON** and IPFS evidence preview (`REQ-UI-06`).
- **Build & Live Data Integrity**: Once wired to live Solana RPC/API data, components MUST NOT revert to inline mock arrays (empty queries render `<EmptyStateCard />`), and type safety MUST be verified with `npx tsc --noEmit` (`REQ-UI-07`).

---

### 4. Normative Requirement Checklist (`REQ-*`)

| Req ID | Section | Keyword | Normative Requirement | Rationale |
| :--- | :--- | :--- | :--- | :--- |
| `REQ-API-01` | `§1.1` | MUST | Platform PostgreSQL MUST be the canonical store for market metadata, Resolver Requirements, and internal tags. | Off-chain ownership, zero IPFS bloat |
| `REQ-API-02` | `§1.1` | MUST NOT | Public JSON record MUST exclude internal platform tagging attributes. | Protects proprietary taxonomy |
| `REQ-API-03` | `§1.1` | MUST | On-chain `criteria_hash` MUST equal `SHA-256` of the canonical public JSON at launch. | Independent third-party verifiability |
| `REQ-API-04` | `§1.1` | MUST | UI MUST provide copyable JSON and MUST NOT expose bulk download endpoints. | Prevents bandwidth/resource strain |
| `REQ-AUTH-02` | `§1.2` | MUST NOT | `PlatformSigner` (Coinbase CDP) secrets MUST NEVER be exposed to client or MCP outputs. | Key hygiene |
| `REQ-RES-02` | `§1.3` | MUST | Programmatic Resolver API MUST prepare unsigned proposal/dispute transactions targeting `ycdp_oracle`. | Enables automated/agentic resolution |
| `REQ-RES-03` | `§1.3` | MUST NOT | Platform MUST retrieve resolver IPFS CIDs over HTTPS gateways without running an IPFS node or accepting uploads. | Eliminates upload bottleneck |
| `REQ-MCP-02` | `§2.1` | MUST | `get_up_to_speed` MUST use saved preferences + history and support `exclude_event_ids[]` on restart. | Zero-input personalized briefings |
| `REQ-MCP-04` | `§2.1` | MUST | `validate_and_draft_market` MUST verify both `YES` and `NO` resolvability and prompt with best-fitting `NO` format when missing. | Prevents unresolvable markets |
| `REQ-MCP-05` | `§2.1` | MUST NOT | ChatGPT App MUST NOT execute trades; all signing actions redirect to the Web Platform. | Security & policy compliance |
| `REQ-UI-02` | `§3` | MUST | All collection views MUST follow `Header + Clickable Card Grid` with zero Summary Hub banners. | Enforces `ui-card-grid` governance |
| `REQ-UI-05` | `§3` | MUST | Action modals MUST perform Stage-1 `owner == PROGRAM_ID` + discriminator verification before execution. | Prevents spoofed account interaction |

## Security Considerations

- **Prompt-Injection Isolation**: External news text or IPFS evidence strings fetched for display MUST be treated strictly as untrusted data and sanitized before rendering.
- **Gateway Timeouts & Size Limits**: HTTPS IPFS gateway fetches MUST enforce strict timeouts (e.g., 5s) and payload byte limits (e.g., 1 MB JSON) to prevent DoS.

## Copyright

Copyright and related rights waived via [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
