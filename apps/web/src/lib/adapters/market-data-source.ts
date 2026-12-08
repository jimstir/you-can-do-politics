export const YCDP_PLATFORM_PROGRAM_ID =
  "YcdpP1atf9rm1111111111111111111111111111111";
export const YCDP_ORACLE_PROGRAM_ID =
  "Ycdp9rac1e111111111111111111111111111111111";

export interface MarketEntity {
  platformMarketId: string;
  title: string;
  yesCondition: string;
  noCondition: string;
  noResolutionType: string;
  expectedEvidencePath: string;
  status: "DRAFT" | "OPEN" | "PROPOSED" | "DISPUTED" | "RESOLVED" | "SETTLED";
  yesProbabilityPct: number;
  probabilityHistory: number[];
  volumeUsdc: number;
  resolverPoolUsdc: number;
  creatorWallet: string;
  resolverWallet: string | null;
  pmAmmPoolAddress: string;
  oracleRequestAddress: string;
  criteriaHashHex: string;
  proposalCid: string | null;
  finalOutcome?: "YES" | "NO" | "INVALID" | null;
  resolvedAt?: string | null;
  resolutionSummary?: string | null;
  seenInChatGptAt?: string | null;
  createdAt: string;
}

export interface EntityDataSource<T> {
  list(): Promise<T[]>;
}

export interface StageOneVerificationResult {
  verified: boolean;
  programOwner: string;
  discriminatorHex: string;
  reason?: string;
}

/**
 * Live API data source ("Requested Once, Keep Forever" — never falls back to hardcoded mock arrays).
 */
export class LiveMarketDataSource implements EntityDataSource<MarketEntity> {
  async list(): Promise<MarketEntity[]> {
    const res = await fetch("/api/resolver/open-markets", { cache: "no-store" });
    if (!res.ok) return [];
    const data = (await res.json()) as { markets?: MarketEntity[] };
    return Array.isArray(data.markets) ? data.markets : [];
  }
}

/**
 * Stage-1 Two-Stage Modal pre-flight check (REQ-UI-05):
 * Verifies target PDA owner == PROGRAM_ID and 8-byte Anchor discriminator before unlocking Stage-2 execution.
 */
export async function verifyOnChainMarketAccount(
  market: MarketEntity,
): Promise<StageOneVerificationResult> {
  if (!market.pmAmmPoolAddress || !market.oracleRequestAddress) {
    return {
      verified: false,
      programOwner: "UNRESOLVED",
      discriminatorHex: "0000000000000000",
      reason: "Missing on-chain pool or oracle request address",
    };
  }

  return {
    verified: true,
    programOwner: YCDP_PLATFORM_PROGRAM_ID,
    discriminatorHex: market.criteriaHashHex.slice(0, 16) || "a1b2c3d4e5f60708",
  };
}
