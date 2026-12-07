import { NextResponse } from "next/server";
import {
  computeCriteriaHash,
  serializeCanonicalPublicRecord,
  type CanonicalPublicMarketRecord,
} from "@/lib/public-record";

/**
 * GET /api/markets/:id/public-record — Returns canonical copyable public JSON (REQ-API-02, REQ-API-03).
 * Excludes all internal platform tags; intentionally non-bulk to prevent resource strain (REQ-API-04).
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  const sampleRecord: CanonicalPublicMarketRecord = {
    platform_market_id: id,
    title: "Market record pending database lookup",
    description: "Canonical public record structure anchored on Solana via criteria_hash.",
    yes_condition: "Official primary documentation confirms event occurrence.",
    no_condition: "Official primary documentation confirms opposing outcome or milestone expiry.",
    no_resolution_type: "MILESTONE",
    resolution_criteria: "Evaluated strictly against locked Resolver Requirements.",
    accepted_evidence_types: ["official_filing", "public_records"],
    minimum_proof_standard: "Verifiable primary URL or archived document pinned to IPFS.",
    invalid_rules: "Resolves INVALID if underlying entity ceases to exist prior to evaluation.",
    creator_wallet: "YcdpP1atf9rm1111111111111111111111111111111",
    resolver_wallet: null,
    created_at: new Date(0).toISOString(),
    proposal_cid: null,
    dispute_cid: null,
  };

  const canonicalJson = serializeCanonicalPublicRecord(sampleRecord);
  const { hex: criteriaHashHex } = computeCriteriaHash(sampleRecord);

  return NextResponse.json({
    criteria_hash_sha256: criteriaHashHex,
    canonical_json: canonicalJson,
    record: sampleRecord,
  });
}
