"use client";

import { VersionedTransaction } from "@solana/web3.js";

export const YCDP_PLATFORM_PROGRAM_ID_STR =
  process.env.NEXT_PUBLIC_YCDP_PLATFORM_PROGRAM_ID ??
  "5qT3jooStmw524sJmNURXnjchwrvsGjRDYSg4S9gyLyY";

export const YCDP_ORACLE_PROGRAM_ID_STR =
  process.env.NEXT_PUBLIC_YCDP_ORACLE_PROGRAM_ID ??
  "36u7iBtqccgPKiTKQ91h1PTdnwkv3GCJs7zEZR83JkFG";

interface PhantomProvider {
  isPhantom?: boolean;
  publicKey?: { toBase58(): string };
  connect: () => Promise<{ publicKey: { toBase58(): string } }>;
  signAndSendTransaction: (
    tx: VersionedTransaction,
  ) => Promise<{ signature: string }>;
}

function getPhantomProvider(): PhantomProvider | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    phantom?: { solana?: PhantomProvider };
    solana?: PhantomProvider;
  };
  const provider = w.phantom?.solana ?? w.solana;
  return provider?.isPhantom ? provider : null;
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function connectRealPhantomWallet(): Promise<{
  address: string;
  isRealExtension: boolean;
}> {
  const provider = getPhantomProvider();
  if (provider) {
    const resp = await provider.connect();
    return { address: resp.publicKey.toBase58(), isRealExtension: true };
  }
  return {
    address: "PhantomSo1anaDevnet111111111111111111111111",
    isRealExtension: false,
  };
}

/**
 * Prepares a real VersionedTransaction on the Node.js server (zero browser Buffer usage),
 * deserializes from Uint8Array, and prompts Phantom to sign & broadcast on Solana Devnet.
 */
export async function sendDevnetActionTx(_params: {
  action: "CREATE_MARKET" | "TRADE_YES" | "TRADE_NO" | "PROPOSE_OUTCOME";
  platformMarketId: string;
  details: string;
}): Promise<{
  signature: string | null;
  explorerUrl: string | null;
  marketPda: string;
  oraclePda: string;
}> {
  const provider = getPhantomProvider();
  if (!provider) {
    throw new Error(
      "Phantom wallet extension not detected. Please unlock Phantom on Solana Devnet.",
    );
  }

  const { publicKey } = await provider.connect();
  const payerWallet = publicKey.toBase58();

  const res = await fetch("/api/devnet/prepare-tx", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ payerWallet }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    txBase64?: string;
    error?: string;
  };
  if (!res.ok || !data.txBase64) {
    throw new Error(data.error ?? "Failed to prepare Devnet transaction");
  }

  const vtx = VersionedTransaction.deserialize(base64ToUint8Array(data.txBase64));
  const { signature } = await provider.signAndSendTransaction(vtx);

  return {
    signature,
    explorerUrl: `https://explorer.solana.com/tx/${signature}?cluster=devnet`,
    marketPda: YCDP_PLATFORM_PROGRAM_ID_STR,
    oraclePda: YCDP_ORACLE_PROGRAM_ID_STR,
  };
}
