import { Module } from "@nestjs/common";
import { AgentsModule } from "./agents/agents.module";
import { KnowledgeModule } from "./knowledge/knowledge.module";
import { CustomerServiceModule } from "./customer-service/customer-service.module";
import { HealthController } from "./health.controller";

@Module({
  imports: [AgentsModule, KnowledgeModule, CustomerServiceModule],
  controllers: [HealthController],
})
export class AppModule {}
