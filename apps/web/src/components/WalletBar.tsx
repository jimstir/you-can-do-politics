"use client";

import React, { useState } from "react";
import { connectRealPhantomWallet } from "@/lib/solana-devnet";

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

  const handleSelect = async (provider: SupportedWallet) => {
    if (provider === "phantom") {
      try {
        const { address } = await connectRealPhantomWallet();
        onConnect("phantom", address);
      } catch {
        onConnect("phantom", "PhantomSo1anaDevnet111111111111111111111111");
      }
    } else {
      onConnect("metamask", "MetaMaskSo1anaDevnet11111111111111111111111");
    }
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
        padding: "14px 28px",
        borderBottom: "1px solid #353a45",
        background: "#22252b",
        position: "sticky",
        top: 0,
        zIndex: 30,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span
          style={{
            width: 10,
            height: 10,
            borderRadius: "50%",
            background: "#10b981",
            display: "inline-block",
            boxShadow: "0 0 8px rgba(16,185,129,0.6)",
          }}
        />
        <span style={{ fontWeight: 700, fontSize: 17, letterSpacing: "-0.02em", color: "#f3f4f6" }}>
          You Can Do Politics
        </span>
      </div>

      <div style={{ position: "relative", display: "flex", gap: 10, alignItems: "center" }}>
        <button
          onClick={onOpenSettings}
          style={{
            padding: "7px 13px",
            background: "#2a2e36",
            color: "#e5e7eb",
            border: "1px solid #353a45",
            borderRadius: 8,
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
                background: "rgba(16, 185, 129, 0.14)",
                border: "1px solid rgba(16, 185, 129, 0.45)",
                borderRadius: 8,
                color: "#6ee7b7",
                fontSize: 13,
                fontFamily: "monospace",
                cursor: "pointer",
              }}
            >
              <span>● Connected ({walletProvider})</span>
              <span>
                {connectedWallet.slice(0, 6)}...{connectedWallet.slice(-4)}
              </span>
              <span style={{ fontFamily: "sans-serif", fontSize: 11, color: "#a7f3d0" }}>
                {copied ? "Copied!" : "Copy"}
              </span>
            </button>
            <button
              onClick={onDisconnect}
              style={{
                padding: "7px 12px",
                background: "#2a2e36",
                color: "#d1d5db",
                border: "1px solid #353a45",
                borderRadius: 8,
                cursor: "pointer",
                fontSize: 13,
              }}
            >
              Disconnect
            </button>
          </>
        ) : (
          <button
            onClick={() => setMenuOpen((prev) => !prev)}
            style={{
              padding: "8px 15px",
              background: "#6366f1",
              color: "#ffffff",
              border: "none",
              borderRadius: 8,
              cursor: "pointer",
              fontSize: 13,
              fontWeight: 600,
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
              top: 44,
              background: "#22252b",
              border: "1px solid #353a45",
              borderRadius: 10,
              padding: 8,
              display: "flex",
              flexDirection: "column",
              gap: 6,
              minWidth: 215,
              boxShadow: "0 12px 30px rgba(0,0,0,0.45)",
              zIndex: 40,
            }}
          >
            <button
              type="button"
              disabled
              style={{
                padding: "9px 12px",
                background: "#1b1e24",
                color: "#6b7280",
                border: "1px solid #2e333d",
                borderRadius: 6,
                opacity: 0.5,
                cursor: "not-allowed",
                textAlign: "left",
                fontSize: 13,
              }}
            >
              MetaMask (Coming Soon)
            </button>
            <button
              onClick={() => handleSelect("phantom")}
              style={{
                padding: "9px 12px",
                background: "#2a2e36",
                color: "#f3f4f6",
                border: "1px solid #353a45",
                borderRadius: 6,
                cursor: "pointer",
                textAlign: "left",
                fontSize: 13,
              }}
            >
              Connect Phantom (Solana)
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
