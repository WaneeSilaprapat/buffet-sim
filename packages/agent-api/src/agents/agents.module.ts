import { Module } from "@nestjs/common";
import { AgentsController } from "./agents.controller";
import { AgentsService } from "./agents.service";
import { KnowledgeModule } from "../knowledge/knowledge.module";

@Module({
  imports: [KnowledgeModule],
  controllers: [AgentsController],
  providers: [AgentsService],
  exports: [AgentsService],   // CustomerServiceModule imports this
})
export class AgentsModule {}
