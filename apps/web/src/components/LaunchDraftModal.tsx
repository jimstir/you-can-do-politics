"use client";

import React, { useEffect, useState } from "react";
import type { MarketDraftRecord } from "@/lib/local-store";
import type { MarketEntity } from "@/lib/adapters/market-data-source";
import type { SupportedWallet } from "./WalletBar";
import {
  connectRealPhantomWallet,
  sendDevnetActionTx,
} from "@/lib/solana-devnet";

interface LaunchDraftModalProps {
  draft: MarketDraftRecord | null;
  connectedWallet: string | null;
  onConnect: (provider: SupportedWallet, address: string) => void;
  onLaunched: () => void;
  onClose: () => void;
}

export function LaunchDraftModal({
  draft,
  connectedWallet,
  onConnect,
  onLaunched,
  onClose,
}: LaunchDraftModalProps) {
  const [title, setTitle] = useState(draft?.title ?? "");
  const [yesCondition, setYesCondition] = useState(draft?.yesCondition ?? "");
  const [noCondition, setNoCondition] = useState(draft?.noCondition ?? "");
  const [initialSeedUsdc, setInitialSeedUsdc] = useState(1.0);
  const [creatorFeePct, setCreatorFeePct] = useState(2.0);
  const [resolverSplitPct, setResolverSplitPct] = useState(25);
  const [poolVariant, setPoolVariant] = useState<"STATIC" | "DYNAMIC">("STATIC");
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<MarketEntity | null>(null);
  const [devnetTxUrl, setDevnetTxUrl] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (draft) {
      setTitle(draft.title);
      setYesCondition(draft.yesCondition);
      setNoCondition(draft.noCondition);
    }
  }, [draft]);

  if (!draft) return null;

  const copyVal = async (label: string, val: string) => {
    await navigator.clipboard.writeText(val);
    setCopiedKey(label);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleLaunch = async () => {
    if (!connectedWallet) return;
    if (!title.trim()) {
      setError("Please enter a binary YES/NO market question.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      let marketPda: string | null = null;
      let oraclePda: string | null = null;
      try {
        const txResult = await sendDevnetActionTx({
          action: "CREATE_MARKET",
          platformMarketId: draft.draftId,
          details: `${title.trim()} (${poolVariant}, seed=${initialSeedUsdc} USDC)`,
        });
        marketPda = txResult.marketPda;
        oraclePda = txResult.oraclePda;
        if (txResult.explorerUrl) {
          setDevnetTxUrl(txResult.explorerUrl);
        }
      } catch (txErr) {
        console.warn("Devnet Phantom tx skipped/fallback:", txErr);
      }

      const res = await fetch("/api/markets/launch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draftId: draft.draftId,
          title: title.trim(),
          yesCondition: yesCondition.trim() || draft.yesCondition,
          noCondition: noCondition.trim() || draft.noCondition,
          noResolutionType: draft.noResolutionType,
          expectedEvidencePath: draft.expectedEvidencePath,
          creatorWallet: connectedWallet,
          initialSeedUsdc,
          creatorFeeBps: Math.round(creatorFeePct * 100),
          resolverFeeShareBps: Math.round(resolverSplitPct * 100),
          poolVariant,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to launch market");
      }
      const launched = data.market as MarketEntity;
      setReceipt({
        ...launched,
        pmAmmPoolAddress: marketPda ?? launched.pmAmmPoolAddress,
        oracleRequestAddress: oraclePda ?? launched.oracleRequestAddress,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Launch failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <div
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(10,12,16,0.72)", backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 60,
        }}
      >
        <div
          style={{
            background: "#22252b", color: "#f3f4f6", border: "1px solid #353a45", boxShadow: "0 20px 50px rgba(0,0,0,0.55)",
            borderRadius: 12,
            padding: 24,
            width: "100%",
            maxWidth: 560,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 18, color: "#34d399" }}>
            Market Launched Successfully
          </h2>
          <div style={{ background: "#1b1e24", border: "1px solid #2e333d", color: "#e5e7eb", padding: 12, borderRadius: 8, fontSize: 13, display: "flex", flexDirection: "column", gap: 6 }}>
            <div><strong>Market:</strong> {receipt.title}</div>
            <div><strong>Micro-Seed Cost:</strong> ${initialSeedUsdc.toFixed(2)} USDC ({poolVariant})</div>
            <div><strong>Fees:</strong> {creatorFeePct}% Creator Fee ({resolverSplitPct}% to Resolver Pool)</div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily: "monospace", fontSize: 12 }}>
              <span>Market Address: {receipt.pmAmmPoolAddress.slice(0, 14)}...</span>
              <button
                onClick={() => void copyVal("pool", receipt.pmAmmPoolAddress)}
                style={{ padding: "4px 10px", background: "#2a2e36", color: "#e5e7eb", border: "1px solid #3f4554", borderRadius: 6, cursor: "pointer", fontSize: 12 }}
              >
                {copiedKey === "pool" ? "Copied!" : "Copy"}
              </button>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily: "monospace", fontSize: 12 }}>
              <span>Oracle PDA: {receipt.oracleRequestAddress.slice(0, 14)}...</span>
              <button
                onClick={() => void copyVal("oracle", receipt.oracleRequestAddress)}
                style={{ padding: "4px 10px", background: "#2a2e36", color: "#e5e7eb", border: "1px solid #3f4554", borderRadius: 6, cursor: "pointer", fontSize: 12 }}
              >
                {copiedKey === "oracle" ? "Copied!" : "Copy"}
              </button>
            </div>
            {devnetTxUrl && (
              <a
                href={devnetTxUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "#34d399", fontSize: 12, fontWeight: 600, marginTop: 4 }}
              >
                View Confirmed Solana Devnet Transaction ↗
              </a>
            )}
          </div>
          <button
            onClick={() => {
              setReceipt(null);
              onLaunched();
            }}
            style={{
              padding: "10px 14px",
              background: "#10b981",
              color: "#0b1117",
              border: "none",
              borderRadius: 6,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Done — View in Active Markets
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(10,12,16,0.72)", backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 60,
      }}
    >
      <div
        style={{
          background: "#22252b", color: "#f3f4f6", border: "1px solid #353a45", boxShadow: "0 20px 50px rgba(0,0,0,0.55)",
          borderRadius: 12,
          padding: 24,
          width: "100%",
          maxWidth: 560,
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Review &amp; Launch Draft Market</h2>
          <button
            onClick={onClose}
            style={{
              padding: "6px 12px",
              background: "#2a2e36",
              color: "#e5e7eb",
              border: "1px solid #3f4554",
              borderRadius: 6,
              cursor: "pointer",
              fontSize: 13,
            }}
          >
            Close
          </button>
        </div>

        <div style={{ background: "#1b1e24", border: "1px solid #2e333d", color: "#e5e7eb", padding: 12, borderRadius: 8, fontSize: 13, display: "flex", flexDirection: "column", gap: 8 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 12, color: "#9ca3af" }}>Market Question (Binary YES / NO)</span>
            <input
              type="text"
              placeholder="e.g. Will Haiti hold presidential elections before July 2027?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{ padding: 8, borderRadius: 6, border: "1px solid #3f4554", background: "#22252b", color: "#f3f4f6", fontWeight: 600 }}
            />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 12, color: "#9ca3af" }}>YES Condition</span>
            <input
              type="text"
              value={yesCondition}
              onChange={(e) => setYesCondition(e.target.value)}
              style={{ padding: 7, borderRadius: 6, border: "1px solid #3f4554", background: "#22252b", color: "#e5e7eb", fontSize: 12 }}
            />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 12, color: "#9ca3af" }}>NO Condition ({draft.noResolutionType})</span>
            <input
              type="text"
              value={noCondition}
              onChange={(e) => setNoCondition(e.target.value)}
              style={{ padding: 7, borderRadius: 6, border: "1px solid #3f4554", background: "#22252b", color: "#e5e7eb", fontSize: 12 }}
            />
          </label>
          <div style={{ fontSize: 12, color: "#9ca3af" }}><strong>Evidence Path:</strong> {draft.expectedEvidencePath}</div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, fontSize: 13 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span>Micro-Seed Cost (USDC)</span>
            <input
              type="number"
              min={0.5}
              step={0.5}
              value={initialSeedUsdc}
              onChange={(e) => setInitialSeedUsdc(Number(e.target.value))}
              style={{ padding: 8, borderRadius: 6, border: "1px solid #3f4554", background: "#1b1e24", color: "#f3f4f6" }}
            />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span>Pool Type</span>
            <select
              value={poolVariant}
              onChange={(e) => setPoolVariant(e.target.value as "STATIC" | "DYNAMIC")}
              style={{ padding: 8, borderRadius: 6, border: "1px solid #3f4554", background: "#1b1e24", color: "#f3f4f6" }}
            >
              <option value="STATIC">STATIC (Open-Ended)</option>
              <option value="DYNAMIC">DYNAMIC (Fixed Deadline)</option>
            </select>
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span>Creator Fee (%) — max 5%</span>
            <input
              type="number"
              min={0}
              max={5}
              step={0.25}
              value={creatorFeePct}
              onChange={(e) => setCreatorFeePct(Number(e.target.value))}
              style={{ padding: 8, borderRadius: 6, border: "1px solid #3f4554", background: "#1b1e24", color: "#f3f4f6" }}
            />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span>Resolver Pool Share (% of Creator Fee)</span>
            <input
              type="number"
              min={0}
              max={100}
              step={5}
              value={resolverSplitPct}
              onChange={(e) => setResolverSplitPct(Number(e.target.value))}
              style={{ padding: 8, borderRadius: 6, border: "1px solid #3f4554", background: "#1b1e24", color: "#f3f4f6" }}
            />
          </label>
        </div>

        {!connectedWallet ? (
          <div
            style={{
              background: "rgba(245,158,11,0.12)",
              border: "1px solid rgba(245,158,11,0.45)", color: "#fde68a",
              borderRadius: 8,
              padding: 12,
              display: "flex",
              flexDirection: "column",
              gap: 8,
              fontSize: 13,
            }}
          >
            <strong>Step 1: Connect your Solana wallet to launch this market.</strong>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                disabled
                style={{
                  flex: 1,
                  padding: "9px 12px",
                  background: "#2a2e36",
                  color: "#6b7280",
                  border: "1px solid #353a45",
                  borderRadius: 8,
                  fontWeight: 600,
                  fontSize: 13,
                  opacity: 0.5,
                  cursor: "not-allowed",
                }}
              >
                MetaMask (Coming Soon)
              </button>
              <button
                onClick={() =>
                  void connectRealPhantomWallet().then(({ address }) =>
                    onConnect("phantom", address),
                  )
                }
                style={{
                  flex: 1,
                  padding: "9px 12px",
                  background: "#6366f1",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 8,
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                Connect Phantom
              </button>
            </div>
          </div>
        ) : (
          <button
            disabled={submitting}
            onClick={() => void handleLaunch()}
            style={{
              padding: "10px 14px",
              background: "#10b981",
              color: "#0b1117",
              border: "none",
              borderRadius: 6,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {submitting
              ? "Launching on Solana..."
              : `Confirm & Launch Market ($${initialSeedUsdc.toFixed(2)} USDC Seed)`}
          </button>
        )}

        {error && <div style={{ color: "#b91c1c", fontSize: 13 }}>{error}</div>}
      </div>
    </div>
  );
}
