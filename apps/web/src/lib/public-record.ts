import { createHash } from "node:crypto";

/**
 * Canonical public market record (SPEC-003 §1.1, REQ-API-02, REQ-API-03).
 * Explicitly excludes all internal platform tagging attributes.
 */
export interface CanonicalPublicMarketRecord {
  platform_market_id: string;
  title: string;
  description: string;
  yes_condition: string;
  no_condition: string;
  no_resolution_type: string;
  resolution_criteria: string;
  accepted_evidence_types: string[];
  minimum_proof_standard: string;
  invalid_rules: string;
  creator_wallet: string;
  resolver_wallet: string | null;
  created_at: string;
  proposal_cid: string | null;
  dispute_cid: string | null;
}

/**
 * Produces deterministic canonical JSON (sorted keys) for copyable public verification.
 */
export function serializeCanonicalPublicRecord(record: CanonicalPublicMarketRecord): string {
  const ordered: CanonicalPublicMarketRecord = {
    platform_market_id: record.platform_market_id,
    title: record.title,
    description: record.description,
    yes_condition: record.yes_condition,
    no_condition: record.no_condition,
    no_resolution_type: record.no_resolution_type,
    resolution_criteria: record.resolution_criteria,
    accepted_evidence_types: [...record.accepted_evidence_types],
    minimum_proof_standard: record.minimum_proof_standard,
    invalid_rules: record.invalid_rules,
    creator_wallet: record.creator_wallet,
    resolver_wallet: record.resolver_wallet,
    created_at: record.created_at,
    proposal_cid: record.proposal_cid,
    dispute_cid: record.dispute_cid,
  };
  return JSON.stringify(ordered, null, 2);
}

/**
 * Computes the 32-byte SHA-256 criteria_hash anchored on Solana (REQ-API-03).
 */
export function computeCriteriaHash(record: CanonicalPublicMarketRecord): {
  hex: string;
  bytes: Uint8Array;
} {
  const canonical = serializeCanonicalPublicRecord(record);
  const digest = createHash("sha256").update(canonical, "utf8").digest();
  return {
    hex: digest.toString("hex"),
    bytes: new Uint8Array(digest),
  };
}
