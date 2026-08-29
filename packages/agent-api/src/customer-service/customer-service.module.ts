import { Module } from "@nestjs/common";
import { CustomerServiceController } from "./customer-service.controller";
import { CustomerServiceService } from "./customer-service.service";
import { KnowledgeModule } from "../knowledge/knowledge.module";
import { AgentsModule } from "../agents/agents.module";

@Module({
  imports: [KnowledgeModule, AgentsModule],
  controllers: [CustomerServiceController],
  providers: [CustomerServiceService],
})
export class CustomerServiceModule {}
