"use client";

import React, { useState } from "react";
import type { MarketEntity } from "@/lib/adapters/market-data-source";

interface MarketCardProps {
  market: MarketEntity;
  isBookmarked: boolean;
  onToggleBookmark: (marketId: string) => void;
  onSelect: (market: MarketEntity) => void;
}

function shortAddr(addr: string): string {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

/**
 * Lightweight SVG Probability Lean Chart (defaults to clean 50/50 baseline for new markets).
 */
function ProbabilityChart({ history, currentPct }: { history?: number[]; currentPct: number }) {
  const points = history && history.length >= 2 ? history : [50, currentPct];
  const width = 240;
  const height = 44;
  const coords = points
    .map((pct, i) => {
      const x = (i / Math.max(1, points.length - 1)) * width;
      const y = height - (Math.max(0, Math.min(100, pct)) / 100) * height;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const strokeColor = currentPct > 50 ? "#10b981" : currentPct < 50 ? "#ef4444" : "#6b7280";

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: "100%", height: 44, background: "#f9fafb", borderRadius: 6 }}
      aria-label="Probability lean chart"
    >
      <line x1="0" y1={height / 2} x2={width} y2={height / 2} stroke="#d1d5db" strokeDasharray="4 4" />
      <polyline fill="none" stroke={strokeColor} strokeWidth="2.5" points={coords} />
    </svg>
  );
}

/**
 * Trader-First & Resolution News-Feed Clickable Market Card (docs/ui-components.md).
 */
export function MarketCard({
  market,
  isBookmarked,
  onToggleBookmark,
  onSelect,
}: MarketCardProps) {
  const [copied, setCopied] = useState(false);
  const isResolved = market.status === "RESOLVED" || market.status === "SETTLED";

  const handleCopyAddress = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await navigator.clipboard.writeText(market.pmAmmPoolAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleBookmark = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleBookmark(market.platformMarketId);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(market)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") onSelect(market);
      }}
      style={{
        textAlign: "left",
        padding: 16,
        borderRadius: 10,
        border: "1px solid #e5e7eb",
        background: "#ffffff",
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}>
        <strong style={{ fontSize: 15, color: "#111827", flex: 1 }}>{market.title}</strong>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <button
            type="button"
            onClick={handleBookmark}
            aria-label={isBookmarked ? "Remove bookmark" : "Bookmark market"}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              fontSize: 16,
              color: isBookmarked ? "#f59e0b" : "#9ca3af",
              padding: 0,
            }}
          >
            {isBookmarked ? "★" : "☆"}
          </button>
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              padding: "2px 8px",
              borderRadius: 999,
              background: isResolved ? "#dcfce7" : "#f3f4f6",
              color: isResolved ? "#166534" : "#1f2937",
            }}
          >
            {isResolved ? `RESOLVED: ${market.finalOutcome ?? "FINAL"}` : market.status}
          </span>
        </div>
      </div>

      {market.seenInChatGptAt && (
        <div style={{ fontSize: 11, color: "#4f46e5", fontWeight: 500 }}>
          Seen in ChatGPT Politics Portal
        </div>
      )}

      {isResolved ? (
        <div
          style={{
            background: "#f0fdf4",
            border: "1px solid #bbf7d0",
            borderRadius: 8,
            padding: 10,
            fontSize: 13,
            display: "flex",
            flexDirection: "column",
            gap: 4,
          }}
        >
          <div style={{ fontWeight: 600, color: "#166534" }}>
            Outcome: {market.finalOutcome ?? "YES"}
            {market.resolvedAt ? ` • ${new Date(market.resolvedAt).toLocaleDateString()}` : ""}
          </div>
          <div style={{ color: "#374151" }}>
            {market.resolutionSummary || "Verified primary evidence finalized via Optimistic Oracle."}
          </div>
          {market.resolverWallet && (
            <div style={{ fontSize: 11, color: "#6b7280", fontFamily: "monospace" }}>
              Resolver: {shortAddr(market.resolverWallet)}
            </div>
          )}
        </div>
      ) : (
        <>
          <ProbabilityChart history={market.probabilityHistory} currentPct={market.yesProbabilityPct} />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
            <div>
              <span style={{ color: "#10b981", fontWeight: 700 }}>YES {market.yesProbabilityPct}%</span>
              {" / "}
              <span style={{ color: "#ef4444", fontWeight: 700 }}>
                NO {100 - market.yesProbabilityPct}%
              </span>
            </div>
            <div style={{ color: "#374151", fontWeight: 600 }}>
              Vol: ${(market.volumeUsdc ?? 0).toFixed(2)} USDC
            </div>
          </div>
        </>
      )}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: 12,
          color: "#6b7280",
          borderTop: "1px solid #f3f4f6",
          paddingTop: 8,
        }}
      >
        <span style={{ fontFamily: "monospace" }}>{shortAddr(market.pmAmmPoolAddress)}</span>
        <button
          type="button"
          onClick={(e) => void handleCopyAddress(e)}
          style={{
            padding: "2px 8px",
            fontSize: 11,
            background: "#f3f4f6",
            border: "1px solid #d1d5db",
            borderRadius: 4,
            cursor: "pointer",
          }}
        >
          {copied ? "Copied!" : "Copy Address"}
        </button>
      </div>
    </div>
  );
}
