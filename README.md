# You Can Do Politics

**You Can Do Politics** is a Solana political prediction market ecosystem that connects a **ChatGPT App ("Politics Portal" via MCP)** directly to a **Next.js Trading & Resolution Terminal** and two audited **Rust / Anchor** smart contracts.

---

## Project Description & Goals

Most prediction markets suffer from three structural bottlenecks:
1. **Discovery Friction**: Users have to hunt through hundreds of noisy markets to find ones relevant to the political events they are actually following.
2. **Shallow Public Sentiment**: Traditional platforms only list broad headline markets, missing the layered milestones, regional policy shifts, and downstream economic impacts that reveal true public sentiment.
3. **Weak Resolution Incentives**: Without direct economic rewards for independent investigators, niche and regional political markets struggle to resolve accurately and quickly.

**You Can Do Politics** solves these through a circular discovery-to-resolution flywheel:
- **Natural Discovery in ChatGPT (MCP)**: While researching politics or current events in ChatGPT, the Politics Portal proactively surfaces matching live markets and proposed layered markets—each with a direct `Explore →` link to trade or launch on the Web Platform.
- **Layered Market Creation & Micro-Seeding**: Anyone can launch a binary `YES`/`NO` political market with a micro-seed into a `pm-AMM` liquidity pool, configurable Creator Fees, and a **Creator ↔ Resolver Fee Split**.
- **Incentivized Independent Investigation (`ycdp_oracle`)**: A standalone UMA-lite Optimistic Oracle on Solana lets anyone propose `YES`, `NO`, or `INVALID` outcomes backed by IPFS evidence CIDs and a locked SHA-256 `criteria_hash`, earning a share of the market's Resolver Pool.
- **Frictionless Subscriptions & Liquidity**: USDC subscription tiers unlock fee-sponsored trade allowances and permanent on-chain `SubscriberPosition` PDAs, while permissionless `pm-AMM` liquidity pools let anyone provide liquidity and earn trading fees.
- **Split-Pane History Feed & Loop-Back**: Every market surfaced in ChatGPT is saved alongside user **Bookmarks** in a chronological research & resolution feed. Clicking **Investigate in ChatGPT →** on any open or resolved market loops the user back into ChatGPT with full market context pre-filled.

---

## Live Deployment & ChatGPT MCP Setup

- **Live Web Platform**: https://you-can-do-politics-3h84ui8ed-jimmy-a-proj.vercel.app/markets
- **ChatGPT MCP Server URL**: `https://you-can-do-politics-3h84ui8ed-jimmy-a-proj.vercel.app/api/mcp`

### Connecting the Politics Portal in ChatGPT
1. Open ChatGPT → **Settings → Apps / Connectors → Add custom MCP server**.
2. Set **Server URL** to `https://you-can-do-politics-3h84ui8ed-jimmy-a-proj.vercel.app/api/mcp` (Authentication: None).
3. Ask any political or current-events question (e.g., *"What is the current status of Haiti's 2027 elections?"*) to see matching live markets and one-click `Explore →` links to the Web Platform.

---

## Live Solana Devnet Programs

| Program | Devnet Program ID | Explorer |
| :--- | :--- | :--- |
| **`ycdp_platform`** (Subscriptions, `MarketRegistry`, `pm-AMM` wrapper, Creator ↔ Resolver fee splits) | `5qT3jooStmw524sJmNURXnjchwrvsGjRDYSg4S9gyLyY` | [View on Solana Explorer (Devnet)](https://explorer.solana.com/address/5qT3jooStmw524sJmNURXnjchwrvsGjRDYSg4S9gyLyY?cluster=devnet) |
| **`ycdp_oracle`** (Standalone UMA-lite Optimistic Oracle: bonded proposals, disputes, finalization) | `36u7iBtqccgPKiTKQ91h1PTdnwkv3GCJs7zEZR83JkFG` | [View on Solana Explorer (Devnet)](https://explorer.solana.com/address/36u7iBtqccgPKiTKQ91h1PTdnwkv3GCJs7zEZR83JkFG?cluster=devnet) |

---

## Repository Structure

- `programs/ycdp_platform/` — Anchor program for USDC subscriptions, market registry, `pm-AMM` trading/liquidity, and fee splits.
- `programs/ycdp_oracle/` — Standalone Anchor Optimistic Oracle for permissionless, evidence-backed market resolution.
- `apps/web/` — Next.js Web Platform (Dark Grey Forecasting Terminal UI) + ChatGPT MCP Streamable HTTP server (`/api/mcp`).
- `docs/specs/` — COSS / RFC-1 specifications (`SPEC-001`, `SPEC-002`, `SPEC-003`).
- `docs/security/audits/` — 12-lens Sealevel/Anchor security audit report (all findings remediated, 0 Clippy warnings, 12/12 unit tests passing).

---

## Quickstart

### 1. Run the Web Platform + MCP Server Locally
```bash
cd apps/web
cp .env.example .env
npm install
npm run dev
```
- Web Platform: `http://localhost:3000/markets`
- ChatGPT MCP Endpoint: `http://localhost:3000/api/mcp`

### 2. Build & Test Solana Programs
```bash
cargo fmt --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
cargo build-sbf
```
