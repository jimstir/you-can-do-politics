"use client";

import React, { useState } from "react";
import type { MarketEntity } from "@/lib/adapters/market-data-source";

interface HistoryFeedViewProps {
  historyMarkets: MarketEntity[];
  bookmarkedMarkets: MarketEntity[];
  onBack: () => void;
  onOpenTradeModal: (market: MarketEntity) => void;
  onOpenResolverInfo: (market: MarketEntity) => void;
}

/**
 * Split-Pane History Feed (docs/ui-components.md):
 * Top bar: Back to Markets button + List switcher (ChatGPT History | Bookmarks).
 * Left column: ordered list of markets.
 * Right column: wider Examine Panel with "Investigate in ChatGPT" deep link.
 */
export function HistoryFeedView({
  historyMarkets,
  bookmarkedMarkets,
  onBack,
  onOpenTradeModal,
  onOpenResolverInfo,
}: HistoryFeedViewProps) {
  const [listSource, setListSource] = useState<"chatgpt" | "bookmarks">("chatgpt");
  const markets = listSource === "chatgpt" ? historyMarkets : bookmarkedMarkets;

  const [activeId, setActiveId] = useState<string | null>(
    markets[0]?.platformMarketId ?? null,
  );

  const selected =
    markets.find((m) => m.platformMarketId === activeId) ?? markets[0] ?? null;

  const isResolved =
    selected && (selected.status === "RESOLVED" || selected.status === "SETTLED");

  const chatGptPrompt = selected
    ? encodeURIComponent(
        `Continue investigating this You Can Do Politics market (${selected.platformMarketId}): "${selected.title}". Current status: ${
          isResolved
            ? `RESOLVED ${selected.finalOutcome ?? ""} (${selected.resolutionSummary ?? "finalized"})`
            : `OPEN (${selected.yesProbabilityPct}% YES)`
        }. What are the latest developments and downstream implications?`,
      )
    : "";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {/* History Feed Top Bar: Back Button + Source Toggle */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          padding: "10px 14px",
          background: "#22252b",
          borderRadius: 10,
          border: "1px solid #353a45",
        }}
      >
        <button
          type="button"
          onClick={onBack}
          style={{
            padding: "7px 12px",
            background: "#2a2e36",
            color: "#e5e7eb",
            border: "1px solid #353a45",
            borderRadius: 8,
            cursor: "pointer",
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          ← Back to Market Grid
        </button>

        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            onClick={() => setListSource("chatgpt")}
            style={{
              padding: "7px 14px",
              borderRadius: 8,
              border: `1px solid ${listSource === "chatgpt" ? "#818cf8" : "#353a45"}`,
              background: listSource === "chatgpt" ? "#6366f1" : "#1b1e24",
              color: listSource === "chatgpt" ? "#ffffff" : "#9ca3af",
              cursor: "pointer",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            ChatGPT Suggestion History ({historyMarkets.length})
          </button>
          <button
            type="button"
            onClick={() => setListSource("bookmarks")}
            style={{
              padding: "7px 14px",
              borderRadius: 8,
              border: `1px solid ${listSource === "bookmarks" ? "#f59e0b" : "#353a45"}`,
              background: listSource === "bookmarks" ? "rgba(245,158,11,0.18)" : "#1b1e24",
              color: listSource === "bookmarks" ? "#fbbf24" : "#9ca3af",
              cursor: "pointer",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            ★ Bookmarks ({bookmarkedMarkets.length})
          </button>
        </div>
      </div>

      {markets.length === 0 ? (
        <div
          style={{
            padding: 48,
            textAlign: "center",
            background: "#22252b",
            borderRadius: 12,
            border: "1px dashed #353a45",
            color: "#9ca3af",
          }}
        >
          <strong style={{ color: "#f3f4f6", fontSize: 16 }}>
            {listSource === "chatgpt"
              ? "No ChatGPT suggestion history yet."
              : "No bookmarked markets yet."}
          </strong>
          <p style={{ marginTop: 8, fontSize: 14 }}>
            {listSource === "chatgpt"
              ? "Markets you encounter or draft in the ChatGPT Politics Portal will appear here as a chronological research & resolution feed."
              : "Click the ☆ star on any market card in the main grid to bookmark it for quick tracking here."}
          </p>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(280px, 38%) 1fr",
            gap: 18,
            alignItems: "start",
          }}
        >
      {/* Left Column: Ordered History List */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {markets.map((m) => {
          const active = selected?.platformMarketId === m.platformMarketId;
          const mResolved = m.status === "RESOLVED" || m.status === "SETTLED";
          return (
            <button
              key={m.platformMarketId}
              type="button"
              onClick={() => setActiveId(m.platformMarketId)}
              style={{
                textAlign: "left",
                padding: 14,
                borderRadius: 10,
                background: active ? "#2a2e36" : "#22252b",
                border: `1px solid ${active ? "#6366f1" : "#353a45"}`,
                color: "#f3f4f6",
                cursor: "pointer",
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    padding: "2px 8px",
                    borderRadius: 999,
                    background: mResolved ? "rgba(16,185,129,0.16)" : "#1b1e24",
                    color: mResolved ? "#6ee7b7" : "#a5b4fc",
                  }}
                >
                  {mResolved ? `RESOLVED: ${m.finalOutcome ?? "FINAL"}` : `${m.yesProbabilityPct}% YES`}
                </span>
                <span style={{ fontSize: 11, color: "#9ca3af" }}>
                  {new Date(m.resolvedAt ?? m.seenInChatGptAt ?? m.createdAt).toLocaleDateString()}
                </span>
              </div>
              <strong style={{ fontSize: 14, lineHeight: 1.35 }}>{m.title}</strong>
            </button>
          );
        })}
      </div>

      {/* Right Column: Wider Examine Panel */}
      {selected && (
        <div
          style={{
            background: "#22252b",
            border: "1px solid #353a45",
            borderRadius: 12,
            padding: 24,
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 20, lineHeight: 1.35, color: "#f3f4f6" }}>
              {selected.title}
            </h2>
            <span
              style={{
                fontSize: 12,
                fontWeight: 600,
                padding: "4px 10px",
                borderRadius: 999,
                background: isResolved ? "rgba(16,185,129,0.16)" : "#2a2e36",
                color: isResolved ? "#6ee7b7" : "#d1d5db",
              }}
            >
              {isResolved ? `RESOLVED: ${selected.finalOutcome ?? "FINAL"}` : selected.status}
            </span>
          </div>

          <div
            style={{
              padding: 14,
              borderRadius: 8,
              background: "#1b1e24",
              border: "1px solid #2e333d",
              fontSize: 13,
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <strong>Requirements:</strong>
            <div>
              <span style={{ color: "#34d399", fontWeight: 600 }}>YES =</span>{" "}
              {selected.yesCondition || "Official primary documentation confirms the event occurred."}
            </div>
            <div>
              <span style={{ color: "#fb7185", fontWeight: 600 }}>NO =</span>{" "}
              {selected.noCondition ||
                "Official primary documentation confirms the opposing outcome or milestone passed."}
            </div>
            <div style={{ color: "#9ca3af", marginTop: 4 }}>
              <strong>Expected Evidence:</strong>{" "}
              {selected.expectedEvidencePath || "Official filing or corroborated primary reporting pinned to IPFS."}
            </div>
          </div>

          {isResolved ? (
            <div
              style={{
                padding: 14,
                borderRadius: 8,
                background: "rgba(16,185,129,0.1)",
                border: "1px solid rgba(16,185,129,0.3)",
                fontSize: 13,
              }}
            >
              <strong style={{ color: "#6ee7b7" }}>
                Final Resolution ({selected.finalOutcome ?? "YES"})
              </strong>
              <p style={{ margin: "6px 0 0", color: "#e5e7eb" }}>
                {selected.resolutionSummary || "Finalized via ycdp_oracle Optimistic Oracle."}
              </p>
            </div>
          ) : (
            <div style={{ display: "flex", gap: 16, fontSize: 13, color: "#d1d5db" }}>
              <span>
                <strong style={{ color: "#34d399" }}>YES {selected.yesProbabilityPct}%</strong> /{" "}
                <strong style={{ color: "#fb7185" }}>NO {100 - selected.yesProbabilityPct}%</strong>
              </span>
              <span>Volume: ${(selected.volumeUsdc ?? 0).toFixed(2)} USDC</span>
              <span>Resolver Pool: ${selected.resolverPoolUsdc.toFixed(2)} USDC</span>
            </div>
          )}

          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, paddingTop: 6 }}>
            <a
              href={`https://chatgpt.com/?q=${chatGptPrompt}`}
              target="_blank"
              rel="noreferrer"
              style={{
                padding: "10px 16px",
                background: "#6366f1",
                color: "#ffffff",
                textDecoration: "none",
                borderRadius: 8,
                fontWeight: 600,
                fontSize: 13,
              }}
            >
              Investigate in ChatGPT →
            </a>
            <button
              onClick={() => onOpenTradeModal(selected)}
              style={{
                padding: "10px 14px",
                background: "#10b981",
                color: "#0b1117",
                border: "none",
                borderRadius: 8,
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              Trade / Liquidity
            </button>
            <button
              onClick={() => onOpenResolverInfo(selected)}
              style={{
                padding: "10px 14px",
                background: "#2a2e36",
                color: "#f3f4f6",
                border: "1px solid #3f4554",
                borderRadius: 8,
                fontWeight: 500,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              Resolver Info
            </button>
          </div>
        </div>
      )}
        </div>
      )}
    </div>
  );
}
