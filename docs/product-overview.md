# You Can Do Politics — Product Overview

## 1. Overview & Vision

**You Can Do Politics** is a prediction market ecosystem built on Solana that connects everyday curiosity inside ChatGPT to structured, on-chain prediction markets.

Mainstream prediction markets concentrate liquidity around high-profile, top-of-funnel headline questions (such as different global election winners or major legislative votes, bills, laws, and so on). Yet when people actually investigate current events—using ChatGPT to understand *why* a political event occurred, *who* is affected, or *what* happens next—their conversations uncover concrete second- and third-order uncertainties long before traditional platforms list them.

**You Can Do Politics** operates across two connected surfaces:
1. **A ChatGPT App ("Politics Portal")** where users get up to speed on current political landscapes, conduct natural investigations, explore collective market sentiment, match with existing markets, and uncover new prediction market opportunities.
2. **A Solana Prediction Market Web Platform** (with no chat interface) where accounts, preferences, and modular subscriptions are managed, micro-seeded markets are launched, positions are traded via `pm-AMM` liquidity pools, and outcomes are resolved by independent evidence-gathering resolvers through a Solana-native Optimistic Oracle.

---

## 2. Core Design Principles

- **Meet Users Where They Already Research (Zero Platform LLM Cost):** Conversational exploration runs inside the user's own ChatGPT session via explicit app tool schemas—incurring zero conversational LLM cost to the platform—while wallet signing, market execution, and resolution live strictly on the Solana web platform.
- **Explicit Tool-Driven Invocation (Never Passive Chat Monitoring):** The platform never monitors a user's private ChatGPT history. Inside an active Politics Portal session, explicit MCP tool schemas and instructions define exactly when and how ChatGPT calls backend platform endpoints.
- **Downstream ("Layered") Markets Without Root Dependencies:** Investigating a headline event (even one already priced elsewhere or already enacted) surfaces tradable downstream consequences—without requiring the root market to exist on the platform first.
- **Strict `YES` and `NO` Dual-Resolvability Gatekeeping:** Before a market can be deployed, the ChatGPT App enforces explicit deployment requirements—ensuring **both `YES` and `NO` are genuinely resolvable** (evaluating the best-fitting `NO` condition—such as an opposing outcome, premise termination, real-world milestone, or optional end date—and prompting the user to confirm when needed), checking duplicates, and confirming a credible path to future evidence.
- **Modular Subscriptions, Micro-Seeds & Flexible Trading:** Subscriptions pair a **fixed platform profit base** with predefined **Market Creation Allowance** tiers (funding micro-seeded market launches) and optional **Prediction Trade Allowance** tiers (capped minimum trades signed with `0 SOL / 0 USDC` wallets), alongside direct external wallet trading.
- **Open-Ended Lifespans & Resolvers as Independent Journalists:** Markets require no artificial stop windows and can stay open indefinitely. Because niche or downstream markets may never be covered by mainstream outlets, growing liquidity and Creator-set **Resolver Pools** incentivize **independent investigative resolvers** to uncover and submit the primary evidence needed to settle them.

---

