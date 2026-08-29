import { Controller, Get, Query } from "@nestjs/common";
import { KnowledgeService } from "./knowledge.service";

@Controller("knowledge")
export class KnowledgeController {
  constructor(private readonly knowledge: KnowledgeService) {}

  // GET /knowledge — list all vault notes
  @Get()
  async list() {
    return this.knowledge.listAll();
  }

  // GET /knowledge/agent?name=niran — get knowledge for a specific agent
  @Get("agent")
  async forAgent(@Query("name") agentName: string) {
    const entries = await this.knowledge.getAgentKnowledge(agentName ?? "jess");
    return {
      agent: agentName,
      entries: entries.map((e) => ({ path: e.path, preview: e.content.slice(0, 200) + "…" })),
      totalChars: entries.reduce((sum, e) => sum + e.content.length, 0),
    };
  }
}
