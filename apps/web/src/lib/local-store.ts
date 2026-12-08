import { computeCriteriaHash, type CanonicalPublicMarketRecord } from "./public-record";
import type { MarketEntity } from "./adapters/market-data-source";

export interface MarketDraftRecord {
  draftId: string;
  userId: string;
  title: string;
  yesCondition: string;
  noCondition: string;
  noResolutionType: string;
  expectedEvidencePath: string;
  createdAt: string;
}

interface LocalStoreState {
  drafts: Map<string, MarketDraftRecord>;
  markets: MarketEntity[];
}

const globalForStore = globalThis as unknown as { __ycdpStore?: LocalStoreState };

function getStore(): LocalStoreState {
  if (!globalForStore.__ycdpStore) {
    globalForStore.__ycdpStore = {
      drafts: new Map(),
      markets: [],
    };
  }
  return globalForStore.__ycdpStore;
}

export function saveDraft(draft: MarketDraftRecord): MarketDraftRecord {
  getStore().drafts.set(draft.draftId, draft);
  return draft;
}

export function getDraft(draftId: string): MarketDraftRecord | null {
  return getStore().drafts.get(draftId) ?? null;
}

export function listLiveMarkets(): MarketEntity[] {
  const store = getStore();
  store.markets = store.markets.filter(
    (m) => !m.title.startsWith("Political Market (draft_"),
  );
  return store.markets;
}

export function markMarketsSeenInChatGpt(marketIds?: string[]): void {
  const now = new Date().toISOString();
  const store = getStore();
  for (const m of store.markets) {
    if (!marketIds || marketIds.includes(m.platformMarketId)) {
      if (!m.seenInChatGptAt) {
        m.seenInChatGptAt = now;
      }
    }
  }
}

export function recordSuggestedMarketInHistory(params: {
  id: string;
  title: string;
  yesCondition?: string;
  noCondition?: string;
  summary?: string;
}): MarketEntity {
  const store = getStore();
  const existing = store.markets.find(
    (m) => m.title.toLowerCase() === params.title.toLowerCase(),
  );
  if (existing) {
    if (!existing.seenInChatGptAt) {
      existing.seenInChatGptAt = new Date().toISOString();
    }
    return existing;
  }

  const now = new Date().toISOString();
  const entity: MarketEntity = {
    platformMarketId: params.id,
    title: params.title,
    yesCondition:
      params.yesCondition ??
      "Official primary source confirms the event occurred.",
    noCondition:
      params.noCondition ??
      "Official primary source confirms opposing outcome or milestone expiry.",
    noResolutionType: "MILESTONE",
    expectedEvidencePath:
      params.summary ??
      "Suggested in ChatGPT Politics Portal — click Create Market to launch on-chain.",
    status: "DRAFT",
    yesProbabilityPct: 50,
    probabilityHistory: [50, 50],
    volumeUsdc: 0,
    resolverPoolUsdc: 0,
    creatorWallet: "ChatGPT Suggestion",
    resolverWallet: null,
    pmAmmPoolAddress: "Not launched yet",
    oracleRequestAddress: "Not launched yet",
    criteriaHashHex: "pending-launch",
    proposalCid: null,
    finalOutcome: null,
    resolvedAt: null,
    resolutionSummary: params.summary ?? null,
    seenInChatGptAt: now,
    createdAt: now,
  };

  store.markets.unshift(entity);
  return entity;
}

export function launchDraftToMarket(params: {
  draftId: string;
  title?: string;
  yesCondition?: string;
  noCondition?: string;
  noResolutionType?: string;
  expectedEvidencePath?: string;
  creatorWallet: string;
  initialSeedUsdc: number;
  creatorFeeBps: number;
  resolverFeeShareBps: number;
  poolVariant: "STATIC" | "DYNAMIC";
}): MarketEntity {
  const store = getStore();
  const draft = store.drafts.get(params.draftId);
  const title = params.title?.trim() || draft?.title || `Political Market (${params.draftId})`;

  const publicRecord: CanonicalPublicMarketRecord = {
    platform_market_id: params.draftId,
    title,
    description: `Micro-seeded (${params.initialSeedUsdc} USDC) ${params.poolVariant} pm-AMM market.`,
    yes_condition: params.yesCondition ?? draft?.yesCondition ?? "Verified primary source confirms YES.",
    no_condition: params.noCondition ?? draft?.noCondition ?? "Verified primary source confirms NO.",
    no_resolution_type: params.noResolutionType ?? draft?.noResolutionType ?? "MILESTONE",
    resolution_criteria: "Evaluated strictly against locked Resolver Requirements.",
    accepted_evidence_types: ["official_filing", "public_records", "verified_press"],
    minimum_proof_standard: params.expectedEvidencePath ?? draft?.expectedEvidencePath ?? "Primary URL or document pinned to IPFS.",
    invalid_rules: "Resolves INVALID if underlying entity ceases to exist before evaluation.",
    creator_wallet: params.creatorWallet,
    resolver_wallet: null,
    created_at: new Date().toISOString(),
    proposal_cid: null,
    dispute_cid: null,
  };

  const { hex } = computeCriteriaHash(publicRecord);

  const entity: MarketEntity = {
    platformMarketId: params.draftId,
    title,
    yesCondition: publicRecord.yes_condition,
    noCondition: publicRecord.no_condition,
    noResolutionType: publicRecord.no_resolution_type,
    expectedEvidencePath: publicRecord.minimum_proof_standard,
    status: "OPEN",
    yesProbabilityPct: 50,
    probabilityHistory: [50, 50],
    volumeUsdc: params.initialSeedUsdc,
    resolverPoolUsdc: Number(((params.initialSeedUsdc * params.creatorFeeBps * params.resolverFeeShareBps) / 100_000_000).toFixed(2)),
    creatorWallet: params.creatorWallet,
    resolverWallet: null,
    pmAmmPoolAddress: `PmAmmPoo1${params.draftId.slice(-8)}111111111111111111111111111`,
    oracleRequestAddress: `0rac1eReq${params.draftId.slice(-8)}111111111111111111111111111`,
    criteriaHashHex: hex,
    proposalCid: null,
    finalOutcome: null,
    resolvedAt: null,
    resolutionSummary: null,
    seenInChatGptAt: draft?.createdAt ?? publicRecord.created_at,
    createdAt: publicRecord.created_at,
  };

  store.markets.unshift(entity);
  store.drafts.delete(params.draftId);
  return entity;
}
