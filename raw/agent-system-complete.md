# Agent System — Complete

**Date:** 2026-05-13
**Status:** DONE. 82 tests still pass. NestJS installs and wires correctly.

## What was built

### Agent Prompt Files (10 files in agents/)

| File | Agent | Team | Model |
|------|-------|------|-------|
| `jess-conductor.md` | PM + Tech Lead | Coordination | opus-4-7 |
| `niran-sim-engine.md` | Sim Engine Dev | Dev/Programming | opus-4-7 |
| `maya-frontend.md` | Frontend Dev | Dev/Programming | sonnet-4-6 |
| `dao-analytics-backend.md` | Analytics + Backend | Dev/Programming | sonnet-4-6 |
| `lena-pixel-art.md` | Pixel Art Designer | Dev/Design | sonnet-4-6 |
| `priya-ux.md` | UX Designer | Dev/Design | sonnet-4-6 |
| `aran-qa.md` | QA Engineer | QA & Test | sonnet-4-6 |
| `advisor-tuner.md` | AI Advisor Tuner | AI Intelligence | opus-4-7 |
| `sim-validator.md` | Sim Validator | AI Intelligence | sonnet-4-6 |
| `nestjs-agent.md` | NestJS API Dev | Dev/Programming | sonnet-4-6 |

### AGENTS.md (root)
Master operating guide — Claude Code reads automatically. Contains:
- 7 architecture rules
- Team roster + file ownership table
- Banned patterns
- SimSnapshot protection rules
- Vault knowledge reference
- Phase gates (1–6)
- How to invoke each agent

### Obsidian Vault (docs/vault/)

| Note | Contents |
|------|---------|
| `README.md` | Vault index + usage guide |
| `agents/team-roster.md` | Full team capabilities |
| `domain-knowledge/thai-buffet-market.md` | Pricing, costs, behavior data |
| `domain-knowledge/simulation-formulas.md` | Exact P&L, PRNG, distribution math |
| `decisions/001-sim-first-architecture.md` | ADR: why sim owns reality |
| `decisions/002-frozen-simsnapshot.md` | ADR: why SimSnapshot is frozen |
| `sim-runs/` | Empty — populate with MD exports from Analytics tab |

### NestJS Agent API (packages/agent-api/, port 3002)

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/health` | GET | Service status |
| `/agents` | GET | List all 9 agents with model + description |
| `/agents/run` | POST | Invoke agent `{agent, task, context?}` |
| `/knowledge` | GET | List all vault notes |
| `/knowledge/agent?name=X` | GET | Notes relevant to agent X |

**How it works:**
1. POST /agents/run with { agent: "niran", task: "Add a new FoodLane system variant..." }
2. AgentsService loads agents/niran-sim-engine.md (the prompt)
3. KnowledgeService loads docs/vault/domain-knowledge/ entries
4. Sends to claude-opus-4-7 with prompt caching on system block
5. Returns { response, inputTokens, outputTokens, cacheReadTokens }

## How to run everything

```bash
# Terminal 1 — Game frontend
pnpm --filter @buffet/ui dev        # :5173

# Terminal 2 — Claude advisor proxy (Phase 5)
pnpm --filter @buffet/backend dev   # :3001

# Terminal 3 — Agent coordination API (Phase 6)
pnpm agents                         # :3002

# All tests
pnpm test  # 82 tests, all green
```

## How to use an agent

**Option A — Claude Code CLI (paste prompt)**
1. Open Claude Code in this directory
2. Paste the prompt from `agents/niran-sim-engine.md`
3. Claude will act as Niran with the correct constraints

**Option B — NestJS REST API**
```bash
curl -X POST http://localhost:3002/agents/run \
  -H "Content-Type: application/json" \
  -d '{"agent": "niran", "task": "Add overtime cost calculation to RevenueSystem"}'
```

**Option C — Obsidian vault**
1. Open docs/vault/ in Obsidian
2. Navigate to domain-knowledge/ or decisions/
3. Read prior decisions before making changes

## Gotchas

- NestJS requires `reflect-metadata` import at the top of main.ts
- NestJS requires `experimentalDecorators` and `emitDecoratorMetadata` in its own tsconfig.json (CommonJS, not ESM)
- NestJS is NOT included in the root tsconfig.json (it has its own)
- pnpm requires `allowBuilds: '@nestjs/core': true` in pnpm-workspace.yaml
- The NestJS agent-api uses CommonJS (`"module": "commonjs"`) because NestJS decorators + reflect-metadata require it
- Knowledge vault notes load fresh on every request — intentional, so Obsidian edits take effect immediately
