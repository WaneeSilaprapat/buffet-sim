import { Controller, Post, Get, Body } from "@nestjs/common";
import {
  CustomerServiceService,
  CustomerServiceRequest,
} from "./customer-service.service";

@Controller("customer-service")
export class CustomerServiceController {
  constructor(private readonly cs: CustomerServiceService) {}

  /**
   * POST /customer-service/chat
   *
   * Send a message to the Customer Service agent.
   * The agent will analyze it, optionally ask clarifying questions,
   * then route it to the right specialist agent(s).
   *
   * Body:
   *   message  (required) — your feature request, bug report, or question
   *   history  (optional) — prior conversation turns for multi-turn chat
   *   execute  (optional) — if true, auto-run the routed agents and return their responses
   *
   * Example:
   *   { "message": "I want to add a dessert station food lane" }
   *   { "message": "...", "execute": true }
   */
  @Post("chat")
  async chat(@Body() body: CustomerServiceRequest) {
    return this.cs.handle(body);
  }

  /**
   * GET /customer-service
   * Quick info about this endpoint.
   */
  @Get()
  info() {
    return {
      service: "Customer Service Agent",
      description: "Collects requirements and routes them to the right dev agent",
      endpoints: {
        "POST /customer-service/chat": {
          body: {
            message: "string (required) — your request or feedback",
            history: "ConversationMessage[] (optional) — prior turns",
            execute: "boolean (optional) — auto-run routed agents",
          },
          response: {
            type: '"routing" | "clarification"',
            summary: "what the CS agent understood",
            routing: "[{ agent, task, reason }]",
            agentResponses: "included when execute=true",
          },
        },
      },
      agentsAvailable: [
        "jess", "niran", "maya", "dao", "lena",
        "priya", "aran", "advisor-tuner", "sim-validator",
      ],
    };
  }
}
