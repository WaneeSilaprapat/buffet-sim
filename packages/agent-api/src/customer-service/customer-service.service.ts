import { Injectable, BadRequestException } from "@nestjs/common";
import { readFile } from "fs/promises";
import { join } from "path";
import Anthropic from "@anthropic-ai/sdk";
import { KnowledgeService } from "../knowledge/knowledge.service";
import { AgentsService, AgentRunResult } from "../agents/agents.service";

const AGENTS_DIR = join(__dirname, "../../../../agents");

// ─── Public types ─────────────────────────────────────────────────────────────

export interface ConversationMessage {
  role: "user" | "assistant";
  content: string;
}

export interface CustomerServiceRequest {
  message: string;
  history?: ConversationMessage[];   // prior turns for multi-turn conversations
  execute?: boolean;                 // if true, auto-run the routed agents
}

export interface RoutingDecision {
  agent: string;
  task: string;
  reason: string;
}

export interface CSResponse {
  type: "routing" | "clarification";
  summary: string;
  intent: "feature_request" | "bug_report" | "question" | "feedback" | "clarification_needed";
  priority: "high" | "medium" | "low";
  clarificationNeeded: boolean;
  clarificationQuestions: string[];
  routing: RoutingDecision[];
  // Populated when execute=true and type=routing
  agentResponses?: AgentRunResult[];
}

// ─── Service ──────────────────────────────────────────────────────────────────

@Injectable()
export class CustomerServiceService {
  private readonly client = new Anthropic();

  constructor(
    private readonly knowledge: KnowledgeService,
    private readonly agents: AgentsService,
  ) {}

  async handle(req: CustomerServiceRequest): Promise<CSResponse> {
    if (!req.message?.trim()) {
      throw new BadRequestException('Field "message" is required and must not be empty');
    }

    // Load CS agent prompt + vault knowledge (cached on first request)
    const csPromptPath = join(AGENTS_DIR, "customer-service.md");
    const csPrompt = await readFile(csPromptPath, "utf-8");

    // CS agent reads team roster + domain knowledge
    const knowledgeEntries = await this.knowledge.getAgentKnowledge("jess"); // team-aware
    const vaultBlock = this.knowledge.formatForPrompt(knowledgeEntries);

    const staticSystem = `${csPrompt}\n\n${vaultBlock}\n\n## Important\nYou MUST output ONLY valid JSON. No markdown fences. No preamble. Raw JSON only.`;

    // Build conversation history
    const history: Anthropic.MessageParam[] = (req.history ?? []).map((m) => ({
      role: m.role,
      content: m.content,
    }));
    history.push({ role: "user", content: req.message });

    const response = await this.client.messages.create({
      model: "claude-opus-4-7",
      max_tokens: 1500,
      system: [
        { type: "text", text: staticSystem, cache_control: { type: "ephemeral" } },
      ] as Anthropic.TextBlockParam[],
      messages: history,
    });

    // Parse structured JSON from the CS agent
    const rawText = response.content.find((b) => b.type === "text");
    const text = rawText?.type === "text" ? rawText.text.trim() : "";
    const parsed = this.parseCSResponse(text);

    // Auto-execute routed agents if requested and routing is ready
    if (req.execute && parsed.type === "routing" && parsed.routing.length > 0) {
      const validAgentNames = this.agents.listAgents().map((a) => a.name);
      const agentResponses = await Promise.all(
        parsed.routing
          .filter((r) => validAgentNames.includes(r.agent))
          .map((r) =>
            this.agents.runAgent({ agent: r.agent, task: r.task }).catch((err) => ({
              agent: r.agent,
              model: "unknown",
              task: r.task,
              response: `Error: ${String(err)}`,
              inputTokens: 0,
              outputTokens: 0,
              cacheReadTokens: 0,
            } as AgentRunResult))
          )
      );
      return { ...parsed, agentResponses };
    }

    return parsed;
  }

  private parseCSResponse(text: string): CSResponse {
    // Strip markdown fences if model adds them despite instructions
    const cleaned = text.replace(/^```(?:json)?\n?/m, "").replace(/\n?```$/m, "").trim();

    try {
      const obj = JSON.parse(cleaned) as Partial<CSResponse>;
      return {
        type:                   obj.type ?? "routing",
        summary:                obj.summary ?? text,
        intent:                 obj.intent ?? "feedback",
        priority:               obj.priority ?? "medium",
        clarificationNeeded:    obj.clarificationNeeded ?? false,
        clarificationQuestions: obj.clarificationQuestions ?? [],
        routing:                obj.routing ?? [],
      };
    } catch {
      // Graceful fallback: treat the raw text as a clarification response
      return {
        type: "clarification",
        summary: "Could not parse agent response — see raw text below.",
        intent: "clarification_needed",
        priority: "medium",
        clarificationNeeded: true,
        clarificationQuestions: [text],
        routing: [],
      };
    }
  }
}
