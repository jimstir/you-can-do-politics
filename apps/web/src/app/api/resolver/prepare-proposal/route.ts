import { NextResponse } from "next/server";
import { z } from "zod";
import { isValidIpfsCid } from "@/lib/ipfs-gateway";

const PrepareProposalSchema = z.object({
  platform_market_id: z.string().min(1).max(64),
  wallet_address: z.string().min(32).max(44),
  outcome: z.enum(["YES", "NO", "INVALID"]),
  ipfs_cid: z.string().refine(isValidIpfsCid, "Invalid IPFS CID (expected CIDv0 or CIDv1)"),
});

/**
 * POST /api/resolver/prepare-proposal — Prepares an unsigned ycdp_oracle::propose_outcome
 * transaction for programmatic signing by resolvers or agents (REQ-RES-02).
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = PrepareProposalSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid proposal request", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const outcomeCode =
    parsed.data.outcome === "YES" ? 1 : parsed.data.outcome === "NO" ? 2 : 3;

  return NextResponse.json({
    program_id: "Ycdp9rac1e111111111111111111111111111111111",
    instruction: "propose_outcome",
    signer: parsed.data.wallet_address,
    args: {
      platform_market_id: parsed.data.platform_market_id,
      proposed_outcome: outcomeCode,
      proposal_cid: parsed.data.ipfs_cid,
    },
    cluster: process.env.SOLANA_CLUSTER ?? "devnet",
  });
}
