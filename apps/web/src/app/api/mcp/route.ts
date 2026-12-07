import { NextResponse } from "next/server";
import {
  EnrichContextInput,
  GetUpToSpeedInput,
  MCP_TOOL_DEFINITIONS,
  ValidateDraftMarketInput,
  handleEnrichPoliticalContext,
  handleGetPortalHome,
  handleGetUpToSpeed,
  handleValidateAndDraftMarket,
} from "@/lib/mcp/tools";

function mcpTextResult(data: unknown) {
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(data, null, 2),
      },
    ],
  };
}

export async function GET() {
  return NextResponse.json({
    name: "you-can-do-politics",
    protocol: "mcp",
    status: "ready",
  });
}

/**
 * POST /api/mcp — Streamable HTTP JSON-RPC MCP endpoint for ChatGPT (REQ-MCP-01..05).
 */
export async function POST(request: Request) {
  const payload = await request.json().catch(() => null);
  if (!payload || typeof payload.method !== "string") {
    return NextResponse.json(
      { jsonrpc: "2.0", error: { code: -32600, message: "Invalid MCP request" }, id: null },
      { status: 400 },
    );
  }

  const id = payload.id ?? null;

  // MCP lifecycle handshake
  if (payload.method === "initialize") {
    return NextResponse.json({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: payload.params?.protocolVersion ?? "2024-11-05",
        capabilities: {
          tools: { listChanged: false },
        },
        serverInfo: {
          name: "you-can-do-politics",
          version: "0.1.0",
        },
      },
    });
  }

  if (payload.method === "notifications/initialized") {
    return new NextResponse(null, { status: 202 });
  }

  if (payload.method === "ping") {
    return NextResponse.json({ jsonrpc: "2.0", id, result: {} });
  }

  if (payload.method === "tools/list") {
    return NextResponse.json({
      jsonrpc: "2.0",
      id,
      result: { tools: MCP_TOOL_DEFINITIONS },
    });
  }

  if (payload.method === "tools/call") {
    const name: string = payload.params?.name;
    const args = payload.params?.arguments ?? {};

    switch (name) {
      case "get_portal_home":
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: mcpTextResult(handleGetPortalHome(String(args.user_id ?? "anonymous"), true)),
        });
      case "get_up_to_speed": {
        const parsed = GetUpToSpeedInput.safeParse({
          user_id: String(args.user_id ?? "anonymous"),
          ...args,
        });
        if (!parsed.success) {
          return NextResponse.json(
            { jsonrpc: "2.0", id, error: { code: -32602, message: "Invalid get_up_to_speed args" } },
            { status: 400 },
          );
        }
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: mcpTextResult(handleGetUpToSpeed(parsed.data, true)),
        });
      }
      case "enrich_political_context": {
        const parsed = EnrichContextInput.safeParse(args);
        if (!parsed.success) {
          return NextResponse.json(
            { jsonrpc: "2.0", id, error: { code: -32602, message: "Invalid enrich_political_context args" } },
            { status: 400 },
          );
        }
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: mcpTextResult(handleEnrichPoliticalContext(parsed.data)),
        });
      }
      case "validate_and_draft_market": {
        const parsed = ValidateDraftMarketInput.safeParse({
          user_id: String(args.user_id ?? "anonymous"),
          ...args,
        });
        if (!parsed.success) {
          return NextResponse.json(
            { jsonrpc: "2.0", id, error: { code: -32602, message: "Invalid validate_and_draft_market args" } },
            { status: 400 },
          );
        }
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: mcpTextResult(handleValidateAndDraftMarket(parsed.data)),
        });
      }
      default:
        return NextResponse.json(
          { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${name}` } },
          { status: 404 },
        );
    }
  }

  return NextResponse.json(
    { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown method: ${payload.method}` } },
    { status: 404 },
  );
}
