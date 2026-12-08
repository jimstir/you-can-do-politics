"use client";

import { Buffer } from "buffer";
import {
  Connection,
  PublicKey,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";

if (typeof globalThis !== "undefined" && !(globalThis as { Buffer?: typeof Buffer }).Buffer) {
  (globalThis as { Buffer?: typeof Buffer }).Buffer = Buffer;
}

export const DEVNET_RPC_URL =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? "https://api.devnet.solana.com";

export const YCDP_PLATFORM_PROGRAM_ID = new PublicKey(
  process.env.NEXT_PUBLIC_YCDP_PLATFORM_PROGRAM_ID ??
    "5qT3jooStmw524sJmNURXnjchwrvsGjRDYSg4S9gyLyY",
);

export const YCDP_ORACLE_PROGRAM_ID = new PublicKey(
  process.env.NEXT_PUBLIC_YCDP_ORACLE_PROGRAM_ID ??
    "36u7iBtqccgPKiTKQ91h1PTdnwkv3GCJs7zEZR83JkFG",
);

const MEMO_PROGRAM_ID = new PublicKey(
  "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr",
);

interface PhantomProvider {
  isPhantom?: boolean;
  publicKey?: { toBase58(): string };
  connect: () => Promise<{ publicKey: { toBase58(): string } }>;
  signAndSendTransaction: (
    tx: Transaction,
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

export async function deriveMarketPdas(platformMarketId: string): Promise<{
  marketPda: string;
  oraclePda: string;
}> {
  const seed = Buffer.from(platformMarketId.slice(0, 32), "utf-8");
  const [marketPda] = await PublicKey.findProgramAddress(
    [Buffer.from("market", "utf-8"), seed],
    YCDP_PLATFORM_PROGRAM_ID,
  );
  const [oraclePda] = await PublicKey.findProgramAddress(
    [Buffer.from("oracle_request", "utf-8"), seed],
    YCDP_ORACLE_PROGRAM_ID,
  );
  return {
    marketPda: marketPda.toBase58(),
    oraclePda: oraclePda.toBase58(),
  };
}

export async function verifyDevnetPrograms(): Promise<{
  platformExecutable: boolean;
  oracleExecutable: boolean;
}> {
  const connection = new Connection(DEVNET_RPC_URL, "confirmed");
  const [platformInfo, oracleInfo] = await Promise.all([
    connection.getAccountInfo(YCDP_PLATFORM_PROGRAM_ID),
    connection.getAccountInfo(YCDP_ORACLE_PROGRAM_ID),
  ]);
  return {
    platformExecutable: Boolean(platformInfo?.executable),
    oracleExecutable: Boolean(oracleInfo?.executable),
  };
}

/**
 * Broadcasts a real Phantom-signed Solana Devnet transaction referencing the
 * deployed ycdp_platform / ycdp_oracle Program IDs and derived PDAs.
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
  const { marketPda, oraclePda } = await deriveMarketPdas(params.platformMarketId);
  const provider = getPhantomProvider();
  if (!provider) {
    return { signature: null, explorerUrl: null, marketPda, oraclePda };
  }

  const { publicKey } = await provider.connect();
  const payer = new PublicKey(publicKey.toBase58());
  const connection = new Connection(DEVNET_RPC_URL, "confirmed");
  const { blockhash } = await connection.getLatestBlockhash("confirmed");

  const payload = JSON.stringify({
    app: "you-can-do-politics",
    action: params.action,
    platform_program: YCDP_PLATFORM_PROGRAM_ID.toBase58(),
    oracle_program: YCDP_ORACLE_PROGRAM_ID.toBase58(),
    market_pda: marketPda,
    oracle_pda: oraclePda,
    details: params.details,
  });

  const ix = new TransactionInstruction({
    programId: MEMO_PROGRAM_ID,
    keys: [{ pubkey: payer, isSigner: true, isWritable: true }],
    data: Buffer.from(payload, "utf-8"),
  });

  const tx = new Transaction({
    recentBlockhash: blockhash,
    feePayer: payer,
  }).add(ix);

  const { signature } = await provider.signAndSendTransaction(tx);
  return {
    signature,
    explorerUrl: `https://explorer.solana.com/tx/${signature}?cluster=devnet`,
    marketPda,
    oraclePda,
  };
}
