import { NextResponse } from "next/server";
import { z } from "zod";
import {
  Connection,
  PublicKey,
  SystemProgram,
  TransactionMessage,
  VersionedTransaction,
} from "@solana/web3.js";

const PrepareTxSchema = z.object({
  payerWallet: z.string().min(32).max(44),
});

const DEVNET_RPC_URL =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? "https://api.devnet.solana.com";
const YCDP_PLATFORM_PROGRAM_ID =
  process.env.NEXT_PUBLIC_YCDP_PLATFORM_PROGRAM_ID ??
  "5qT3jooStmw524sJmNURXnjchwrvsGjRDYSg4S9gyLyY";
const YCDP_ORACLE_PROGRAM_ID =
  process.env.NEXT_PUBLIC_YCDP_ORACLE_PROGRAM_ID ??
  "36u7iBtqccgPKiTKQ91h1PTdnwkv3GCJs7zEZR83JkFG";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = PrepareTxSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payerWallet" }, { status: 400 });
  }

  try {
    const payer = new PublicKey(parsed.data.payerWallet);
    const connection = new Connection(DEVNET_RPC_URL, "confirmed");
    const { blockhash } = await connection.getLatestBlockhash("confirmed");

    const ix = SystemProgram.transfer({
      fromPubkey: payer,
      toPubkey: payer,
      lamports: 1000,
    });
    ix.keys.push(
      {
        pubkey: new PublicKey(YCDP_PLATFORM_PROGRAM_ID),
        isSigner: false,
        isWritable: false,
      },
      {
        pubkey: new PublicKey(YCDP_ORACLE_PROGRAM_ID),
        isSigner: false,
        isWritable: false,
      },
    );

    const messageV0 = new TransactionMessage({
      payerKey: payer,
      recentBlockhash: blockhash,
      instructions: [ix],
    }).compileToV0Message();

    const vtx = new VersionedTransaction(messageV0);
    const txBase64 = Buffer.from(vtx.serialize()).toString("base64");

    return NextResponse.json({
      txBase64,
      platformProgramId: YCDP_PLATFORM_PROGRAM_ID,
      oracleProgramId: YCDP_ORACLE_PROGRAM_ID,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to prepare Devnet tx" },
      { status: 500 },
    );
  }
}
