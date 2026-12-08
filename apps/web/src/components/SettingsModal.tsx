"use client";

import React, { useState } from "react";

interface SettingsModalProps {
  open: boolean;
  connectedWallet: string | null;
  hasTradeAllowanceSub: boolean;
  onToggleSubscription: (enabled: boolean) => void;
  onClose: () => void;
}

/**
 * Subscription, Allowances, Usage Activity & Preference Settings Modal (docs/ui-components.md).
 */
export function SettingsModal({
  open,
  connectedWallet,
  hasTradeAllowanceSub,
  onToggleSubscription,
  onClose,
}: SettingsModalProps) {
  const [region, setRegion] = useState("Haiti");
  const [creationTierUsdc, setCreationTierUsdc] = useState(5);
  const [tradeTierUsdc, setTradeTierUsdc] = useState(10);
  const [enableCreationSuggestions, setEnableCreationSuggestions] = useState(true);

  if (!open) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(10,12,16,0.72)", backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 65,
      }}
    >
      <div
        style={{
          background: "#22252b", color: "#f3f4f6", border: "1px solid #353a45", boxShadow: "0 20px 50px rgba(0,0,0,0.55)",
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
          <h2 style={{ margin: 0, fontSize: 18 }}>Account &amp; Subscription Settings</h2>
          <button onClick={onClose} style={{ cursor: "pointer" }}>
            Close
          </button>
        </div>

        <div style={{ background: "#1b1e24", border: "1px solid #2e333d", color: "#e5e7eb", padding: 12, borderRadius: 8, fontSize: 13, display: "flex", flexDirection: "column", gap: 6 }}>
          <div>
            <strong>Subscription Status:</strong>{" "}
            {hasTradeAllowanceSub ? "Active (USDC Smart-Contract Managed)" : "Not Subscribed (Direct Wallet Mode)"}
          </div>
          <div>
            <strong>Wallet:</strong>{" "}
            <span style={{ fontFamily: "monospace" }}>
              {connectedWallet ? `${connectedWallet.slice(0, 8)}...${connectedWallet.slice(-4)}` : "Not connected"}
            </span>
          </div>
          {hasTradeAllowanceSub && (
            <>
              <div><strong>Remaining Market Creation Allowance:</strong> ${creationTierUsdc.toFixed(2)} USDC</div>
              <div><strong>Remaining Prediction Trade Allowance:</strong> ${tradeTierUsdc.toFixed(2)} USDC</div>
              <div><strong>Monthly Position Usage:</strong> 0 / 25 transactions before renewal</div>
            </>
          )}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, fontSize: 13 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span>Market Creation Tier (USDC)</span>
            <select
              value={creationTierUsdc}
              onChange={(e) => setCreationTierUsdc(Number(e.target.value))}
              style={{ padding: 8, borderRadius: 6, border: "1px solid #3f4554", background: "#1b1e24", color: "#f3f4f6" }}
            >
              <option value={5}>$5 USDC</option>
              <option value={10}>$10 USDC</option>
              <option value={25}>$25 USDC</option>
            </select>
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span>Prediction Trade Tier (USDC)</span>
            <select
              value={tradeTierUsdc}
              onChange={(e) => setTradeTierUsdc(Number(e.target.value))}
              style={{ padding: 8, borderRadius: 6, border: "1px solid #3f4554", background: "#1b1e24", color: "#f3f4f6" }}
            >
              <option value={0}>None (Direct Wallet Only)</option>
              <option value={10}>$10 USDC ($1/trade cap)</option>
              <option value={25}>$25 USDC ($1/trade cap)</option>
            </select>
          </label>
        </div>

        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>
          <span>Preferred Political Region (for ChatGPT &quot;Get Up to Speed&quot;)</span>
          <input
            type="text"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            style={{ padding: 8, borderRadius: 6, border: "1px solid #3f4554", background: "#1b1e24", color: "#f3f4f6" }}
          />
        </label>

        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
          <input
            type="checkbox"
            checked={enableCreationSuggestions}
            onChange={(e) => setEnableCreationSuggestions(e.target.checked)}
          />
          <span>Show both new market creation &amp; current market suggestions in ChatGPT</span>
        </label>

        <button
          onClick={() => onToggleSubscription(!hasTradeAllowanceSub)}
          style={{
            padding: "10px 14px",
            background: "#10b981",
            color: "#0b1117",
            border: "none",
            borderRadius: 6,
            cursor: "pointer",
            fontWeight: 600,
          }}
        >
          {hasTradeAllowanceSub
            ? "Switch to Direct Wallet Mode (Demo Toggle)"
            : `Activate USDC Subscription ($${(5 + creationTierUsdc + tradeTierUsdc).toFixed(2)} USDC/mo)`}
        </button>
      </div>
    </div>
  );
}
