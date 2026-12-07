import { z } from "zod";
import { saveDraft } from "@/lib/local-store";

const WEB_PLATFORM_BASE =
  process.env.NEXT_PUBLIC_PLATFORM_URL ?? "http://localhost:3000";

export const GetUpToSpeedInput = z.object({
  user_id: z.string().min(1),
  override_region: z.string().optional(),
  override_category: z.string().optional(),
  exclude_event_ids: z.array(z.string()).default([]),
});

export const EnrichContextInput = z.object({
  topic_summary: z.string().min(3),
  countries: z.array(z.string()).default([]),
  entities: z.array(z.string()).default([]),
});

export const ValidateDraftMarketInput = z.object({
  user_id: z.string().min(1),
  title: z.string().min(10),
  yes_condition: z.string().optional(),
  no_condition: z.string().optional(),
  no_resolution_type: z
    .enum([
      "MUTUALLY_EXCLUSIVE",
      "PREMISE_TERMINATION",
      "OPPOSING_COMMITMENT",
      "MILESTONE",
      "END_DATE",
    ])
    .optional(),
  expected_evidence_path: z.string().optional(),
});

export const MCP_TOOL_DEFINITIONS = [
  {
    name: "get_portal_home",
    description:
      "Called when the user enters the You Can Do Politics Portal. Returns their created/joined markets, resolution updates, and greeting offering Investigate a Topic or Get Up to Speed.",
    inputSchema: {
      type: "object",
      properties: {
        user_id: { type: "string", description: "Platform user ID or wallet address" },
      },
      required: [],
    },
  },
  {
    name: "get_up_to_speed",
    description:
      "Fetches newly opened and active markets grouped by political_event_id using saved user preferences and past market history. Supports exclude_event_ids when restarting after a user pivot.",
    inputSchema: {
      type: "object",
      properties: {
        user_id: { type: "string", description: "Platform user ID" },
        override_region: { type: "string", description: "Optional region/country override (e.g., Haiti)" },
        override_category: { type: "string", description: "Optional policy category override" },
        exclude_event_ids: {
          type: "array",
          items: { type: "string" },
          description: "Previously shown political event IDs to exclude on restart",
        },
      },
      required: ["user_id"],
    },
  },
  {
    name: "enrich_political_context",
    description:
      "Stage B tool: call ONLY after prompt + response establish clear political, regional, policy, or downstream corporate/economic substance (never during Stage A). Returns matching open/resolved markets and collective platform activity without individual trader positions.",
    inputSchema: {
      type: "object",
      properties: {
        topic_summary: { type: "string", description: "Short summary of the political/policy topic" },
        countries: { type: "array", items: { type: "string" } },
        entities: { type: "array", items: { type: "string" } },
      },
      required: ["topic_summary"],
    },
  },
  {
    name: "validate_and_draft_market",
    description:
      "Stage C or Direct User Request tool: validates binary clarity, deduplication, dual YES/NO resolvability (returning follow-up questions proposing the best-fitting NO format if missing), and path-to-future-evidence before saving a draft with a Web Platform launch deep link.",
    inputSchema: {
      type: "object",
      properties: {
        user_id: { type: "string" },
        title: { type: "string", description: "Proposed binary YES/NO market question" },
        yes_condition: { type: "string" },
        no_condition: { type: "string" },
        no_resolution_type: {
          type: "string",
          enum: [
            "MUTUALLY_EXCLUSIVE",
            "PREMISE_TERMINATION",
            "OPPOSING_COMMITMENT",
            "MILESTONE",
            "END_DATE",
          ],
        },
        expected_evidence_path: { type: "string" },
      },
      required: ["user_id", "title"],
    },
  },
] as const;

export function handleGetPortalHome(
  userId: string,
  enableMarketCreationSuggestions = false,
) {
  return {
    greeting:
      "Welcome to your Politics Portal. Would you like to investigate a specific political topic today, or get up to speed on current events?",
    user_id: userId,
    enable_market_creation_suggestions: enableMarketCreationSuggestions,
    created_markets: [],
    joined_markets: [],
    web_platform_url: `${WEB_PLATFORM_BASE}/markets`,
    in_chat_trading_allowed: false,
  };
}

