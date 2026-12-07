# Project UI Components & Accepted Decisions

> **CRITICAL DIRECTIVE FOR AI AGENTS**:
> This document is the single source of truth for all UI requirements, layout archetypes, and accepted frontend decisions in this repository.
> 1. **Read this document** before planning or executing any UI changes (`skills/ui-development` Rule 1).
> 2. **Cite applicable constraints** in every Stage 5 Implementation Plan.
> 3. **Treat accepted decisions as hard constraints**—never silently reverse or override them (Rule 2).
> 4. **If a prompt conflicts** with an entry below, explicitly highlight the conflict and ask for confirmation before coding (Rule 3).
> 5. **Update Section 3** whenever a user correction or architectural agreement settles a durable constraint (Rule 5).

---

## 1. Project UI Stack & Design Tokens

- **Framework**: Next.js (App Router), TypeScript, Tailwind CSS, Lucide Icons
- **Web3 Client Layer**: `viem` + `wagmi` behind pluggable `src/lib/adapters/`
- **Container Layout**: Full-width responsive with `max-w-7xl` centered wrapper
- **Core Tokens**:
  - Primary Action: `bg-primary text-primary-foreground`
  - Cards: `bg-card border-border/60 text-card-foreground`
  - Status Pills: `bg-secondary text-secondary-foreground` (semantic status variants)

---

## 2. Component Inventory & Roles (Card Grid Archetype)

| Component Name | Role / Type | Location | Responsibilities & Spec Reference |
| :--- | :--- | :--- | :--- |
| `<Entity>Grid` | Main Container Widget | `src/components/<entity>/<Entity>Grid.tsx` | Top Header (Title, Count Badge, Search, Refresh, `+ New` CTA) + Responsive Card Grid |
| `<Entity>Card` | Child Card Widget | `src/components/<entity>/<Entity>Card.tsx` | Self-contained entity status badge, 2–4 key metrics, click handler |
| `New<Entity>Modal` | Creation Modal | `src/components/<entity>/modals/New<Entity>Modal.tsx` | Two-stage pre-flight verification & creation transaction flow |
| `Manage<Entity>Modal` | Inspection Modal | `src/components/<entity>/modals/Manage<Entity>Modal.tsx` | Position/entity details and constrained on-chain actions |

---

## 3. Accepted Decisions Log (Mandatory)

| Date | Trigger / User Correction | Accepted Decision & Constraint | Spec / Story Ref | Status | Impacted Files |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Initial | Workflow Setup | Enforce `Top Header + Clickable Card Grid` layout across collection views (`skills/ui-card-grid`). | `Stage 0` | Active | All collection views |
| Initial | Layout Clutter Guardrail | Prohibit large summary metric banners ("Hubs" / stat ribbons) above card grids. | `skills/ui-card-grid §1.2` | Active | Dashboard views |
| Initial | Data Integrity Rule | Enforce "Requested Once, Keep Forever": never revert live RPC/API hooks back to mock fixtures. | `skills/ui-development §3.1` | Active | `src/lib/adapters/`, hooks |
| Initial | Contract Interaction Safety | Enforce Two-Stage Modals: verify target bytecode & active state before unlocking amount inputs. | `skills/ui-development §3.2` | Active | All transaction modals |

---

## 4. Active Architectural Constraints

- **Header Completeness**: Every collection header MUST retain `Title + Count Badge + Search Input + Live Refresh Button + Primary Action CTA`.
- **No Summary Hubs**: Never prepend multi-box KPI ribbons above card grids; aggregate counts belong only in compact header badges or dedicated analytics tabs.
- **Authentic Empty States**: Render `<EmptyStateCard />` when on-chain queries return 0 items—never inject demo cards.
- **TypeScript Build Safety**: Always verify via `npx tsc --noEmit`; never run `next build` while `next dev` is active.

### 2026-12-07 — Stage 5 (`US-0.3`, `US-2.3`) Accepted UI Decisions
- **No AI Chat UI on Web Platform (`REQ-UI-01`)**: Chat lives exclusively in the ChatGPT Politics Portal MCP App (`apps/web/src/app/api/mcp/route.ts`).
- **Top Header + Clickable Card Grid (`REQ-UI-02`)**: `MarketGrid.tsx` renders Title, Count Badge, Search, Refresh, and Primary CTA with zero Summary Hub banners above the grid; live 0-item responses render `<EmptyStateCard />`.
- **Wallet Scope (`REQ-UI-03`)**: `WalletBar.tsx` supports **MetaMask** and **Phantom** on Solana.
- **Two-Stage Modal & Copyable JSON (`REQ-UI-05`, `REQ-API-04`)**: `MarketActionModal.tsx` runs Stage-1 `owner == PROGRAM_ID` + 8-byte discriminator verification before unlocking Stage 2 execution and exposes one-click **Copy Public JSON** (no bulk download).
- **Subscriber-Only Allowance Controls & Dedicated Resolver Modal (2026-12-07)**: `Predict YES / NO (Sub Allowance)` buttons MUST only render when `hasTradeAllowanceSub === true`. All resolver metadata, IPFS CID evidence submission, and Copy Public JSON MUST live in a dedicated `ResolverInfoModal.tsx` opened via a `Resolver Info` button inside `MarketActionModal.tsx`.
