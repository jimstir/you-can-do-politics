"use client";

import React, { useState } from "react";
import type { MarketEntity } from "@/lib/adapters/market-data-source";

interface ResolverInfoModalProps {
  market: MarketEntity | null;
  connectedWallet: string | null;
  onClose: () => void;
}

/**
 * Dedicated Resolver Info & Evidence Submission Modal (recorded in docs/ui-components.md).
 */
export function ResolverInfoModal({
  market,
  connectedWallet,
  onClose,
}: ResolverInfoModalProps) {
  const [proposedOutcome, setProposedOutcome] = useState<"YES" | "NO" | "INVALID">("YES");
  const [ipfsCid, setIpfsCid] = useState("");
  const [copiedJson, setCopiedJson] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  if (!market) return null;

  const handleCopyPublicJson = async () => {
    const res = await fetch(
      `/api/markets/${encodeURIComponent(market.platformMarketId)}/public-record`,
    );
    if (!res.ok) return;
    const data = (await res.json()) as { canonical_json: string };
    await navigator.clipboard.writeText(data.canonical_json);
    setCopiedJson(true);
  };

  const handlePrepareProposal = async () => {
    if (!connectedWallet) {
      setStatusMessage("Connect MetaMask or Phantom first to submit a bonded proposal.");
      return;
    }
    const res = await fetch("/api/resolver/prepare-proposal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        platform_market_id: market.platformMarketId,
        wallet_address: connectedWallet,
        outcome: proposedOutcome,
        ipfs_cid: ipfsCid,
      }),
    });
    const data = await res.json();
    setStatusMessage(
      res.ok
        ? `Prepared ycdp_oracle::propose_outcome (${proposedOutcome}) for ${data.signer}`
        : `Error: ${data.error ?? "Invalid IPFS CID"}`,
    );
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(10,12,16,0.72)", backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 70,
      }}
    >
      <div
        style={{
          background: "#22252b", color: "#f3f4f6", border: "1px solid #353a45", boxShadow: "0 20px 50px rgba(0,0,0,0.55)",
          borderRadius: 12,
          padding: 24,
          width: "100%",
          maxWidth: 540,
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Resolver Info &amp; Evidence Submission</h2>
          <button onClick={onClose} style={{ cursor: "pointer" }}>
            Close
          </button>
        </div>

        <div style={{ background: "#1b1e24", border: "1px solid #2e333d", color: "#e5e7eb", padding: 12, borderRadius: 8, fontSize: 13, display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ fontWeight: 700 }}>{market.title}</div>
          <strong>Requirements:</strong>
          <div>YES = {market.yesCondition || "Official primary documentation confirms the event occurred."}</div>
          <div>NO = {market.noCondition || "Official primary documentation confirms the opposing outcome or milestone passed without occurrence."}</div>
          <div><strong>Expected Evidence Path:</strong> {market.expectedEvidencePath || "Official government record, regulatory filing, or verified reporting pinned to IPFS."}</div>
          <div><strong>Resolver Pool Bounty:</strong> ${market.resolverPoolUsdc.toFixed(2)} USDC</div>
          <div style={{ fontFamily: "monospace", fontSize: 11, wordBreak: "break-all", marginTop: 2 }}>
            <strong>criteria_hash (SHA-256):</strong> {market.criteriaHashHex}
          </div>
          <div style={{ marginTop: 4, color: "#9ca3af" }}>
            Pin primary evidence to IPFS and submit your CID below (or programmatically via{" "}
            <code>POST /api/resolver/prepare-proposal</code>).
          </div>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <select
            value={proposedOutcome}
            onChange={(e) => setProposedOutcome(e.target.value as "YES" | "NO" | "INVALID")}
            style={{ padding: "8px 10px", border: "1px solid #3f4554", background: "#1b1e24", color: "#f3f4f6", borderRadius: 6 }}
          >
            <option value="YES">YES</option>
            <option value="NO">NO</option>
            <option value="INVALID">INVALID</option>
          </select>
          <input
            type="text"
            value={ipfsCid}
            onChange={(e) => setIpfsCid(e.target.value)}
            placeholder="Resolver IPFS CID (bafy... or Qm...)"
            style={{ flex: 1, padding: "8px 10px", border: "1px solid #3f4554", background: "#1b1e24", color: "#f3f4f6", borderRadius: 6 }}
          />
          <button onClick={handlePrepareProposal} style={{ padding: "8px 12px", cursor: "pointer" }}>
            Propose Outcome
          </button>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <button onClick={handleCopyPublicJson} style={{ padding: "6px 12px", cursor: "pointer" }}>
            {copiedJson ? "Copied Public JSON" : "Copy Public JSON"}
          </button>
          <span style={{ fontSize: 12, color: "#9ca3af" }}>
            Verify SHA-256 against Solana criteria_hash
          </span>
        </div>

        {statusMessage && (
          <div style={{ fontSize: 13, color: "#e0e7ff", background: "rgba(99,102,241,0.16)", border: "1px solid rgba(99,102,241,0.4)", padding: 10, borderRadius: 6 }}>
            {statusMessage}
          </div>
        )}
      </div>
    </div>
  );
}
