"use client";

import React, { useState } from "react";
import type { MarketEntity } from "@/lib/adapters/market-data-source";

interface LiquidityModalProps {
  market: MarketEntity | null;
  connectedWallet: string | null;
  onClose: () => void;
}

/**
 * Dedicated Liquidity Provider (LP) Modal for pm-AMM pools (docs/ui-components.md).
 */
export function LiquidityModal({
  market,
  connectedWallet,
  onClose,
}: LiquidityModalProps) {
  const [amountUsdc, setAmountUsdc] = useState(25);
  const [userLpUsdc, setUserLpUsdc] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  if (!market) return null;

  const currentPoolTvl = (market.volumeUsdc ?? 0) + userLpUsdc;

  const handleAddLiquidity = () => {
    if (!connectedWallet) {
      setStatusMessage("Connect MetaMask or Phantom first to provide USDC liquidity.");
      return;
    }
    if (amountUsdc <= 0) {
      setStatusMessage("Enter a positive USDC amount.");
      return;
    }
    setUserLpUsdc((prev) => prev + amountUsdc);
    setStatusMessage(
      `Deposited $${amountUsdc.toFixed(2)} USDC into pm-AMM pool (${market.pmAmmPoolAddress.slice(0, 10)}...).`,
    );
  };

  const handleRemoveLiquidity = () => {
    if (!connectedWallet) {
      setStatusMessage("Connect MetaMask or Phantom first.");
      return;
    }
    if (userLpUsdc <= 0) {
      setStatusMessage("No LP shares available to withdraw.");
      return;
    }
    const withdrawn = userLpUsdc;
    setUserLpUsdc(0);
    setStatusMessage(`Withdrew $${withdrawn.toFixed(2)} USDC + accrued swap fees.`);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 70,
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          padding: 24,
          width: "100%",
          maxWidth: 500,
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Provide Liquidity (pm-AMM LP)</h2>
          <button onClick={onClose} style={{ cursor: "pointer" }}>
            Close
          </button>
        </div>

        <div style={{ background: "#f9fafb", padding: 12, borderRadius: 8, fontSize: 13, display: "flex", flexDirection: "column", gap: 4 }}>
          <div style={{ fontWeight: 700 }}>{market.title}</div>
          <div><strong>Pool Liquidity (TVL):</strong> ${currentPoolTvl.toFixed(2)} USDC</div>
          <div><strong>Your LP Position:</strong> ${userLpUsdc.toFixed(2)} USDC</div>
          <div style={{ color: "#4b5563", marginTop: 4 }}>
            Adding USDC increases the pm-AMM liquidity parameter L, tightening spreads and earning a share of swap fees.
          </div>
        </div>

        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>
          <span>Deposit Amount (USDC)</span>
          <input
            type="number"
            min={1}
            step={5}
            value={amountUsdc}
            onChange={(e) => setAmountUsdc(Number(e.target.value))}
            style={{ padding: 8, borderRadius: 6, border: "1px solid #d1d5db" }}
          />
        </label>

        <div style={{ display: "flex", gap: 8 }}>
          <button
            onClick={handleAddLiquidity}
            style={{
              flex: 1,
              padding: "10px 12px",
              background: "#111827",
              color: "#ffffff",
              border: "none",
              borderRadius: 6,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Add Liquidity
          </button>
          <button
            onClick={handleRemoveLiquidity}
            disabled={userLpUsdc <= 0}
            style={{
              flex: 1,
              padding: "10px 12px",
              cursor: userLpUsdc > 0 ? "pointer" : "not-allowed",
              opacity: userLpUsdc > 0 ? 1 : 0.55,
            }}
          >
            Remove Liquidity
          </button>
        </div>

        {statusMessage && (
          <div style={{ fontSize: 13, color: "#1f2937", background: "#eef2ff", padding: 10, borderRadius: 6 }}>
            {statusMessage}
          </div>
        )}
      </div>
    </div>
  );
}
