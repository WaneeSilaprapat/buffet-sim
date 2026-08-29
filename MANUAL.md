# Buffet Sim — Complete Working Manual

> How to work efficiently with Claude Code and the agent system on this project.
> Read this first every time you start a new session.

---

## Table of Contents

1. [Starting Everything](#1-starting-everything)
2. [Working with Claude Code (this chat)](#2-working-with-claude-code)
3. [Using the Agent API (NestJS)](#3-using-the-agent-api)
4. [Customer Service Agent — Feature Requests & Bugs](#4-customer-service-agent)
5. [The Obsidian Vault](#5-the-obsidian-vault)
6. [Common Workflows (step by step)](#6-common-workflows)
7. [Quick Reference Card](#7-quick-reference-card)

---

## 1. Starting Everything

### First-time setup (run once)
```bash
cd /Users/waneesilaprapat/Desktop/sungsungAI101/Buffetgame

# Install all dependencies
pnpm install

# Create your API key file (replace with your real key)
echo 'ANTHROPIC_API_KEY=sk-ant-YOUR_KEY_HERE' > .env
```

### Starting all 3 services (every session — use 3 terminals)

**Terminal 1 — Game UI**
```bash
pnpm --filter @buffet/ui dev
# Opens: http://localhost:5173
```

**Terminal 2 — Claude Advisor Backend**
```bash
pnpm --filter @buffet/backend dev
# Runs on: http://localhost:3001
# Health: curl http://localhost:3001/health
```

**Terminal 3 — Agent Coordination API**
```bash
pnpm agents
# Runs on: http://localhost:3002
# Health: curl http://localhost:3002/health
```

### Verify everything works
```bash
curl http://localhost:3001/health   # → {"status":"ok","model":"claude-haiku-4-5..."}
curl http://localhost:3002/health   # → {"status":"ok","agents":[...10 agents...]}
```

---

## 2. Working with Claude Code

This is the most efficient way to build features — talking directly to me in this chat.

### Rule 1: Tell me which agent role you want

Each agent has specific constraints. Say:

```
"Act as Niran. [your request]"
"Act as Jess. [your request]"
"Act as Maya. [your request]"
```

Or paste the full prompt from `agents/<name>.md` for maximum context.

| I want to... | Say this |
|-------------|---------|
| Change simulation logic | "Act as Niran. Add X to the ECS system" |
| Change the UI or Phaser | "Act as Maya. Update the food lane colors" |
| Change charts or backend | "Act as Dao. Add X chart to the dashboard" |
| Change shared types | "Act as Jess. Is it safe to add field X to SimSnapshot?" |
| Fix a test | "Act as Aran. Fix the failing test in distributions.test.ts" |
| Improve AI advisor | "Act as Advisor Tuner. The advice about margin is too vague" |
| New tiles or sprites | "Act as Lena. Change the table tile to look more like X" |
| Redesign a panel section | "Act as Priya. The Finance sliders need better labels" |

### Rule 2: Continue previous phases

To continue the build:
```
"continue phase 6"
"continue phase 4 analytics"
```

### Rule 3: Give context by referencing files

```
"In packages/sim-engine/systems/eating.ts, the food visit probability..."
"The BuffetScene.ts line 150 has a bug where..."
```

### Rule 4: Keep requests specific

| Less efficient | More efficient |
|---------------|---------------|
| "Make the sim better" | "Increase satisfaction gain per food visit from 2 to 3 in SimConfig" |
| "Fix the UI" | "The ticket price slider in FinanceSection.tsx doesn't update the worker" |
| "Add a new feature" | "Add a VIP lounge area (max 5 tables, +10 satisfaction, separate from main seating)" |

### Rule 5: Ask me to save knowledge to raw/

After any important session:
```
"Save what we did today to raw/"
"Update the raw/ notes with phase 6 progress"
```

This helps me remember context in future sessions.

### Rule 6: Ask me to read knowledge before complex tasks

```
"Read raw/phase5-complete.md and AGENTS.md, then help me with..."
"Check docs/vault/decisions/ before changing SimSnapshot"
```

---

## 3. Using the Agent API

The NestJS service on port 3002 lets you invoke agents programmatically.

### List all agents
```bash
curl http://localhost:3002/agents
```

### Invoke a specific agent
```bash
curl -X POST http://localhost:3002/agents/run \
  -H "Content-Type: application/json" \
  -d '{
    "agent": "niran",
    "task": "Describe the current FoodLane stock depletion logic and suggest an improvement"
  }'
```

### Invoke with extra context
```bash
curl -X POST http://localhost:3002/agents/run \
  -H "Content-Type: application/json" \
  -d '{
    "agent": "aran",
    "task": "Write a test for the new overtime cost calculation",
    "context": "Overtime kicks in when customersServed > overtimeThreshold. Current test is in integration.test.ts line 45"
  }'
```

### Which agent for which task

| Task | Agent | Model used |
|------|-------|-----------|
| SimSnapshot type changes | jess | opus-4-7 |
| Sim engine / ECS systems | niran | opus-4-7 |
| Phaser / React / EventBus | maya | sonnet-4-6 |
| Charts / P&L / Hono API | dao | sonnet-4-6 |
| Sprites / tiles / Metro City | lena | sonnet-4-6 |
| Panel layout / sliders | priya | sonnet-4-6 |
| Tests / validation | aran | sonnet-4-6 |
| Improve advisor advice quality | advisor-tuner | opus-4-7 |
| Statistical sim validation | sim-validator | sonnet-4-6 |

### Check vault knowledge for an agent
```bash
# What does Niran know from the vault?
curl "http://localhost:3002/knowledge/agent?name=niran"
```

---

## 4. Customer Service Agent

The CS agent is the easiest way to send requirements without knowing which dev agent to route to.

### Basic request (get routing plan only)
```bash
curl -X POST http://localhost:3002/customer-service/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "I want to add a kids menu option with 50% food cost of regular"}'
```

Response tells you which agents should handle it and what their tasks would be.

### Request + auto-execute all routed agents
```bash
curl -X POST http://localhost:3002/customer-service/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Queue is too long at lunch peak", "execute": true}'
```

### Multi-turn conversation (when CS agent asks clarifying questions)
```bash
# First message
curl -X POST http://localhost:3002/customer-service/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "I want to add a new customer tier"}'

# CS agent asks: "What should the new tier be called and what visit count triggers it?"
# Continue the conversation:
curl -X POST http://localhost:3002/customer-service/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Call it Diamond, triggered at 20+ visits, 1.6x spend multiplier",
    "history": [
      {"role": "user", "content": "I want to add a new customer tier"},
      {"role": "assistant", "content": "{...previous CS response...}"}
    ]
  }'
```

### When to use CS Agent vs direct agent

| Use CS Agent | Use direct agent |
|-------------|-----------------|
| Not sure which agent to use | You know exactly which file to change |
| Cross-cutting feature (touches multiple files) | Isolated single-file change |
| User feedback or bug report | Technical refactor |
| New business requirement | Performance optimization |

---

## 5. The Obsidian Vault

Open `docs/vault/` in Obsidian for a linked knowledge graph.

### Key notes agents read before acting

| Note | What it contains |
|------|----------------|
| `agents/team-roster.md` | Who owns what — read before any change |
| `domain-knowledge/thai-buffet-market.md` | Pricing, costs, queue tolerance by tier |
| `domain-knowledge/simulation-formulas.md` | Exact P&L, PRNG, distribution math |
| `decisions/001-sim-first-architecture.md` | Why simulation owns reality |
| `decisions/002-frozen-simsnapshot.md` | Why SimSnapshot fields are frozen |

### Adding a sim run to the vault

1. Run a simulation in the game
2. Go to **📊 Analytics** tab
3. Save the run (name it)
4. Click **MD** export button
5. Move the downloaded `.md` file into `docs/vault/sim-runs/`

Agents (especially Advisor Tuner) will read these for calibration.

### Adding an architecture decision

When you make a significant decision:
1. Create `docs/vault/decisions/NNN-short-name.md`
2. Use the format: Context → Decision → Consequences
3. Tell me: "Save this decision to the vault: [decision]"

---

## 6. Common Workflows (step by step)

### Workflow A: Add a new feature

**Step 1:** Tell the CS agent what you want
```bash
curl -X POST http://localhost:3002/customer-service/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Add a weekend discount mode that reduces ticket price by 15% on Saturdays and Sundays"}'
```

**Step 2:** Review the routing plan it returns

**Step 3:** If the plan looks right, re-send with `execute: true`
```bash
curl -X POST http://localhost:3002/customer-service/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Add a weekend discount mode...", "execute": true}'
```

**Step 4:** Review each agent response, then tell me in Claude Code to implement the best suggestions

---

### Workflow B: Fix a bug

**Step 1:** Describe the bug to the CS agent
```bash
curl -X POST http://localhost:3002/customer-service/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Bug: food lane stock sometimes goes negative after a high-traffic tick. Seed: 12345, tick: 450"}'
```

**Step 2:** CS agent routes to Niran + Aran

**Step 3:** Come to Claude Code with: "Act as Niran. Fix the negative stock bug at tick 450, seed 12345"

**Step 4:** Run `pnpm test` to confirm fix

---

### Workflow C: Improve the AI advisor

**Step 1:** Notice bad advice (e.g., advisor says "raise ticket price" without quantifying impact)

**Step 2:** Tell Advisor Tuner:
```bash
curl -X POST http://localhost:3002/agents/run \
  -H "Content-Type: application/json" \
  -d '{
    "agent": "advisor-tuner",
    "task": "The advisor recommends raising ticket price but never gives a specific number. Improve the static prompt to force quantified recommendations."
  }'
```

**Step 3:** Apply the suggested `STATIC_SYSTEM` changes in `packages/backend/server.ts`

**Step 4:** Restart backend and test with 3 questions from the Advisor tab

---

### Workflow D: Start a new phase (Phase 6)

**Step 1:** Read the phase plan
```
"Read raw/README.md and game101.md Phase 6 section. What needs to be built?"
```

**Step 2:** Activate Jess to coordinate
```
"Act as Jess. What are the Phase 6 gate conditions and which agents need to act first?"
```

**Step 3:** Build in dependency order
- Jess first (any type changes)
- Niran (engine changes)
- Maya (UI changes)
- Aran (tests)

---

### Workflow E: Validate simulation correctness

**Step 1:** Run the validator
```bash
curl -X POST http://localhost:3002/agents/run \
  -H "Content-Type: application/json" \
  -d '{
    "agent": "sim-validator",
    "task": "Run the standard validation suite: check Poisson arrivals, seed reproducibility, and margin calculation against the large_buffet preset"
  }'
```

**Step 2:** If anomalies found, use the seed + tick from the report to debug

---

## 7. Quick Reference Card

### Service URLs
```
http://localhost:5173   Game UI
http://localhost:3001   Claude advisor (Hono)
http://localhost:3002   Agent API (NestJS)
```

### Most used API calls
```bash
# List agents
curl http://localhost:3002/agents

# Run any agent
curl -X POST http://localhost:3002/agents/run \
  -H "Content-Type: application/json" \
  -d '{"agent": "AGENT_NAME", "task": "YOUR TASK"}'

# Send a feature request
curl -X POST http://localhost:3002/customer-service/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "YOUR REQUEST"}'

# Feature request + auto-execute agents
curl -X POST http://localhost:3002/customer-service/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "YOUR REQUEST", "execute": true}'
```

### Commands
```bash
pnpm test              # Run all 82 tests
pnpm typecheck         # TypeScript check
pnpm --filter @buffet/ui dev        # Start game
pnpm --filter @buffet/backend dev   # Start advisor
pnpm agents                         # Start agent API
node packages/ui/scripts/gen-tiles.mjs  # Regenerate Metro City tiles
```

### When talking to me (Claude Code)

| Goal | What to say |
|------|-------------|
| Continue phase build | `"continue phase 6"` |
| Act as a specific agent | `"Act as Niran. [task]"` |
| Save notes | `"Update raw/ with what we did"` |
| Review progress | `"Read raw/README.md and tell me where we are"` |
| New feature | `"Add [feature]. Which agent should do this?"` |
| Bug fix | `"Fix [bug]. File is X, line Y"` |
| Type change | `"Act as Jess. Can I add [field] to SimSnapshot?"` |

### Team at a glance
```
COORDINATION       Jess     — types, contracts, phase gates
SIMULATION         Niran    — ECS systems, worker, distributions
FRONTEND           Maya     — Phaser, React, EventBus
ANALYTICS/BACKEND  Dao      — P&L, charts, Hono, Claude proxy
PIXEL ART          Lena     — sprites, tiles, Metro City style
UX DESIGN          Priya    — panel layout, business labels
QA                 Aran     — all tests, statistical validation
AI INTELLIGENCE    Advisor Tuner — improve advisor system prompt
AI INTELLIGENCE    Sim Validator — batch statistical checks
CUSTOMER SERVICE   CS Agent — collect requirements → route to team
```

### Golden rules
1. **Sim first.** Never let React/Phaser state become authoritative.
2. **Types are frozen.** Ask Jess before touching `packages/shared/types.ts`.
3. **No `Math.random()`.** Always `createPRNG(seed)`.
4. **API key stays in `.env`** and never reaches the browser.
5. **One agent per domain.** Don't ask Niran to fix a React component.
6. **Test before calling done.** `pnpm test && pnpm typecheck` must both pass.
