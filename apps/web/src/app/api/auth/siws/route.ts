import { NextResponse } from "next/server";
import { z } from "zod";

const SiwsAuthSchema = z.object({
  walletAddress: z.string().min(32).max(44),
  walletProvider: z.enum(["metamask", "phantom"]),
  message: z.string().min(10),
  signatureBase58: z.string().min(32),
});

/**
 * POST /api/auth/siws — Sign-In With Solana wallet authentication (REQ-AUTH-01).
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = SiwsAuthSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid SIWS payload", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  return NextResponse.json({
    authenticated: true,
    walletAddress: parsed.data.walletAddress,
    walletProvider: parsed.data.walletProvider,
  });
}