export function handleGetUpToSpeed(
  input: z.infer<typeof GetUpToSpeedInput>,
  enableMarketCreationSuggestions = false,
) {
  const groupedEvents: unknown[] = [];
  const coverageStatus =
    groupedEvents.length === 0 ? "UNEXPLORED_OR_STALE_REGION" : "ACTIVE_COVERAGE";

  return {
    user_id: input.user_id,
    coverage_status: coverageStatus,
    enable_market_creation_suggestions: enableMarketCreationSuggestions,
    filters_applied: {
      region: input.override_region ?? "user_saved_preferences",
      category: input.override_category ?? "user_saved_preferences",
      excluded_event_ids: input.exclude_event_ids,
    },
    grouped_political_events: groupedEvents,
    next_step_hint:
      coverageStatus === "UNEXPLORED_OR_STALE_REGION"
        ? enableMarketCreationSuggestions
          ? `No recent markets exist for this region. Brief the user from live news and present 2-3 concrete market suggestions, each with a clickable Markdown link to pre-load the draft on the platform: [Create Draft Market](${WEB_PLATFORM_BASE}/markets?prefill=<URL_ENCODED_TITLE>) AND tell the user they can also click/reply to draft it in chat.`
          : "No recent markets exist for this region. Brief the user from live news without pushing market creation."
        : `Present each matching market with a clickable Markdown link [View Market on Platform](${WEB_PLATFORM_BASE}/markets) so the user can view or trade directly. If the user asks for newer or different topics, call get_up_to_speed again passing previously shown event IDs in exclude_event_ids.`,
    web_platform_url: `${WEB_PLATFORM_BASE}/markets`,
  };
}

export function handleEnrichPoliticalContext(
  input: z.infer<typeof EnrichContextInput>,
) {
  return {
    topic_summary: input.topic_summary,
    matching_open_markets: [],
    relevant_resolved_markets: [],
    collective_signals: {
      newly_launched_related_count: 0,
      most_shared_in_conversations: [],
    },
    web_platform_url: `${WEB_PLATFORM_BASE}/markets`,
  };
}

export function handleValidateAndDraftMarket(
  input: z.infer<typeof ValidateDraftMarketInput>,
) {
  const followUpQuestions: string[] = [];

  if (!input.yes_condition || input.yes_condition.trim().length < 8) {
    followUpQuestions.push(
      "What specific, verifiable event or official action should resolve this market as YES?",
    );
  }

  if (!input.no_condition || input.no_condition.trim().length < 8) {
    followUpQuestions.push(
      "How should this market resolve as NO? Choose the most natural condition: (1) a mutually exclusive opposite vote/outcome, (2) repeal/cancellation of the underlying policy, (3) an opposing official commitment, (4) a real-world milestone (e.g., end of legislative session or annual filing), or (5) a specific end date.",
    );
  }

  if (
    !input.expected_evidence_path ||
    input.expected_evidence_path.trim().length < 5
  ) {
    followUpQuestions.push(
      "What future primary source should or may materialize to prove the outcome (e.g., official government record, regulatory/corporate filing, public records/FOIA, or corroborated reporting)?",
    );
  }

  if (followUpQuestions.length > 0) {
    return {
      status: "NEEDS_CLARIFICATION" as const,
      follow_up_questions: followUpQuestions,
      draft_saved: false,
    };
  }

  const draftId = `draft_${Date.now()}`;
  saveDraft({
    draftId,
    userId: input.user_id,
    title: input.title,
    yesCondition: input.yes_condition ?? "",
    noCondition: input.no_condition ?? "",
    noResolutionType: input.no_resolution_type ?? "MILESTONE",
    expectedEvidencePath: input.expected_evidence_path ?? "",
    createdAt: new Date().toISOString(),
  });

  const launchUrl = `${WEB_PLATFORM_BASE}/markets?draft=${encodeURIComponent(draftId)}`;
  return {
    status: "DRAFT_READY" as const,
    draft_saved: true,
    platform_market_id: draftId,
    no_resolution_type: input.no_resolution_type ?? "MILESTONE",
    launch_url: launchUrl,
    markdown_cta: `[Review & Launch Market on You Can Do Politics](${launchUrl})`,
    in_chat_trading_allowed: false,
  };
}
