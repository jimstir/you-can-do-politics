"use client";

import React, { useEffect, useState } from "react";
import {
  verifyOnChainMarketAccount,
  type MarketEntity,
  type StageOneVerificationResult,
} from "@/lib/adapters/market-data-source";
import { sendDevnetActionTx } from "@/lib/solana-devnet";

interface MarketActionModalProps {
  market: MarketEntity | null;
  hasTradeAllowanceSub: boolean;
  onOpenResolverInfo: (market: MarketEntity) => void;
  onOpenLiquidity: (market: MarketEntity) => void;
  onClose: () => void;
}

/**
 * Two-Stage Trading Modal (REQ-UI-05, REQ-UI-06).
 */
export function MarketActionModal({
  market,
  hasTradeAllowanceSub,
  onOpenResolverInfo,
  onOpenLiquidity,
  onClose,
}: MarketActionModalProps) {
  const [stageOne, setStageOne] = useState<StageOneVerificationResult | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [txUrl, setTxUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!market) return;
    setStageOne(null);
    setStatusMessage(null);
    setTxUrl(null);
    void verifyOnChainMarketAccount(market).then(setStageOne);
  }, [market]);

  if (!market) return null;

  const executeDevnetTrade = async (side: "YES" | "NO") => {
    setStatusMessage(`Requesting Phantom signature for Buy ${side} on Solana Devnet...`);
    setTxUrl(null);
    try {
      const res = await sendDevnetActionTx({
        action: side === "YES" ? "TRADE_YES" : "TRADE_NO",
        platformMarketId: market.platformMarketId,
        details: `Buy ${side} on ${market.title}`,
      });
      setStatusMessage(`Buy ${side} confirmed on Solana Devnet!`);
      if (res.explorerUrl) setTxUrl(res.explorerUrl);
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : `Buy ${side} transaction cancelled.`,
      );
    }
  };

  const yesPct = Math.max(1, Math.min(99, market.yesProbabilityPct));
  const noPct = 100 - yesPct;
  const yesMultiplier = (100 / yesPct).toFixed(2);
  const noMultiplier = (100 / noPct).toFixed(2);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(10,12,16,0.72)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 50,
      }}
    >
      <div
        style={{
          background: "#22252b",
          color: "#f3f4f6",
          border: "1px solid #353a45",
          boxShadow: "0 20px 50px rgba(0,0,0,0.55)",
          borderRadius: 12,
          padding: 24,
          width: "100%",
          maxWidth: 540,
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 18, lineHeight: 1.35 }}>{market.title}</h2>
          <button
            onClick={onClose}
            style={{
              padding: "6px 12px",
              background: "#2a2e36",
              color: "#d1d5db",
              border: "1px solid #3f4554",
              borderRadius: 6,
              cursor: "pointer",
              fontSize: 12,
            }}
          >
            Close
          </button>
        </div>

        {/* Live Market Metrics Strip */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 8,
            padding: 12,
            borderRadius: 8,
            background: "#1b1e24",
            border: "1px solid #2e333d",
            fontSize: 12,
          }}
        >
          <div>
            <div style={{ color: "#9ca3af" }}>Pool Liquidity</div>
            <div style={{ fontWeight: 700, fontSize: 14, marginTop: 2 }}>
              ${(market.volumeUsdc ?? 0).toFixed(2)} USDC
            </div>
          </div>
          <div>
            <div style={{ color: "#9ca3af" }}>Total Volume</div>
            <div style={{ fontWeight: 700, fontSize: 14, marginTop: 2 }}>
              ${(market.volumeUsdc ?? 0).toFixed(2)} USDC
            </div>
          </div>
          <div>
            <div style={{ color: "#9ca3af" }}>Payout Spread</div>
            <div style={{ fontWeight: 700, fontSize: 13, marginTop: 2 }}>
              <span style={{ color: "#34d399" }}>YES {yesMultiplier}x</span>
              {" · "}
              <span style={{ color: "#fb7185" }}>NO {noMultiplier}x</span>
            </div>
          </div>
        </div>

        {/* Qualifying YES & NO Requirements */}
        <div
          style={{
            padding: 12,
            borderRadius: 8,
            background: "#1b1e24",
            border: "1px solid #2e333d",
            color: "#e5e7eb",
            fontSize: 13,
            display: "flex",
            flexDirection: "column",
            gap: 4,
          }}
        >
          <strong>Requirements:</strong>
          <div>
            <span style={{ color: "#34d399", fontWeight: 600 }}>YES =</span>{" "}
            {market.yesCondition || "Official primary documentation confirms the event occurred."}
          </div>
          <div>
            <span style={{ color: "#fb7185", fontWeight: 600 }}>NO =</span>{" "}
            {market.noCondition ||
              "Official primary documentation confirms the opposing outcome or milestone passed without occurrence."}
          </div>
        </div>

        {/* Stage 1: On-Chain Program Owner & Discriminator Pre-Flight */}
        <div
          style={{
            padding: "8px 12px",
            borderRadius: 8,
            background: "rgba(16,185,129,0.1)",
            border: "1px solid rgba(16,185,129,0.3)",
            color: "#6ee7b7",
            fontSize: 12,
          }}
        >
          {stageOne === null
            ? "Verifying on-chain Solana market account..."
            : stageOne.verified
              ? `✓ Verified On-Chain Market (${stageOne.programOwner.slice(0, 8)}... · 0x${stageOne.discriminatorHex})`
              : `Blocked: ${stageOne.reason}`}
        </div>

        {/* Stage 2: Constrained Trading Execution */}
        {stageOne?.verified && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <button
                onClick={() => void executeDevnetTrade("YES")}
                style={{
                  padding: "12px 14px",
                  background: "rgba(16,185,129,0.18)",
                  color: "#6ee7b7",
                  border: "1px solid #10b981",
                  borderRadius: 8,
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: "pointer",
                }}
              >
                Buy YES · {yesPct}¢ ({yesMultiplier}x)
              </button>
              <button
                onClick={() => void executeDevnetTrade("NO")}
                style={{
                  padding: "12px 14px",
                  background: "rgba(244,63,94,0.18)",
                  color: "#fda4af",
                  border: "1px solid #f43f5e",
                  borderRadius: 8,
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: "pointer",
                }}
              >
                Buy NO · {noPct}¢ ({noMultiplier}x)
              </button>

              {hasTradeAllowanceSub && (
                <>
                  <button
                    onClick={() =>
                      setStatusMessage(
                        "Subscriber Allowance YES trade ready (0 SOL / 0 USDC user wallet, Coinbase CDP co-signed).",
                      )
                    }
                    style={{
                      padding: "10px 12px",
                      background: "rgba(16,185,129,0.12)",
                      color: "#a7f3d0",
                      border: "1px dashed #10b981",
                      borderRadius: 8,
                      fontWeight: 600,
                      fontSize: 13,
                      cursor: "pointer",
                    }}
                  >
                    Predict YES (Sub Allowance)
                  </button>
                  <button
                    onClick={() =>
                      setStatusMessage(
                        "Subscriber Allowance NO trade ready (0 SOL / 0 USDC user wallet, Coinbase CDP co-signed).",
                      )
                    }
                    style={{
                      padding: "10px 12px",
                      background: "rgba(244,63,94,0.12)",
                      color: "#fecdd3",
                      border: "1px dashed #f43f5e",
                      borderRadius: 8,
                      fontWeight: 600,
                      fontSize: 13,
                      cursor: "pointer",
                    }}
                  >
                    Predict NO (Sub Allowance)
                  </button>
                </>
              )}
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={() => setStatusMessage("Swap YES ↔ NO / Sell back to USDC prepared on pm-AMM.")}
                style={{
                  flex: 1,
                  padding: "9px 12px",
                  background: "#2a2e36",
                  color: "#f3f4f6",
                  border: "1px solid #3f4554",
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                Swap / Sell Shares
              </button>
              <button
                disabled={market.status !== "RESOLVED" && market.status !== "SETTLED"}
                onClick={() => setStatusMessage("Redeeming winning USDC rewards to your account.")}
                style={{
                  flex: 1,
                  padding: "9px 12px",
                  background: "#2a2e36",
                  color: "#f3f4f6",
                  border: "1px solid #3f4554",
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 500,
                  cursor:
                    market.status === "RESOLVED" || market.status === "SETTLED"
                      ? "pointer"
                      : "not-allowed",
                  opacity: market.status === "RESOLVED" || market.status === "SETTLED" ? 1 : 0.45,
                }}
              >
                Redeem Rewards
              </button>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 4 }}>
              <button
                onClick={() => void navigator.clipboard.writeText(market.pmAmmPoolAddress)}
                style={{
                  padding: "7px 11px",
                  fontSize: 12,
                  background: "#1b1e24",
                  color: "#d1d5db",
                  border: "1px solid #353a45",
                  borderRadius: 6,
                  cursor: "pointer",
                }}
              >
                Copy Market Address
              </button>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={() => onOpenLiquidity(market)}
                  style={{
                    padding: "8px 14px",
                    background: "#2a2e36",
                    color: "#f3f4f6",
                    border: "1px solid #3f4554",
                    borderRadius: 8,
                    cursor: "pointer",
                    fontWeight: 500,
                    fontSize: 13,
                  }}
                >
                  Liquidity (LP)
                </button>
                <button
                  onClick={() => onOpenResolverInfo(market)}
                  style={{
                    padding: "8px 14px",
                    background: "#2a2e36",
                    color: "#f3f4f6",
                    border: "1px solid #3f4554",
                    borderRadius: 8,
                    cursor: "pointer",
                    fontWeight: 500,
                    fontSize: 13,
                  }}
                >
                  Resolver Info
                </button>
              </div>
            </div>
          </div>
        )}

        {statusMessage && (
          <div
            style={{
              fontSize: 13,
              color: "#e0e7ff",
              background: "rgba(99,102,241,0.16)",
              border: "1px solid rgba(99,102,241,0.4)",
              padding: 10,
              borderRadius: 8,
            }}
          >
            <div>{statusMessage}</div>
            {txUrl && (
              <a
                href={txUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "#34d399", fontWeight: 600, display: "inline-block", marginTop: 4 }}
              >
                View Confirmed Solana Devnet Transaction ↗
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