## 3. System Ecosystem: Two Connected Surfaces

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    Surface 1: ChatGPT App ("Politics Portal")           │
│                                                                         │
│  • Portal Entry: Investigate a topic OR Personalized "Get Up to Speed"  │
│  • Explicit MCP schema/instructions govern when backend APIs are called │
│  • Context enrichment (open/resolved markets + new political events)    │
│  • Explicit deployment validation (both YES & NO resolvable + evidence) │
│  • Redirects to Web Platform for all launches, trades & wallet signing  │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ Linked User Account (Wallet Identity)
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│             Surface 2: Solana Prediction Market Web Platform            │
│                                                                         │
│  • Wallet Accounts (MetaMask & Phantom) + User Topic/Region Preferences │
│  • PlatformSigner Abstraction backed by Coinbase CDP Server Wallets     │
│  • Fixed-Profit Base + Allowance Add-Ons (USDC Smart-Contract Managed)  │
│  • Companion Anchor Program (Registry, Subscriptions, Fees, Positions)  │
│  • Binary YES/NO Trading via pm-AMM + Creator-Set Fee & Resolver Splits │
│  • Independent Journalist / Resolver Evidence & Optimistic Oracle       │
└─────────────────────────────────────────────────────────────────────────┘
```

### 3.1 Surface 1 — The ChatGPT App ("Politics Portal")

Users install and connect the **You Can Do Politics** ChatGPT App (built on OpenAI's Apps SDK / Model Context Protocol) to their platform account.
- **No Passive Chat Monitoring:** ChatGPT does not monitor unrelated user chats on behalf of the platform. Instead, when the user interacts within the Politics Portal app, the app's **explicit MCP tool schemas and system instructions** govern when and how backend prediction market requests are triggered.
- **No In-Chat Financial Execution:** Users cannot execute trades or deploy contracts inside ChatGPT; any action requiring market launch, trading, liquidity, or resolution redirects to the Web Platform. (Also the app should not give trading advice nor insinuate trading, just share markets and each moment it is time for the user to go the platform, just have a button or link that says go to the you can do politics platform. Not go trade on the platform now)

#### Portal Entry & Personalized "Get Up to Speed" Flow
When entering the ChatGPT App, the portal greets the user with two primary paths—asking **what political topics they would like to discuss today** or whether they want to **get up to speed on political landscape of their interest**, alongside visibility into their created/joined markets and resolution updates:
1. **Zero-Input Personalized Baseline:** When a user chooses to get up to speed, they do not need to manually type a region or topic. The app queries the platform using:
   - The user's **Preference Settings** saved on the platform (regions, countries, states, policy areas, industries), and
   - Behavioral context from **markets the user has previously created or joined**.
2. **Event-Anchored Briefing:** The platform returns newly opened and active markets grouped by `political_event_id`. ChatGPT uses those political event anchors to retrieve relevant external news and background sources so the user gets a cohesive current-events briefing.
3. **Iterative Refinement & Exclusion Restart:** If the user refines the scope—for example, *"These events are a bit old for me, are there any newer ones?"* or *"These are too focused on the gas industry in my country; let's focus on retail business policies"*—and ChatGPT needs fresh context beyond what was loaded, the "Get Up to Speed" request **restarts with the refined criteria while explicitly excluding previously surfaced events and markets**.

#### Two Conversational Request Modes: Automatic Gauge vs. Direct Requests

##### Mode 1: Schema-Driven Conversational Gauge Loop
Across an active investigation (whether the user starts at a macro political event, starts at a company/industry level, or explores unconventional and conspiracy hypotheses), the app's MCP instructions define three stages:
- **Stage A — Forming Substance (Zero Platform Requests):** While a conversation is still taking shape or lacks policy/political/downstream substance, ChatGPT invokes **no platform tools** and responds naturally without blocking any topic.
- **Stage B — Context Enrichment (Platform Read Request):** Once prompt and response establish clear political, regional, policy, or downstream corporate/economic substance, ChatGPT calls the platform read tool for relevant **open markets, resolved markets, and collective activity**—both to surface relevant markets and to introduce **new or adjacent political events** unfamiliar to the user.
- **Stage C — Market Match or Qualified Suggestion Handoff:** When the conversation reaches a forward-looking uncertainty that satisfies all explicit market deployment requirements, the app checks for duplicates and either surfaces an existing open market or creates a qualified **market draft** on the user's platform account.

##### Mode 2: Direct User Platform Requests (With Guided Requirement Prompts)
Users can explicitly ask the app to check a specific market, inspect their active markets, or **create a specific market**:
- Direct market proposals must still pass the exact same **explicit market deployment requirements** as organic suggestions.
- Whenever a required element is missing—for example, if a user proposes *"Will Company X move out of China due to tariffs?"* without a clear way for `NO` to resolve—the ChatGPT App **evaluates the best-fitting `NO` condition** (such as policy/tariff repeal, an opposing corporate commitment, a real-world milestone, or an optional end date) and **prompts the user with targeted questions** to confirm how all deployment criteria will be met.

#### Explicit Market Deployment Requirements (Enforced in ChatGPT App)
Every candidate market (suggested or user-requested) must pass four explicit checks before becoming a deployable platform draft:
1. **Unambiguous Binary Clarity:** Framed as an objective single question with `YES` / `NO` outcomes.
2. **Dual Resolvability (`YES` AND `NO` Must Both Be Achievable):** Both `YES` and `NO` must have concrete, logically reachable conditions. When an asymmetric question lacks a clear `NO` trigger, the AI evaluates and proposes the most natural `NO` format—whether a mutually exclusive outcome, premise/policy termination, opposing official commitment, real-world milestone, or an explicit end date—and prompts the user to confirm before creating the draft.
3. **Non-Duplication:** Verified against the platform's structured catalog so duplicate pools are not created.
4. **Credible Path to Future Evidence (`SHOULD` / `MAY` Materialize):** Must identify a realistic path by which primary or investigative evidence can be produced or obtained in the future—even if no mainstream news outlet is currently covering the topic.

#### Collective Sentiment Steering
Using live platform activity—specifically **which markets users are launching, which markets are being surfaced and shared across user conversations, and where market probabilities or uncertainty are shifting** (rather than individual trader positions)—the ChatGPT App provides collective context that helps steer investigations toward contested uncertainties.

---

### 3.2 Surface 2 — The Solana Prediction Market Web Platform

The web application contains **no AI chat component**. It serves as the account hub, subscription manager, market explorer, trading venue, and resolution portal on Solana.

#### Wallet Infrastructure: User Identity (`MetaMask` & `Phantom`) + `PlatformSigner` (`Coinbase CDP`)
- **User Client Wallets (`MetaMask` & `Phantom`):**
  - Users create and authenticate their Platform Account using **MetaMask** or **Phantom** (with flexibility to consolidate to a single client wallet if needed), link that account to the ChatGPT App, set preferences, and manage subscriptions.
  - All market launches, trades (both direct wallet trades and subscriber allowance trades), LP actions, and resolution proposals require signing on the Web Platform.
  - **Public Market Actor Identity:** A user's wallet address is publicly displayed across the platform whenever they act as a **Market Creator**, **Predictor/Trader**, **Liquidity Provider (LP)**, or **Market Resolver**.
- **Platform Backend Execution (`Coinbase CDP` behind `PlatformSigner`):**
  - Backend Solana execution uses **Coinbase Developer Platform (CDP) Server Wallets** wrapped behind a clean `PlatformSigner` interface (enabling deterministic local Devnet testing and seamless staging/production execution on **Solana Devnet** and **Mainnet**).

#### Modular Subscription Model (USDC Smart-Contract Managed), Micro-Seeds & Trade Allowances
Because ChatGPT runs on the user's own account, the platform incurs **zero conversational LLM costs**—operational costs consist strictly of platform infrastructure and on-chain execution/trades. Subscriptions are paid in **USDC** and managed on-chain via our Solana smart contract (enabling borderless participation without requiring traditional banking or credit-card rails), structured modularly so both self-funded wallet traders and subscription-backed consumers are supported profitably:

1. **Base Subscription (Fixed Platform Profit Portion):**
   - Every subscription starts with a **fixed USDC base fee** held and accounted for on-chain, engineered to guarantee platform profit and support core infrastructure/operations—decoupled from variable on-chain allowances.
2. **Primary Add-On — Market Creation Allowance & Micro-Seeding:**
   - Users add a **Market Creation Allowance tier** selected from a **predefined set of allowance values** layered onto the Base Subscription.
   - When a Market Creator launches a market, its initial `pm-AMM` pool seed is funded directly from their **Market Creation Allowance** as a **micro-transaction (low-dollar initial seed)**.
   - Subsequent trader participation and liquidity growth validate which markets carry real public conviction and accumulate meaningful Resolver Pools worth investigating.
3. **Optional Add-On — Prediction Trade Allowance (Zero Wallet Balance Needed):**
   - Users who prefer not to fund an external wallet can add a **Prediction Trade Allowance tier** (chosen from predefined allowance values on top of the Base Subscription), while users who prefer trading directly from their own funded MetaMask/Phantom wallets simply use their own USDC.
   - Allowance trades enforce a **fixed, capped minimum trade amount**: the subscriber signs on the Web Platform with their MetaMask or Phantom wallet (`0 SOL / 0 USDC` required in their wallet), while `PlatformSigner` (**Coinbase CDP**) co-signs as SOL fee payer and supplies the capped USDC trade from their paid allowance.
   - **On-Chain `SubscriberPosition` PDA & Subscription-Offset Ledger:** Outcome tokens from allowance trades are held on-chain in a platform-controlled `SubscriberPosition` PDA (`[b"sub_pos", market_id, user_wallet]`). This preserves cryptographic attribution to `user_wallet` while ensuring settled winnings route back into the user's platform ledger—**first reducing/offsetting upcoming monthly subscription payments** (rolling forward across renewals if unredeemed), with any **surplus redeemable by the user whenever they choose**.

#### Platform-Controlled Contracts, Off-Chain Metadata & Companion Anchor Program
- **Platform-Owned Off-Chain Metadata, Copyable Public Records & Resolver-Hosted Evidence:**
  - The **Platform is the sole owner and canonical host** of market descriptions, tag attributes, and each market's locked **Resolver Requirements** (stored in the Platform database—no IPFS).
  - **Publicly Verifiable & Copyable JSON Records:** All public market fields (title, description, locked Resolver Requirements, timestamps, actor wallets, and resolved IPFS evidence CIDs—excluding internal platform tagging attributes) are displayed in a **canonical, copyable JSON format** (intentionally copyable rather than bulk-downloadable to avoid server/resource strain), encouraging citizens, journalists, and third parties to copy and store their own archival mirrors.
  - On-chain accounts store compact platform pointers (`platform_market_id` + a 32-byte SHA-256 `criteria_hash` computed deterministically over that canonical public JSON record, excluding internal tags), allowing anyone who copies the JSON to independently verify against Solana that the market rules were never altered after launch.
  - Conversely, **resolver and disputer evidence packages** are hosted independently by the submitting actor on **IPFS**; the resolver submits only their content-addressed **IPFS CID**, which the Platform retrieves over standard HTTPS IPFS gateways without running an IPFS node or managing file uploads.
- **Companion Anchor Program Wrapping `pm-AMM`:**
  - Rather than modifying core `sparkfun-labs/pm-amm` math, a dedicated **Platform Registry, Subscription & Optimistic Oracle Anchor Program** integrates alongside `pm-amm` (Static & Dynamic binary USDC pools) to manage:
    1. On-chain **USDC Subscription Accounts & Allowance Vaults** (tracking base subscription status, Market Creation micro-seed allowances, Prediction Trade allowances, and subscription-offset reward balances).
    2. Platform-controlled market registration and `creator_wallet` attribution.
    3. `SubscriberPosition` PDAs for subscription-allowance trades and settlement routing.
    4. Split Vaults separating **Creator Fee** retention from the **Resolver Pool** allocation.
    5. Optimistic Oracle request, proposal, dispute, and settlement CPI/authority hooks.
- **Creator-Configured Fee & Resolver Pool Split:**
  - There is **no protocol-subsidized base resolver reward** and **no hardcoded default resolver split**.
  - Each **Market Creator** configures the market's creator fee (within platform limits) and the **exact percentage of creator fees routed to that market's Resolver Pool**, tailoring incentives to how straightforward or investigative that market's evidence will be.

---

## 4. The Layered Market Model

In **You Can Do Politics**, "layered markets" describe how a political development branches into chains of causal and downstream uncertainties across user conversations.

### Example Causal Chain
1. **Headline / Root Context:** *"Why is Trump raising China tariffs by 10%?"*
   - This root event may already be traded on mainstream platforms or already enacted—it **does not** need to exist as a market on You Can Do Politics first.
2. **Macro Downstream Layer:** Investigating the tariff's economic impact surfaces:
   - *"Will China's annual GDP growth fall below X% within two years of the 10% US tariff?"*
3. **Corporate / Micro Layer:** Another investigation drills into supply-chain exposure for a specific firm (where the ChatGPT App evaluates and confirms a clear `NO` condition—such as tariff repeal/exemption, an opposing expansion commitment, or a creator-chosen timeframe):
   - *"Will Company X relocate manufacturing operations out of China due to US tariffs (resolving `NO` if the tariff is repealed/exempted or by [Creator-Chosen Milestone/Date])?"*
4. **Second-Order Retaliation Layer:** Following that branch uncovers a subsequent geopolitical uncertainty:
   - *"If Company X exits China before [Date], will China restrict or ban Company X from re-entering its domestic market within [Window]?"*

Each market operates independently on-chain as a tradable binary pool while linking back to shared political event anchors and related markets on the platform.

---

## 5. Market Metadata & Attribute Structure

All descriptive text and structured attributes are owned and stored off-chain by the Platform, referenced on-chain via `platform_market_id`. Every market conforms to the following attribute structure:

| Field Group | Attributes |
| :--- | :--- |
| **Core Identity & Actors** | `platform_market_id`, `slug`, `title` (canonical binary question), `description`, `creator_user_id`, `creator_wallet`, `resolver_wallet` (populated upon finalization), `status` (`DRAFT`, `OPEN`, `PROPOSED`, `DISPUTED`, `RESOLVED`, `SETTLED`), `created_at`, `opened_at` |
| **Political Event Anchor** | `political_event_id` (groups markets tied to the same real-world event), `political_event_name`, `political_event_summary`, `political_event_date` |
| **Jurisdiction & Geography** | `scope` (`GLOBAL`, `NATIONAL`, `STATE_PROVINCE`, `LOCAL`), `countries[]`, `states_regions[]`, `cities[]` |
| **Political Entities** | `politicians[]` (name, role/office), `political_parties[]`, `government_bodies[]` (ministries, agencies, courts, committees) |
| **Policy & Domain** | `primary_category` (e.g., Trade, Fiscal/Tax, Legislation, Regulation, Foreign Policy, Elections, Judiciary, Corporate Policy Impact, Retail/Business Policy), `subcategories[]`, `policy_identifiers[]` (bill numbers, executive orders, statutes, treaties) |
| **Non-State & Economic Entities** | `organizations[]` (companies, industry groups, NGOs, international bodies), `sectors[]`, `macro_indicators[]` |
| **Causal & Graph Context** | `layer_type` (`HEADLINE_OUTCOME`, `BEHAVIORAL_PRECURSOR`, `DOWNSTREAM_EFFECT`), `related_market_ids[]`, `topic_cluster_id` |
| **Lifecycle, Seed & Fee Config** | `pool_variant` (`STATIC`, `DYNAMIC`), `collateral_mint` (USDC), `initial_micro_seed_usdc` (funded from Creator's Market Creation Allowance), `target_deadline` (required when needed for `NO` resolvability; nullable for naturally two-sided open-ended events), `pm_amm_pool_address`, `creator_fee_bps`, `resolver_fee_share_bps` |
| **Resolver Requirements** | `outcomes` (`YES`, `NO`, `INVALID`), `yes_condition`, `no_condition`, `no_resolution_type` (`MUTUALLY_EXCLUSIVE`, `PREMISE_TERMINATION`, `OPPOSING_COMMITMENT`, `MILESTONE`, `END_DATE`), `resolution_criteria`, `criteria_hash` (32-byte checksum locked on-chain), `accepted_evidence_types[]` (official filing, public records/FOIA, legislative record, corporate registry, investigative documentation, verified press), `minimum_proof_standard`, `invalid_rules`, `evidence_path_confidence` (`CONFIRMED_SOURCE`, `SHOULD_MATERIALIZE`, `MAY_MATERIALIZE`), `authoritative_sources[]` |

---

## 6. Open-Ended Lifecycles, Investigative Resolvers & Optimistic Oracle

### 6.1 Unforced Lifespans & Resolvers as Independent Journalists
- **Truly Open-Ended Lifespans:** Provided a market satisfies dual (`YES` and `NO`) resolvability at creation, there are no arbitrary forced close windows. Markets run on **Static `pm-AMM` pools** (or Dynamic pools when fixed-date) and may stay open indefinitely—even remaining unresolved permanently if the underlying trigger or proof never occurs.
- **Resolvers as Independent Investigative Journalists:** Because many layered or niche political markets explore territory that mainstream media outlets never cover, **Resolvers act as independent investigative researchers and citizen journalists**. They browse open markets whose trading volume has built an attractive **Resolver Pool** (that the specific resolver believes is attractive, "one mans trash is another mans treasure"), investigate primary sources (such as public disclosures, regulatory filings, local registries, or documented field evidence) when the reward justifies the effort, and submit that proof to resolve the market.

### 6.2 Solana-Native Optimistic Oracle (UMA-Inspired)
Market resolution runs on our companion **Rust/Anchor Optimistic Oracle**, adapted from UMA's Optimistic Oracle V3 lifecycle to Solana's PDA model. Market definitions and **Resolver Requirements** are referenced from the Platform (`platform_market_id` + `criteria_hash`), while **submitted evidence packages** are hosted by resolvers on IPFS and retrieved by the Platform via HTTPS gateways (no platform uploads or IPFS node required):

1. **Oracle Request & Resolver Pool Registration:** Upon micro-seeded market deployment via `PlatformSigner` (**Coinbase CDP**), an Oracle Request PDA is initialized referencing `platform_market_id`, `criteria_hash` (locking the market's **Resolver Requirements**), eligible outcomes, required USDC bond, liveness period, and the market's **Resolver Pool** vault (accumulating the creator-set % of swap fees).
2. **Bonded Outcome Proposal (Web UI or Programmatic Resolver API):** When an independent resolver (or automated resolution agent) compiles qualifying proof meeting the market's locked **Resolver Requirements**, they pin their evidence package to IPFS and submit the proposed outcome + **IPFS CID**—either through the **Web Platform UI** (signing via MetaMask or Phantom) or **programmatically via the Platform's Resolver API / direct Solana transaction** (enabling multi-market resolvers and agents to operate without manual UI entry)—locking the USDC proposer bond in escrow.
3. **Challenge / Liveness Period:** Proposal submission opens an on-chain review window during which the Platform fetches and displays the resolver's IPFS evidence via HTTPS gateway for public inspection against the locked **Resolver Requirements**:
   - **Unchallenged Finalization:** Once the liveness window expires undisputed, the outcome finalizes, the proposer's wallet is credited publicly as the **Successful Resolver**, and they claim their **full USDC bond return plus the market's accumulated Resolver Pool**.
4. **Bonded Dispute & Escalation:** If a participant or agent challenges inaccurate, insufficient, or unavailable/unpinned IPFS evidence during the liveness window by posting a matching USDC dispute bond + counter-evidence **IPFS CID** (via the Web UI or Resolver API), the request escalates to the configured **Arbitration policy** (designated resolver arbitration initially, extensible to broader committees), rewarding the prevailing party and slashing the losing bond.
5. **Settlement & Redemption:** Finalization settles the `pm-AMM` pool:
   - Direct wallet traders and LPs redeem USDC directly to their connected MetaMask or Phantom wallets.
   - `SubscriberPosition` PDAs settle back into the platform vault, crediting winning subscribers' **subscription-offset and redeemable surplus balances**.

---

## 7. End-to-End User Flows

### Flow 1: Personalized "Get Up to Speed" Briefing in ChatGPT
1. Entering the Politics Portal in ChatGPT with a linked Platform Account, a user selects "Get up to speed on politics."
2. Using saved **Preference Settings** and past created/joined market history, the app fetches newly opened and active markets grouped by `political_event_id`. The app does not suggest these prediction markets to the user, instead shares the structured data with ChatGPT to identify and enriches with external reporting to create normal ChatGPT repsonse.
3. Refinements (e.g., requesting newer events or shifting from energy to retail policy) restart the lookup while excluding previously surfaced events.

### Flow 2: Qualified Market Discovery to Micro-Seeded Launch
1. Guided by explicit MCP tool schemas, the ChatGPT App stays silent while substance forms, enriches context once relevant, and validates candidate markets (evaluating the best-fitting `NO` condition—event-based, premise-based, milestone-based, or time-based—and prompting the user whenever `YES` and `NO` aren't both clearly resolvable).
2. Redirected to the **Web Platform**, the user configures their **Creator Fee** and **Resolver Pool split %** and signs with MetaMask or Phantom.
3. Funded by a **micro-seed** from the user's **Market Creation Allowance**, `PlatformSigner` (**Coinbase CDP**) deploys the `pm-AMM` pool and Oracle Request on Solana, recording the user's wallet as **Market Creator**.

### Flow 3: Direct Wallet Trading & Subscriber Allowance Predictions
1. On the Web Platform, a predictor selects `YES` or `NO` and signs with **MetaMask** or **Phantom**:
   - **Direct Wallet Trader:** Swaps USDC directly from their own wallet.
   - **Prediction Trader Subscriber:** Signs with a `0 SOL / 0 USDC` wallet while **Coinbase CDP** co-signs gas and funds the fixed, capped allowance trade into a `SubscriberPosition` PDA (`[b"sub_pos", market_id, user_wallet]`).
2. Swap fees build LP returns, **Creator** revenue, and the **Resolver Pool**—signaling to independent resolvers which markets merit deep investigation.

### Flow 4: Independent Investigative Resolution
1. An independent resolver (or resolution agent) inspects an open market's locked **Resolver Requirements** and **Resolver Pool**, gathers verifiable primary evidence satisfying `yes_condition` or `no_condition`, pins the evidence package to IPFS, and submits the outcome + **IPFS CID** with their USDC proposer bond—either via the **Web Platform UI** or programmatically via the **Resolver API**.
2. After the liveness window (or arbitration if disputed via counter-evidence IPFS CID), the market settles: the **Successful Resolver** receives their bond + **Resolver Pool**, direct traders redeem USDC, and `SubscriberPosition` winnings credit toward future subscription payments and redeemable surplus.

---

## 8. Release Scope & Platform Evolution

### Core Platform (Initial Release)
- **ChatGPT App (MCP / Apps SDK):** Portal greeting, zero-input personalized "Get Up to Speed" flow with exclusion restarts, explicit MCP schema/instruction triggers (zero passive monitoring), dual `YES`/`NO` resolvability & path-to-evidence enforcement (with guided follow-up prompts), and collective sharing/probability steering.
- **Web Platform & Resolver API:** **MetaMask** & **Phantom** wallet accounts, user preference settings, public wallet actor display, `PlatformSigner` (**Coinbase CDP Server Wallets**), platform-owned off-chain metadata with copyable public JSON records (no IPFS for market metadata), a programmatic **Resolver API** for multi-market and agent-driven IPFS CID submissions/disputes, and modular subscriptions (fixed-profit Base Subscription + predefined **Market Creation Micro-Seed Allowance** and **Prediction Trade Allowance** tiers with subscription-offset reward accounting).
- **On-Chain Programs (`pm-AMM` + Companion Anchor Program):** Micro-seeded Static & Dynamic `pm-AMM` binary USDC pools wrapped by our companion Anchor program (USDC **Subscription & Allowance Vaults**, `MarketRegistry`, Creator ↔ Resolver Fee Split Vaults, `SubscriberPosition` PDAs, and UMA-inspired Optimistic Oracle request/propose/dispute/settle lifecycle).

### Future Platform Capabilities
- **Expanded Subscription & Billing Automation:** Automated recurring billing offsets, dynamic allowance top-ups, and creator/resolver analytics dashboards.
- **Commitment Vault Liquidity Scaling:** Crowdfunded liquidity expansion on top of micro-seeded markets.
- **Expanded Arbitration & Institutional Resolvers:** Staked arbitration committees and verified institutional source resolvers.
- **Cross-Market Graph Exploration:** Interactive visual maps exploring causal chains across related political event clusters.
