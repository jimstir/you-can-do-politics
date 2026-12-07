"use client";

import React, { useState } from "react";
import type { MarketDraftRecord } from "@/lib/local-store";
import type { SupportedWallet } from "./WalletBar";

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
  const [initialSeedUsdc, setInitialSeedUsdc] = useState(1.0);
  const [creatorFeePct, setCreatorFeePct] = useState(2.0);
  const [resolverSplitPct, setResolverSplitPct] = useState(25);
  const [poolVariant, setPoolVariant] = useState<"STATIC" | "DYNAMIC">("STATIC");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!draft) return null;

  const handleLaunch = async () => {
    if (!connectedWallet) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/markets/launch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draftId: draft.draftId,
          creatorWallet: connectedWallet,
          initialSeedUsdc,
          creatorFeeBps: Math.round(creatorFeePct * 100),
          resolverFeeShareBps: Math.round(resolverSplitPct * 100),
          poolVariant,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to launch market");
      }
      onLaunched();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Launch failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 60,
      }}
    >
      <div
        style={{
          background: "#ffffff",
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
          <button onClick={onClose} style={{ cursor: "pointer" }}>
            Close
          </button>
        </div>

        <div style={{ background: "#f9fafb", padding: 12, borderRadius: 8, fontSize: 13 }}>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>{draft.title}</div>
          <div><strong>YES:</strong> {draft.yesCondition}</div>
          <div><strong>NO ({draft.noResolutionType}):</strong> {draft.noCondition}</div>
          <div><strong>Evidence Path:</strong> {draft.expectedEvidencePath}</div>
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
              style={{ padding: 8, borderRadius: 6, border: "1px solid #d1d5db" }}
            />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span>Pool Type</span>
            <select
              value={poolVariant}
              onChange={(e) => setPoolVariant(e.target.value as "STATIC" | "DYNAMIC")}
              style={{ padding: 8, borderRadius: 6, border: "1px solid #d1d5db" }}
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
              style={{ padding: 8, borderRadius: 6, border: "1px solid #d1d5db" }}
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
              style={{ padding: 8, borderRadius: 6, border: "1px solid #d1d5db" }}
            />
          </label>
        </div>

        {!connectedWallet ? (
          <div
            style={{
              background: "#fefce8",
              border: "1px solid #fde047",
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
                onClick={() =>
                  onConnect("metamask", "MetaMaskSo1anaDevnet11111111111111111111111")
                }
                style={{ flex: 1, padding: "8px 10px", cursor: "pointer" }}
              >
                Connect MetaMask
              </button>
              <button
                onClick={() =>
                  onConnect("phantom", "PhantomSo1anaDevnet111111111111111111111111")
                }
                style={{ flex: 1, padding: "8px 10px", cursor: "pointer" }}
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
              background: "#111827",
              color: "#ffffff",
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
