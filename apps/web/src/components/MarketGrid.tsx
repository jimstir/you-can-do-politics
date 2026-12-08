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
        yesCondition: "Official primary documentation confirms event occurrence.",
        noCondition: "Official primary documentation confirms opposing outcome or milestone expiry.",
        noResolutionType: "MILESTONE",
        expectedEvidencePath: "Official government record, regulatory filing, or verified reporting.",
        createdAt: new Date().toISOString(),
      });
    }
  }, [refresh]);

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
    <div style={{ minHeight: "100vh", background: "#f9fafb" }}>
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

      <main style={{ maxWidth: 1120, margin: "0 auto", padding: 24 }}>
        {/* Point 2: Top Header Bar (Title, Count Badge, Search, Refresh, Primary CTA) */}
        <header
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 20,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <h1 style={{ margin: 0, fontSize: 22 }}>Active Political Markets</h1>
            <span
              style={{
                fontSize: 12,
                fontWeight: 600,
                padding: "3px 10px",
                borderRadius: 999,
                background: "#e5e7eb",
              }}
            >
              {filtered.length} Active
            </span>
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title or contract address..."
              style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid #d1d5db", minWidth: 230 }}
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
              style={{ padding: "8px 10px", borderRadius: 6, border: "1px solid #d1d5db" }}
            >
              <option value="newest">Sort: Newest</option>
              <option value="bookmarked">Sort: Bookmarked First</option>
              <option value="recently_resolved">Sort: Recently Resolved (New → Old)</option>
              <option value="volume">Sort: Highest Volume</option>
              <option value="contested">Sort: Most Contested</option>
              <option value="resolver_pool">Sort: Highest Resolver Pool</option>
            </select>
            <button onClick={() => void refresh()} style={{ padding: "8px 12px", cursor: "pointer" }}>
              Refresh
            </button>
            <button
              onClick={() => setHistoryOnly((prev) => !prev)}
              style={{
                padding: "8px 12px",
                background: historyOnly ? "#4f46e5" : "#f3f4f6",
                color: historyOnly ? "#ffffff" : "#111827",
                border: "1px solid #d1d5db",
                borderRadius: 6,
                cursor: "pointer",
                fontSize: 14,
              }}
            >
              {historyOnly ? "Viewing History Feed" : "View History Feed"}
            </button>
            <a
              href="/api/resolver/open-markets"
              style={{
                padding: "8px 14px",
                background: "#111827",
                color: "#ffffff",
                textDecoration: "none",
                borderRadius: 6,
                fontSize: 14,
              }}
            >
              + New Market Draft
            </a>
          </div>
        </header>

        {/* Main Body: Clickable Card Grid Only (Zero Summary Hub Banners) */}
        {loading ? (
          <div style={{ padding: 32, textAlign: "center", color: "#6b7280" }}>
            Loading live markets...
          </div>
        ) : filtered.length === 0 ? (
          <div
            style={{
              padding: 40,
              textAlign: "center",
              background: "#ffffff",
              borderRadius: 10,
              border: "1px dashed #d1d5db",
              color: "#4b5563",
            }}
          >
            <strong>No active markets yet.</strong>
            <p style={{ marginTop: 6, fontSize: 14 }}>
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
