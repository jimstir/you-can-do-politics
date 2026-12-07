import { NextResponse } from "next/server";
import { listLiveMarkets } from "@/lib/local-store";

/**
 * GET /api/resolver/open-markets — Lists open markets with locked Resolver Requirements
 * and current Resolver Pool bounties for independent journalists & agents (REQ-RES-01).
 */
export async function GET() {
  return NextResponse.json({
    oracle_program_id: "Ycdp9rac1e111111111111111111111111111111111",
    platform_program_id: "YcdpP1atf9rm1111111111111111111111111111111",
    markets: listLiveMarkets(),
  });
}
