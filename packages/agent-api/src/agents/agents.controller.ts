import { Controller, Get, Post, Body, BadRequestException } from "@nestjs/common";
import { AgentsService, AgentRunRequest } from "./agents.service";

@Controller("agents")
export class AgentsController {
  constructor(private readonly agents: AgentsService) {}

  // GET /agents — list all available agents
  @Get()
  list() {
    return this.agents.listAgents();
  }

  // POST /agents/run — invoke a specific agent with a task
  // Body: { agent: string, task: string, context?: string }
  @Post("run")
  async run(@Body() body: AgentRunRequest) {
    if (!body?.agent || !body?.task) {
      throw new BadRequestException('Body must include "agent" and "task" fields');
    }
    return this.agents.runAgent(body);
  }
}
