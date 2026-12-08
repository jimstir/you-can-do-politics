"use client";

import React, { useEffect, useState } from "react";
import {
  verifyOnChainMarketAccount,
  type MarketEntity,
  type StageOneVerificationResult,
} from "@/lib/adapters/market-data-source";

interface MarketActionModalProps {
  market: MarketEntity | null;
  hasTradeAllowanceSub: boolean;
  onOpenResolverInfo: (market: MarketEntity) => void;
  onOpenLiquidity: (market: MarketEntity) => void;
  onClose: () => void;
}

/**
 * Two-Stage Trading Modal (REQ-UI-05, REQ-UI-06):
 * - Sub Allowance buttons render ONLY for subscribed users (`hasTradeAllowanceSub`).
 * - Resolver evidence & Public JSON live in the dedicated `ResolverInfoModal`.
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

  useEffect(() => {
    if (!market) return;
    setStageOne(null);
    setStatusMessage(null);
    void verifyOnChainMarketAccount(market).then(setStageOne);
  }, [market]);

  if (!market) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.45)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 50,
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          padding: 24,
          width: "100%",
          maxWidth: 520,
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>{market.title}</h2>
          <button onClick={onClose} style={{ cursor: "pointer" }}>
            Close
          </button>
        </div>

        {/* Qualifying YES & NO Requirements */}
        <div style={{ padding: 12, borderRadius: 8, background: "#f9fafb", fontSize: 13, display: "flex", flexDirection: "column", gap: 4 }}>
          <strong>Requirements:</strong>
          <div>YES = {market.yesCondition || "Official primary documentation confirms the event occurred."}</div>
          <div>NO = {market.noCondition || "Official primary documentation confirms the opposing outcome or milestone passed without occurrence."}</div>
        </div>

        {/* Stage 1: On-Chain Program Owner & Discriminator Pre-Flight */}
        <div style={{ padding: 10, borderRadius: 8, background: "#f9fafb", fontSize: 12 }}>
          <strong>Stage 1 Verification:</strong>{" "}
          {stageOne === null
            ? "Verifying program owner & 8-byte discriminator..."
            : stageOne.verified
              ? `Verified (${stageOne.programOwner.slice(0, 8)}..., disc: 0x${stageOne.discriminatorHex})`
              : `Blocked: ${stageOne.reason}`}
        </div>

        {/* Stage 2: Constrained Trading Execution */}
        {stageOne?.verified && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <button
                onClick={() => setStatusMessage("Direct USDC YES swap ready for wallet signature.")}
                style={{ padding: "10px 12px", cursor: "pointer" }}
              >
                Buy YES (Direct USDC)
              </button>
              <button
                onClick={() => setStatusMessage("Direct USDC NO swap ready for wallet signature.")}
                style={{ padding: "10px 12px", cursor: "pointer" }}
              >
                Buy NO (Direct USDC)
              </button>

              {hasTradeAllowanceSub && (
                <>
                  <button
                    onClick={() =>
                      setStatusMessage(
                        "Subscriber Allowance YES trade ready (0 SOL / 0 USDC user wallet, Coinbase CDP co-signed).",
                      )
                    }
                    style={{ padding: "10px 12px", cursor: "pointer" }}
                  >
                    Predict YES (Sub Allowance)
                  </button>
                  <button
                    onClick={() =>
                      setStatusMessage(
                        "Subscriber Allowance NO trade ready (0 SOL / 0 USDC user wallet, Coinbase CDP co-signed).",
                      )
                    }
                    style={{ padding: "10px 12px", cursor: "pointer" }}
                  >
                    Predict NO (Sub Allowance)
                  </button>
                </>
              )}
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={() => setStatusMessage("Swap YES ↔ NO / Sell back to USDC prepared on pm-AMM.")}
                style={{ flex: 1, padding: "8px 12px", cursor: "pointer" }}
              >
                Swap / Sell Shares
              </button>
              <button
                disabled={market.status !== "RESOLVED" && market.status !== "SETTLED"}
                onClick={() => setStatusMessage("Redeeming winning USDC rewards to your account.")}
                style={{
                  flex: 1,
                  padding: "8px 12px",
                  cursor: market.status === "RESOLVED" || market.status === "SETTLED" ? "pointer" : "not-allowed",
                  opacity: market.status === "RESOLVED" || market.status === "SETTLED" ? 1 : 0.55,
                }}
              >
                Redeem Rewards
              </button>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <button
                onClick={() => void navigator.clipboard.writeText(market.pmAmmPoolAddress)}
                style={{ padding: "6px 10px", fontSize: 12, cursor: "pointer" }}
              >
                Copy Market Address
              </button>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={() => onOpenLiquidity(market)}
                  style={{
                    padding: "8px 14px",
                    background: "#f3f4f6",
                    border: "1px solid #d1d5db",
                    borderRadius: 6,
                    cursor: "pointer",
                    fontWeight: 500,
                  }}
                >
                  Liquidity (LP)
                </button>
                <button
                  onClick={() => onOpenResolverInfo(market)}
                  style={{
                    padding: "8px 14px",
                    background: "#f3f4f6",
                    border: "1px solid #d1d5db",
                    borderRadius: 6,
                    cursor: "pointer",
                    fontWeight: 500,
                  }}
                >
                  Resolver Info
                </button>
              </div>
            </div>
          </div>
        )}

        {statusMessage && (
          <div style={{ fontSize: 13, color: "#1f2937", background: "#eef2ff", padding: 10, borderRadius: 6 }}>
            {statusMessage}
          </div>
        )}
      </div>
    </div>
  );
}
