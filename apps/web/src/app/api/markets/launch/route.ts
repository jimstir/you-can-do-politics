import { NextResponse } from "next/server";
import { z } from "zod";
import { launchDraftToMarket } from "@/lib/local-store";
import { getPrisma } from "@/lib/db";

const LaunchSchema = z.object({
  draftId: z.string().min(1),
  title: z.string().optional(),
  yesCondition: z.string().optional(),
  noCondition: z.string().optional(),
  noResolutionType: z.string().optional(),
  expectedEvidencePath: z.string().optional(),
  creatorWallet: z.string().min(32).max(44),
  initialSeedUsdc: z.number().min(0.5).max(1000),
  creatorFeeBps: z.number().int().min(0).max(500),
  resolverFeeShareBps: z.number().int().min(0).max(10_000),
  poolVariant: z.enum(["STATIC", "DYNAMIC"]).default("STATIC"),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = LaunchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid launch parameters", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const market = launchDraftToMarket(parsed.data);

  const prisma = getPrisma();
  if (prisma) {
    try {
      const user = await prisma.userAccount.upsert({
        where: { walletAddress: parsed.data.creatorWallet },
        update: {},
        create: {
          walletAddress: parsed.data.creatorWallet,
          walletProvider: parsed.data.creatorWallet.toLowerCase().includes("metamask")
            ? "metamask"
            : "phantom",
        },
      });

      const slug = `${market.platformMarketId}-${Date.now().toString(36)}`;
      await prisma.market.upsert({
        where: { platformMarketId: market.platformMarketId },
        update: {
          status: market.status,
          title: market.title,
        },
        create: {
          platformMarketId: market.platformMarketId,
          slug,
          title: market.title,
          description: `Micro-seeded ($${parsed.data.initialSeedUsdc} USDC) ${parsed.data.poolVariant} pm-AMM market.`,
          status: market.status,
          creatorUserId: user.id,
          creatorWallet: market.creatorWallet,
          pmAmmPoolAddress: market.pmAmmPoolAddress,
          oracleRequestAddress: market.oracleRequestAddress,
          poolVariant: parsed.data.poolVariant,
          creatorFeeBps: parsed.data.creatorFeeBps,
          resolverFeeShareBps: parsed.data.resolverFeeShareBps,
          yesCondition: market.yesCondition,
          noCondition: market.noCondition,
          noResolutionType: market.noResolutionType,
          resolutionCriteria: "Evaluated strictly against locked Resolver Requirements.",
          acceptedEvidenceTypes: ["official_filing", "public_records", "verified_press"],
          minimumProofStandard: market.expectedEvidencePath,
          invalidRules: "Resolves INVALID if underlying entity ceases to exist before evaluation.",
          criteriaHashHex: market.criteriaHashHex,
          openedAt: new Date(),
        },
      });
    } catch (err) {
      console.error("Prisma market persistence error:", err);
    }
  }

  return NextResponse.json({ market });
}
