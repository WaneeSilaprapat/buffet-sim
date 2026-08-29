import { Injectable, BadRequestException } from "@nestjs/common";
import { readFile } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";
import Anthropic from "@anthropic-ai/sdk";
import { KnowledgeService } from "../knowledge/knowledge.service";

const AGENTS_DIR = join(__dirname, "../../../../agents");

// Agent definitions — name → prompt file + model tier
const AGENT_REGISTRY: Record<string, { file: string; model: string; description: string }> = {
  jess:            { file: "jess-conductor.md",        model: "claude-opus-4-7",          description: "PM + Tech Lead (types, contracts, phase gates)" },
  niran:           { file: "niran-sim-engine.md",      model: "claude-opus-4-7",          description: "Sim Engine (ECS systems, distributions, worker)" },
  maya:            { file: "maya-frontend.md",         model: "claude-sonnet-4-6",        description: "Frontend (Phaser, React, EventBus)" },
  dao:             { file: "dao-analytics-backend.md", model: "claude-sonnet-4-6",        description: "Analytics + Backend (P&L, charts, Hono)" },
  lena:            { file: "lena-pixel-art.md",        model: "claude-sonnet-4-6",        description: "Pixel Art (sprites, tiles, Metro City style)" },
  priya:           { file: "priya-ux.md",              model: "claude-sonnet-4-6",        description: "UX Designer (panel layout, business labels)" },
  aran:            { file: "aran-qa.md",               model: "claude-sonnet-4-6",        description: "QA Engineer (tests, statistical validation)" },
  "advisor-tuner":    { file: "advisor-tuner.md",      model: "claude-opus-4-7",   description: "AI Intelligence (improve advisor system prompt)" },
  "sim-validator":    { file: "sim-validator.md",      model: "claude-sonnet-4-6", description: "Sim Validator (batch runs, statistical checks)" },
  "customer-service": { file: "customer-service.md",   model: "claude-opus-4-7",   description: "Customer Service (collects requirements → routes to dev agents)" },
};

export interface AgentRunRequest {
  agent: string;         // agent name from AGENT_REGISTRY
  task: string;          // what to do
  context?: string;      // optional extra context (e.g., current SimSnapshot JSON)
}

export interface AgentRunResult {
  agent: string;
  model: string;
  task: string;
  response: string;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
}

@Injectable()
export class AgentsService {
  private readonly client = new Anthropic();

  constructor(private readonly knowledge: KnowledgeService) {}

  listAgents() {
    return Object.entries(AGENT_REGISTRY).map(([name, info]) => ({
      name,
      model: info.model,
      description: info.description,
      promptFile: `agents/${info.file}`,
    }));
  }

  async runAgent(req: AgentRunRequest): Promise<AgentRunResult> {
    const agentDef = AGENT_REGISTRY[req.agent];
    if (!agentDef) {
      throw new BadRequestException(
        `Unknown agent: ${req.agent}. Available: ${Object.keys(AGENT_REGISTRY).join(", ")}`
      );
    }

    // Load the agent's prompt file
    const promptPath = join(AGENTS_DIR, agentDef.file);
    if (!existsSync(promptPath)) {
      throw new BadRequestException(`Prompt file not found: agents/${agentDef.file}`);
    }
    const agentPrompt = await readFile(promptPath, "utf-8");

    // Load relevant knowledge from Obsidian vault
    const knowledgeEntries = await this.knowledge.getAgentKnowledge(req.agent);
    const knowledgeBlock = this.knowledge.formatForPrompt(knowledgeEntries);

    // Build the system prompt: agent role + vault knowledge (cached)
    const staticSystem = `${agentPrompt}\n\n${knowledgeBlock}`;

    // Build the user message
    const userMessage = req.context
      ? `${req.task}\n\n## Additional Context\n\`\`\`\n${req.context}\n\`\`\``
      : req.task;

    const response = await this.client.messages.create({
      model: agentDef.model,
      max_tokens: 2000,
      system: [
        // Cache the static agent prompt + vault knowledge
        { type: "text", text: staticSystem, cache_control: { type: "ephemeral" } },
      ] as Anthropic.TextBlockParam[],
      messages: [{ role: "user", content: userMessage }],
    });

    const textBlock = response.content.find((b) => b.type === "text");
    const responseText = textBlock?.type === "text" ? textBlock.text : "";

    return {
      agent: req.agent,
      model: agentDef.model,
      task: req.task,
      response: responseText,
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
      cacheReadTokens: (response.usage as Record<string, number>)["cache_read_input_tokens"] ?? 0,
    };
  }
}
