"use client";

import React, { useState } from "react";

export type SupportedWallet = "metamask" | "phantom";

interface WalletBarProps {
  connectedWallet: string | null;
  walletProvider: SupportedWallet | null;
  onConnect: (provider: SupportedWallet, address: string) => void;
  onDisconnect: () => void;
  onOpenSettings: () => void;
}

export function WalletBar({
  connectedWallet,
  walletProvider,
  onConnect,
  onDisconnect,
  onOpenSettings,
}: WalletBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleSelect = (provider: SupportedWallet) => {
    const demoAddr =
      provider === "metamask"
        ? "MetaMaskSo1anaDevnet11111111111111111111111"
        : "PhantomSo1anaDevnet111111111111111111111111";
    onConnect(provider, demoAddr);
    setMenuOpen(false);
  };

  const handleCopyWallet = async () => {
    if (!connectedWallet) return;
    await navigator.clipboard.writeText(connectedWallet);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <nav
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "14px 24px",
        borderBottom: "1px solid #e5e7eb",
        background: "#ffffff",
      }}
    >
      <div style={{ fontWeight: 700, fontSize: 18 }}>You Can Do Politics</div>

      <div style={{ position: "relative", display: "flex", gap: 10, alignItems: "center" }}>
        <button
          onClick={onOpenSettings}
          style={{
            padding: "7px 12px",
            background: "#f3f4f6",
            border: "1px solid #d1d5db",
            borderRadius: 6,
            cursor: "pointer",
            fontSize: 13,
            fontWeight: 500,
          }}
        >
          Settings
        </button>

        {connectedWallet ? (
          <>
            <button
              onClick={() => void handleCopyWallet()}
              title="Click to copy wallet address"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "7px 12px",
                background: "#ecfdf5",
                border: "1px solid #10b981",
                borderRadius: 6,
                color: "#065f46",
                fontSize: 13,
                fontFamily: "monospace",
                cursor: "pointer",
              }}
            >
              <span>● Connected ({walletProvider})</span>
              <span>
                {connectedWallet.slice(0, 6)}...{connectedWallet.slice(-4)}
              </span>
              <span style={{ fontFamily: "sans-serif", fontSize: 11 }}>
                {copied ? "Copied!" : "Copy"}
              </span>
            </button>
            <button onClick={onDisconnect} style={{ padding: "7px 12px", cursor: "pointer" }}>
              Disconnect
            </button>
          </>
        ) : (
          <button
            onClick={() => setMenuOpen((prev) => !prev)}
            style={{
              padding: "8px 14px",
              background: "#111827",
              color: "#ffffff",
              border: "none",
              borderRadius: 6,
              cursor: "pointer",
            }}
          >
            Connect Wallet (MetaMask / Phantom)
          </button>
        )}

        {menuOpen && !connectedWallet && (
          <div
            style={{
              position: "absolute",
              right: 0,
              top: 42,
              background: "#ffffff",
              border: "1px solid #d1d5db",
              borderRadius: 8,
              padding: 8,
              display: "flex",
              flexDirection: "column",
              gap: 6,
              minWidth: 200,
              zIndex: 20,
            }}
          >
            <button onClick={() => handleSelect("metamask")} style={{ padding: "8px 10px", cursor: "pointer" }}>
              Connect MetaMask (Solana)
            </button>
            <button onClick={() => handleSelect("phantom")} style={{ padding: "8px 10px", cursor: "pointer" }}>
              Connect Phantom (Solana)
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
