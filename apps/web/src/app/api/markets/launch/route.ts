import { NextResponse } from "next/server";
import { z } from "zod";
import { launchDraftToMarket } from "@/lib/local-store";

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
  return NextResponse.json({ market });
}
