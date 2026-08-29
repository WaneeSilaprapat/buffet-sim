import { Controller, Get } from "@nestjs/common";

@Controller("health")
export class HealthController {
  @Get()
  check() {
    return {
      status: "ok",
      service: "buffet-sim agent-api",
      port: 3002,
      agents: ["jess", "niran", "maya", "dao", "lena", "priya", "aran", "advisor-tuner", "sim-validator"],
    };
  }
}
