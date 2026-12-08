"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  LiveMarketDataSource,
  type MarketEntity,
} from "@/lib/adapters/market-data-source";
import { MarketCard } from "./MarketCard";
import { MarketActionModal } from "./MarketActionModal";
import { ResolverInfoModal } from "./ResolverInfoModal";
import { LiquidityModal } from "./LiquidityModal";
import { LaunchDraftModal } from "./LaunchDraftModal";
import { SettingsModal } from "./SettingsModal";
import { HistoryFeedView } from "./HistoryFeedView";
import { WalletBar, type SupportedWallet } from "./WalletBar";
import type { MarketDraftRecord } from "@/lib/local-store";

const liveSource = new LiveMarketDataSource();

/**
 * Top Header + Clickable Card Grid (ui-card-grid §1, REQ-UI-02).
 * Zero Summary Hub banners above the grid.
 */
export function MarketGrid() {
  const [markets, setMarkets] = useState<MarketEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [historyOnly, setHistoryOnly] = useState(false);
  const [sortBy, setSortBy] = useState<
    "newest" | "bookmarked" | "recently_resolved" | "volume" | "contested" | "resolver_pool"
  >("newest");
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<MarketEntity | null>(null);
  const [resolverMarket, setResolverMarket] = useState<MarketEntity | null>(null);
  const [liquidityMarket, setLiquidityMarket] = useState<MarketEntity | null>(null);
  const [activeDraft, setActiveDraft] = useState<MarketDraftRecord | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [hasTradeAllowanceSub, setHasTradeAllowanceSub] = useState(false);
  const [connectedWallet, setConnectedWallet] = useState<string | null>(null);
  const [walletProvider, setWalletProvider] = useState<SupportedWallet | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const items = await liveSource.list();
      setMarkets(items);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();

    const params = new URLSearchParams(window.location.search);
    const draftId = params.get("draft");
    const prefill = params.get("prefill");

    if (draftId) {
      void fetch(`/api/drafts/${encodeURIComponent(draftId)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { draft?: MarketDraftRecord } | null) => {
          if (data?.draft) setActiveDraft(data.draft);
        });
    } else if (prefill) {
      setActiveDraft({
        draftId: `draft_${Date.now()}`,
        userId: "guest",
        title: prefill,
        yesCondition:
          params.get("yes") ||
          "Official primary documentation confirms event occurrence.",
        noCondition:
          params.get("no") ||
          "Official primary documentation confirms opposing outcome or milestone expiry.",
        noResolutionType: "MILESTONE",
        expectedEvidencePath:
          params.get("evidence") ||
          "Official government record, regulatory filing, or verified reporting.",
        createdAt: new Date().toISOString(),
      });
    }
  }, [refresh]);

  useEffect(() => {
    const marketId = new URLSearchParams(window.location.search).get("market");
    if (marketId && markets.length > 0 && !selected) {
      const match = markets.find((m) => m.platformMarketId === marketId);
      if (match) setSelected(match);
    }
  }, [markets, selected]);

  const toggleBookmark = (marketId: string) => {
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(marketId)) next.delete(marketId);
      else next.add(marketId);
      return next;
    });
  };

  const filtered = markets
    .filter((m) => {
      if (historyOnly && !m.seenInChatGptAt) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.pmAmmPoolAddress.toLowerCase().includes(q) ||
        m.oracleRequestAddress.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sortBy === "bookmarked") {
        const aBm = bookmarkedIds.has(a.platformMarketId) ? 1 : 0;
        const bBm = bookmarkedIds.has(b.platformMarketId) ? 1 : 0;
        if (bBm !== aBm) return bBm - aBm;
      }
      if (sortBy === "recently_resolved") {
        return (b.resolvedAt ?? "").localeCompare(a.resolvedAt ?? "");
      }
      if (sortBy === "volume") return (b.volumeUsdc ?? 0) - (a.volumeUsdc ?? 0);
      if (sortBy === "resolver_pool") return b.resolverPoolUsdc - a.resolverPoolUsdc;
      if (sortBy === "contested") {
        return Math.abs(a.yesProbabilityPct - 50) - Math.abs(b.yesProbabilityPct - 50);
      }
      return (b.createdAt ?? "").localeCompare(a.createdAt ?? "");
    });

  return (
    <div style={{ minHeight: "100vh", background: "#181a1f", color: "#f3f4f6" }}>
      <WalletBar
        connectedWallet={connectedWallet}
        walletProvider={walletProvider}
        onConnect={(provider, address) => {
          setWalletProvider(provider);
          setConnectedWallet(address);
        }}
        onDisconnect={() => {
          setWalletProvider(null);
          setConnectedWallet(null);
        }}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main style={{ maxWidth: 1160, margin: "0 auto", padding: "28px 24px" }}>
        {/* Point 2: Top Header Bar (Title, Count Badge, Search, Sort, Refresh, History, Primary CTA) */}
        <header
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 24,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, letterSpacing: "-0.02em" }}>
              Active Political Markets
            </h1>
            <span
              style={{
                fontSize: 12,
                fontWeight: 600,
                padding: "3px 10px",
                borderRadius: 999,
                background: "#2a2e36",
                color: "#d1d5db",
                border: "1px solid #353a45",
              }}
            >
              {filtered.length} Active
            </span>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title or contract address..."
              style={{
                padding: "8px 12px",
                borderRadius: 8,
                border: "1px solid #353a45",
                background: "#22252b",
                color: "#f3f4f6",
                minWidth: 230,
                fontSize: 13,
              }}
            />
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as
                    | "newest"
                    | "bookmarked"
                    | "recently_resolved"
                    | "volume"
                    | "contested"
                    | "resolver_pool",
                )
              }
              style={{
                padding: "8px 10px",
                borderRadius: 8,
                border: "1px solid #353a45",
                background: "#22252b",
                color: "#f3f4f6",
                fontSize: 13,
              }}
            >
              <option value="newest">Sort: Newest</option>
              <option value="bookmarked">Sort: Bookmarked First</option>
              <option value="recently_resolved">Sort: Recently Resolved (New → Old)</option>
              <option value="volume">Sort: Highest Volume</option>
              <option value="contested">Sort: Most Contested</option>
              <option value="resolver_pool">Sort: Highest Resolver Pool</option>
            </select>
            <button
              onClick={() => void refresh()}
              style={{
                padding: "8px 12px",
                background: "#2a2e36",
                color: "#e5e7eb",
                border: "1px solid #353a45",
                borderRadius: 8,
                cursor: "pointer",
                fontSize: 13,
              }}
            >
              Refresh
            </button>
            <button
              onClick={() => setHistoryOnly((prev) => !prev)}
              style={{
                padding: "8px 12px",
                background: historyOnly ? "#6366f1" : "#2a2e36",
                color: "#ffffff",
                border: `1px solid ${historyOnly ? "#818cf8" : "#353a45"}`,
                borderRadius: 8,
                cursor: "pointer",
                fontSize: 13,
                fontWeight: 500,
              }}
            >
              {historyOnly ? "Viewing History Feed" : "View History Feed"}
            </button>
            <button
              type="button"
              onClick={() =>
                setActiveDraft({
                  draftId: `draft_${Date.now()}`,
                  userId: connectedWallet ?? "guest",
                  title: "",
                  yesCondition: "Official primary documentation confirms event occurrence.",
                  noCondition: "Official primary documentation confirms opposing outcome or milestone expiry.",
                  noResolutionType: "MILESTONE",
                  expectedEvidencePath: "Official government record, regulatory filing, or verified reporting.",
                  createdAt: new Date().toISOString(),
                })
              }
              style={{
                padding: "8px 14px",
                background: "#10b981",
                color: "#0b1117",
                border: "none",
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              + New Market Draft
            </button>
          </div>
        </header>

        {/* Main Body: Split-Pane History Feed OR Clickable Card Grid (Zero Summary Hub Banners) */}
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "#9ca3af" }}>
            Loading live markets...
          </div>
        ) : historyOnly ? (
          <HistoryFeedView
            historyMarkets={markets.filter((m) => Boolean(m.seenInChatGptAt))}
            bookmarkedMarkets={markets.filter((m) => bookmarkedIds.has(m.platformMarketId))}
            onBack={() => setHistoryOnly(false)}
            onOpenTradeModal={setSelected}
            onOpenResolverInfo={setResolverMarket}
          />
        ) : filtered.length === 0 ? (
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
            <strong style={{ color: "#f3f4f6", fontSize: 16 }}>No active markets yet.</strong>
            <p style={{ marginTop: 8, fontSize: 14 }}>
              Start an investigation in the ChatGPT Politics Portal to draft and launch the first layered market.
            </p>
          </div>
        ) : (
          <section
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
              gap: 16,
            }}
          >
            {filtered.map((market) => (
              <MarketCard
                key={market.platformMarketId}
                market={market}
                isBookmarked={bookmarkedIds.has(market.platformMarketId)}
                onToggleBookmark={toggleBookmark}
                onSelect={setSelected}
              />
            ))}
          </section>
        )}
      </main>

      <MarketActionModal
        market={selected}
        hasTradeAllowanceSub={hasTradeAllowanceSub}
        onOpenResolverInfo={(m) => setResolverMarket(m)}
        onOpenLiquidity={(m) => setLiquidityMarket(m)}
        onClose={() => setSelected(null)}
      />

      <ResolverInfoModal
        market={resolverMarket}
        connectedWallet={connectedWallet}
        onClose={() => setResolverMarket(null)}
      />

      <LiquidityModal
        market={liquidityMarket}
        connectedWallet={connectedWallet}
        onClose={() => setLiquidityMarket(null)}
      />

      <LaunchDraftModal
        draft={activeDraft}
        connectedWallet={connectedWallet}
        onConnect={(provider, address) => {
          setWalletProvider(provider);
          setConnectedWallet(address);
        }}
        onLaunched={() => {
          setActiveDraft(null);
          window.history.replaceState({}, "", "/markets");
          void refresh();
        }}
        onClose={() => {
          setActiveDraft(null);
          window.history.replaceState({}, "", "/markets");
        }}
      />
      <SettingsModal
        open={settingsOpen}
        connectedWallet={connectedWallet}
        hasTradeAllowanceSub={hasTradeAllowanceSub}
        onToggleSubscription={setHasTradeAllowanceSub}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
