"use client";

import React from "react";
import type { MarketEntity } from "@/lib/adapters/market-data-source";

interface MarketCardProps {
  market: MarketEntity;
  onSelect: (market: MarketEntity) => void;
}

function shortWallet(addr: string | null): string {
  if (!addr) return "Unresolved";
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

/**
 * Self-contained clickable Market Card (ui-card-grid §1 Point 3 & REQ-UI-04).
 */
export function MarketCard({ market, onSelect }: MarketCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(market)}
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
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
        <strong style={{ fontSize: 15, color: "#111827" }}>{market.title}</strong>
        <span
          style={{
            fontSize: 11,
            fontWeight: 600,
            padding: "2px 8px",
            borderRadius: 999,
            background: "#f3f4f6",
            color: "#1f2937",
            height: "fit-content",
          }}
        >
          {market.status}
        </span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13 }}>
        <div>
          <div style={{ color: "#6b7280" }}>YES Probability</div>
          <div style={{ fontWeight: 600 }}>{market.yesProbabilityPct}%</div>
        </div>
        <div>
          <div style={{ color: "#6b7280" }}>Resolver Pool</div>
          <div style={{ fontWeight: 600 }}>${market.resolverPoolUsdc.toFixed(2)} USDC</div>
        </div>
        <div>
          <div style={{ color: "#6b7280" }}>Creator</div>
          <div style={{ fontFamily: "monospace" }}>{shortWallet(market.creatorWallet)}</div>
        </div>
        <div>
          <div style={{ color: "#6b7280" }}>Resolver</div>
          <div style={{ fontFamily: "monospace" }}>{shortWallet(market.resolverWallet)}</div>
        </div>
      </div>
    </button>
  );
}
