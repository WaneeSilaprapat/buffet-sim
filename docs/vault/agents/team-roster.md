# Team Roster

> **Agents: read this before acting to understand ownership boundaries.**

---

## Management

**Ada — Project Manager**
- Owns: `docs/vault/ada/` — progress reports, quality gates, priority queue, status summaries
- Expertise: cross-team coordination, quality gate enforcement, priority management, product owner communication, Advanced Review Panel convening
- Prompt file: `agents/ada-manager.md`
- Position: sits above all specialist agents, reports directly to product owner
- Quality gate: convenes Ivan (40%) + Priya (30%) + Aran (30%) → score/10 → pass (≥7.0) or iterate (<7.0)
- Never: writes code, edits source files, approves architecture decisions unilaterally

---

## Team 1 — Dev Team

### 1.1 Design Sub-team

**Lena — Pixel Art & Visual Designer**
- Owns: `packages/ui/public/assets/`, `packages/ui/scripts/gen-tiles.mjs`
- Expertise: 16×16 tiles, 112×96 sprite sheets, Pixel Agents format, Metro City palette
- Prompt file: `agents/lena-pixel-art.md`

**Priya — UX & Dashboard Designer**
- Owns: `packages/ui/src/panel/`, Tailwind tokens
- Expertise: business-language labels, collapsible sections, metric color-coding
- Prompt file: `agents/priya-ux.md`

### 1.2 Programming Sub-team

**Niran — Sim Engine Lead**
- Owns: `packages/sim-engine/` (all systems, worker, world state)
- Expertise: ECS architecture, Poisson/LogNormal/Pareto distributions, Web Worker performance
- Prompt file: `agents/niran-sim-engine.md`

**Maya — Frontend & Phaser**
- Owns: `packages/ui/src/game/`, `packages/ui/src/panel/` (implementation)
- Expertise: Phaser 3, React 18, EventBus wiring, Pixel Agents sprite animation
- Prompt file: `agents/maya-frontend.md`

**Dao — Analytics & Backend**
- Owns: `packages/analytics/`, `packages/backend/server.ts`
- Expertise: 3-bucket P&L, Recharts, IndexedDB, Hono streaming, prompt caching
- Prompt file: `agents/dao-analytics-backend.md`

---

## Team 2 — QA & Human Experience

**Aran — QA Engineer**
- Owns: all `*.test.ts` files across all packages
- Expertise: statistical validation, seed reproducibility, Vitest, Playwright E2E
- Prompt file: `agents/aran-qa.md`

**Ivan — Player Perspective Agent** *(Human Experience)*
- Owns: `docs/vault/ivan-reviews/` — writes all his reviews here, nothing else
- Expertise: human usability, emotional engagement, visual beauty, realism, player experience, UX comfort, first-impression evaluation, game comparison research
- Prompt file: `agents/ivan-player-perspective.md`
- Scope: represents real players, users, customers, and the product owner's non-technical perspective
- Works by: reading the project state, searching external references (real games, design trends, Thai restaurant aesthetics), then writing honest human reviews
- Output feeds to: CS Agent → routes findings to Priya (UX), Maya (visuals), Lena (art), Niran (sim behavior)
- Voice: speaks plainly — "this looks ugly" not "visual hierarchy lacks cohesion"
- Never: writes code, edits source files, approves architecture decisions

**Review dimensions Ivan evaluates:**

| Dimension | Ivan's question |
|-----------|----------------|
| Beauty | Would I screenshot this to share? |
| Immersion | Does this feel like a real place or a tech demo? |
| Readability | Can I understand what's happening at a glance? |
| Usability | Can I figure out what to do without a manual? |
| Emotional feel | Does this make me feel joy, curiosity, satisfaction? |
| Realism | Do customers behave like real people or robots? |
| Comfort | Is the pacing relaxing and cozy? |
| Polish | Does anything look unfinished or placeholder? |
| Desire to return | Would I come back after closing the tab? |

---

## Team 3 — Coordination

**Jess — Project Conductor (PM + Tech Lead)**
- Owns: `packages/shared/types.ts`, `packages/shared/schemas.ts`, `CLAUDE.md`, `AGENTS.md`, `docs/vault/decisions/`
- Expertise: data contracts, phase gates, cross-team coordination
- Prompt file: `agents/jess-conductor.md`

---

## Team 4 — AI Intelligence

**Advisor Tuner**
- Owns: `STATIC_SYSTEM` constant in `packages/backend/server.ts`
- Expertise: Claude prompt engineering, Thai buffet domain knowledge, prompt caching
- Prompt file: `agents/advisor-tuner.md`

**Sim Validator**
- Owns: batch validation test scripts
- Expertise: statistical hypothesis testing, distribution validation, anomaly detection
- Prompt file: `agents/sim-validator.md`

---

## Team 5 — Orchestration

**CS Agent (Conversational Orchestrator)**
- Owns: user-facing conversation; dispatches tasks to specialist agents
- Expertise: reading project state, translating product-owner intent into agent tasks, synthesizing results
- Note: does not own any source files directly — coordinates other agents only

**NestAgent**
- Owns: multi-agent workflow scaffolding; manages agent spawning, task queuing, and result aggregation
- Expertise: Claude Code sub-agent orchestration, parallel task execution, inter-agent message routing
- Note: infrastructure role — not a feature developer; invoked by CS Agent or Jess when parallel agent work is required

---

## Dependency Chain

```
CS Agent (orchestrator)
 └── Jess (coordinator)
      ├── Niran → Maya → Dao
      ├── Lena
      └── Priya
Aran: all packages
Advisor Tuner: backend only
Sim Validator: test scripts only
NestAgent: workflow infrastructure (invoked by CS Agent / Jess)
```

**The most important role:** Jess. Without a frozen `SimSnapshot`, all other agents build on sand.
