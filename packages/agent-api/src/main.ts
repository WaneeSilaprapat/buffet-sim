import "reflect-metadata";
// Load .env from project root — tries cwd-relative and __dirname-relative paths
import { readFileSync } from "fs";
import { resolve } from "path";
for (const p of [resolve(process.cwd(), ".env"), resolve(__dirname, "../../../../.env"), resolve(__dirname, "../../../.env")]) {
  try {
    for (const line of readFileSync(p, "utf-8").split("\n")) {
      const idx = line.indexOf("=");
      if (idx < 1 || line.trimStart().startsWith("#")) continue;
      const k = line.slice(0, idx).trim(), v = line.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
      if (k && !process.env[k]) process.env[k] = v;
    }
    break;
  } catch { /* .env not found at this path */ }
}
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ["log", "warn", "error"] });

  app.enableCors({
    origin: ["http://localhost:5173", "http://localhost:5174"],
    methods: ["GET", "POST"],
  });

  const PORT = 3002;
  await app.listen(PORT);
  console.log(`[agent-api] NestJS running on http://localhost:${PORT}`);
  console.log(`[agent-api] POST /agents/run  — invoke a named agent`);
  console.log(`[agent-api] GET  /agents      — list all agents`);
  console.log(`[agent-api] GET  /knowledge   — query vault knowledge`);
  console.log(`[agent-api] GET  /health      — health check`);
  console.log(`[agent-api] POST /customer-service/chat — CS agent → routes to dev agents`);
}

bootstrap();
