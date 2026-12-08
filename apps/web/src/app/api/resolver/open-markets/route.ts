import { NextResponse } from "next/server";
import { listLiveMarkets } from "@/lib/local-store";
import { getPrisma } from "@/lib/db";
import type { MarketEntity } from "@/lib/adapters/market-data-source";

/**
 * GET /api/resolver/open-markets — Lists open markets from PostgreSQL (when DATABASE_URL is set)
 * merged with any in-memory dev markets, plus live Solana Devnet Program IDs (REQ-RES-01).
 */
export async function GET() {
  const oracleProgramId =
    process.env.NEXT_PUBLIC_YCDP_ORACLE_PROGRAM_ID ??
    "36u7iBtqccgPKiTKQ91h1PTdnwkv3GCJs7zEZR83JkFG";
  const platformProgramId =
    process.env.NEXT_PUBLIC_YCDP_PLATFORM_PROGRAM_ID ??
    "5qT3jooStmw524sJmNURXnjchwrvsGjRDYSg4S9gyLyY";

  const prisma = getPrisma();
  let dbMarkets: MarketEntity[] = [];

  if (prisma) {
    try {
      const rows = await prisma.market.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
      });
      dbMarkets = rows.map((row) => ({
        platformMarketId: row.platformMarketId,
        title: row.title,
        yesCondition: row.yesCondition,
        noCondition: row.noCondition,
        noResolutionType: row.noResolutionType,
        expectedEvidencePath: row.minimumProofStandard,
        status: row.status as MarketEntity["status"],
        yesProbabilityPct: 50,
        probabilityHistory: [50, 50],
        volumeUsdc: 1,
        resolverPoolUsdc: Number(
          ((row.creatorFeeBps * row.resolverFeeShareBps) / 100_000_000).toFixed(2),
        ),
        creatorWallet: row.creatorWallet,
        resolverWallet: row.resolverWallet,
        pmAmmPoolAddress: row.pmAmmPoolAddress ?? platformProgramId,
        oracleRequestAddress: row.oracleRequestAddress ?? oracleProgramId,
        criteriaHashHex: row.criteriaHashHex,
        proposalCid: row.proposalCid,
        finalOutcome: null,
        resolvedAt: null,
        resolutionSummary: null,
        seenInChatGptAt: row.createdAt.toISOString(),
        createdAt: row.createdAt.toISOString(),
      }));
    } catch (err) {
      console.error("Prisma open-markets read error:", err);
    }
  }

  const seenIds = new Set(dbMarkets.map((m) => m.platformMarketId));
  const merged = [
    ...dbMarkets,
    ...listLiveMarkets().filter((m) => !seenIds.has(m.platformMarketId)),
  ];

  return NextResponse.json({
    oracle_program_id: oracleProgramId,
    platform_program_id: platformProgramId,
    markets: merged,
  });
}
