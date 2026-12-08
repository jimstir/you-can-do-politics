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

function ProbabilityChart({ history, currentPct }: { history?: number[]; currentPct: number }) {
  const points = history && history.length >= 2 ? history : [50, currentPct];
  const width = 240;
  const height = 46;
  const coords = points
    .map((pct, i) => {
      const x = (i / Math.max(1, points.length - 1)) * width;
      const y = height - (Math.max(0, Math.min(100, pct)) / 100) * height;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const strokeColor = currentPct > 50 ? "#10b981" : currentPct < 50 ? "#f43f5e" : "#9ca3af";

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{
        width: "100%",
        height: 46,
        background: "#1b1e24",
        borderRadius: 8,
        border: "1px solid #2e333d",
      }}
      aria-label="Probability lean chart"
    >
      <line x1="0" y1={height / 2} x2={width} y2={height / 2} stroke="#3f4554" strokeDasharray="4 4" />
      <polyline fill="none" stroke={strokeColor} strokeWidth="2.5" points={coords} />
    </svg>
  );
}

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
      className="ycdp-card"
      role="button"
      tabIndex={0}
      onClick={() => onSelect(market)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") onSelect(market);
      }}
      style={{
        textAlign: "left",
        padding: 18,
        borderRadius: 12,
        border: "1px solid #353a45",
        background: "#22252b",
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" }}>
        <strong style={{ fontSize: 15, lineHeight: 1.4, color: "#f3f4f6", flex: 1 }}>
          {market.title}
        </strong>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <button
            type="button"
            onClick={handleBookmark}
            aria-label={isBookmarked ? "Remove bookmark" : "Bookmark market"}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              fontSize: 17,
              color: isBookmarked ? "#f59e0b" : "#6b7280",
              padding: 0,
            }}
          >
            {isBookmarked ? "★" : "☆"}
          </button>
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              padding: "3px 9px",
              borderRadius: 999,
              background: isResolved ? "rgba(16,185,129,0.16)" : "#2a2e36",
              color: isResolved ? "#6ee7b7" : "#d1d5db",
              border: `1px solid ${isResolved ? "rgba(16,185,129,0.4)" : "#353a45"}`,
            }}
          >
            {isResolved ? `RESOLVED: ${market.finalOutcome ?? "FINAL"}` : market.status}
          </span>
        </div>
      </div>

      {market.seenInChatGptAt && (
        <div style={{ fontSize: 11, color: "#a5b4fc", fontWeight: 500 }}>
          ● Seen in ChatGPT Politics Portal
        </div>
      )}

      {isResolved ? (
        <div
          style={{
            background: "rgba(16,185,129,0.1)",
            border: "1px solid rgba(16,185,129,0.3)",
            borderRadius: 8,
            padding: 12,
            fontSize: 13,
            display: "flex",
            flexDirection: "column",
            gap: 4,
          }}
        >
          <div style={{ fontWeight: 600, color: "#6ee7b7" }}>
            Outcome: {market.finalOutcome ?? "YES"}
            {market.resolvedAt ? ` • ${new Date(market.resolvedAt).toLocaleDateString()}` : ""}
          </div>
          <div style={{ color: "#e5e7eb" }}>
            {market.resolutionSummary || "Verified primary evidence finalized via Optimistic Oracle."}
          </div>
          {market.resolverWallet && (
            <div style={{ fontSize: 11, color: "#9ca3af", fontFamily: "monospace" }}>
              Resolver: {shortAddr(market.resolverWallet)}
            </div>
          )}
        </div>
      ) : (
        <>
          <ProbabilityChart history={market.probabilityHistory} currentPct={market.yesProbabilityPct} />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
            <div>
              <span style={{ color: "#34d399", fontWeight: 700 }}>YES {market.yesProbabilityPct}%</span>
              <span style={{ color: "#6b7280" }}> / </span>
              <span style={{ color: "#fb7185", fontWeight: 700 }}>
                NO {100 - market.yesProbabilityPct}%
              </span>
            </div>
            <div style={{ color: "#d1d5db", fontWeight: 600 }}>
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
          color: "#9ca3af",
          borderTop: "1px solid #2e333d",
          paddingTop: 10,
        }}
      >
        <span style={{ fontFamily: "monospace" }}>{shortAddr(market.pmAmmPoolAddress)}</span>
        <button
          type="button"
          onClick={(e) => void handleCopyAddress(e)}
          style={{
            padding: "3px 9px",
            fontSize: 11,
            background: "#2a2e36",
            color: "#e5e7eb",
            border: "1px solid #353a45",
            borderRadius: 5,
            cursor: "pointer",
          }}
        >
          {copied ? "Copied!" : "Copy Address"}
        </button>
      </div>
    </div>
  );
}
