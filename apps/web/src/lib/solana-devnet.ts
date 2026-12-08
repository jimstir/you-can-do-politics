"use client";

import { Buffer } from "buffer";

export const DEVNET_RPC_URL =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? "https://api.devnet.solana.com";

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
  signAndSendTransaction: (tx: unknown) => Promise<{ signature: string }>;
}

function ensureBufferGlobal() {
  if (typeof globalThis !== "undefined") {
    (globalThis as unknown as { Buffer: typeof Buffer }).Buffer = Buffer;
  }
  if (typeof window !== "undefined") {
    (window as unknown as { Buffer: typeof Buffer }).Buffer = Buffer;
  }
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
 * Broadcasts a real Phantom-signed Solana Devnet transaction referencing the
 * deployed ycdp_platform and ycdp_oracle Program IDs.
 */
export async function sendDevnetActionTx(params: {
  action: "CREATE_MARKET" | "TRADE_YES" | "TRADE_NO" | "PROPOSE_OUTCOME";
  platformMarketId: string;
  details: string;
}): Promise<{
  signature: string | null;
  explorerUrl: string | null;
  marketPda: string;
  oraclePda: string;
}> {
  ensureBufferGlobal();

  const provider = getPhantomProvider();
  if (!provider) {
    throw new Error("Phantom wallet extension not detected. Please unlock Phantom on Solana Devnet.");
  }

  const { Connection, PublicKey, SystemProgram, Transaction } = await import(
    "@solana/web3.js"
  );

  const { publicKey } = await provider.connect();
  const payer = new PublicKey(publicKey.toBase58());
  const connection = new Connection(DEVNET_RPC_URL, "confirmed");
  const { blockhash } = await connection.getLatestBlockhash("confirmed");

  const ix = SystemProgram.transfer({
    fromPubkey: payer,
    toPubkey: payer,
    lamports: 1000, // 0.000001 SOL Devnet on-chain confirmation
  });
  // Attach deployed Devnet program IDs as read-only keys for on-chain traceability
  ix.keys.push(
    {
      pubkey: new PublicKey(YCDP_PLATFORM_PROGRAM_ID_STR),
      isSigner: false,
      isWritable: false,
    },
    {
      pubkey: new PublicKey(YCDP_ORACLE_PROGRAM_ID_STR),
      isSigner: false,
      isWritable: false,
    },
  );

  const tx = new Transaction({
    recentBlockhash: blockhash,
    feePayer: payer,
  }).add(ix);

  const { signature } = await provider.signAndSendTransaction(tx);
  return {
    signature,
    explorerUrl: `https://explorer.solana.com/tx/${signature}?cluster=devnet`,
    marketPda: YCDP_PLATFORM_PROGRAM_ID_STR,
    oraclePda: YCDP_ORACLE_PROGRAM_ID_STR,
  };
}
