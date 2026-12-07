import { NextResponse } from "next/server";
import { z } from "zod";
import { isValidIpfsCid } from "@/lib/ipfs-gateway";

const PrepareDisputeSchema = z.object({
  platform_market_id: z.string().min(1).max(64),
  wallet_address: z.string().min(32).max(44),
  ipfs_cid: z.string().refine(isValidIpfsCid, "Invalid IPFS CID (expected CIDv0 or CIDv1)"),
});

/**
 * POST /api/resolver/prepare-dispute — Prepares an unsigned ycdp_oracle::dispute_outcome
 * transaction for programmatic signing by challengers or agents (REQ-RES-02).
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = PrepareDisputeSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid dispute request", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  return NextResponse.json({
    program_id: "Ycdp9rac1e111111111111111111111111111111111",
    instruction: "dispute_outcome",
    signer: parsed.data.wallet_address,
    args: {
      platform_market_id: parsed.data.platform_market_id,
      dispute_cid: parsed.data.ipfs_cid,
    },
    cluster: process.env.SOLANA_CLUSTER ?? "devnet",
  });
}
