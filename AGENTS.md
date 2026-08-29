# AGENTS.md — Buffet Sim Agent Operating Guide

> Claude Code reads this file automatically when opened in this repository.
> Every agent must read this before taking any action.

---

## Project Overview

A pixel-art top-down buffet restaurant simulation. The simulation engine is the source of truth — graphics, analytics, and AI are all downstream consumers of `SimSnapshot`. Phases 1–5 are complete. The project is production-ready.

**The one rule above all others:** Simulation → Snapshot → Everything else. Never let React, Phaser, or AI state become authoritative.

---

## Architecture Rules (non-negotiable)

1. **Sim runs in Web Worker only.** Never on the main thread.
2. **Phaser and React share no state.** EventBus only (`packages/shared/eventbus.ts`).
3. **One data contract: `SimSnapshot`.** Both worker and renderer import from `packages/shared/types.ts` only.
4. **`Math.random()` is banned.** All randomness through `createPRNG(seed)` from `packages/shared/prng.ts`.
5. **API keys never reach the browser.** All Claude API calls through `packages/backend/server.ts`.
6. **All displayed numbers rounded.** `.toFixed(1)` for percentages, `Math.round()` for counts/currency.
7. **Zod validates at the worker message boundary.** A bad `SimSnapshot` throws immediately.

---

## Team Roster + File Ownership

| Team | Agent | Owns | Never touches |
|------|-------|------|---------------|
| **Management** | **Ada** | `docs/vault/ada/` — progress reports, quality gates, priority queue | All source files |
| Coord | Jess | `packages/shared/types.ts`, `CLAUDE.md`, `AGENTS.md`, `docs/` | Engine logic, UI code |
| Dev/Eng | Niran | `packages/sim-engine/` | `packages/ui/` |
| Dev/UI | Maya | `packages/ui/src/game/`, `packages/ui/src/panel/` | Sim logic |
| Dev/Data | Dao | `packages/analytics/`, `packages/backend/` | Frontend state |
| Dev/Agent | NestAgent | `packages/agent-api/` | Simulation internals |
| Design/Art | Lena | `packages/ui/public/assets/`, `scripts/gen-tiles.mjs` | TypeScript logic |
| Design/UX | Priya | `packages/ui/src/panel/` specs, Tailwind tokens | Simulation code |
| QA | Aran | `**/__tests__/*.test.ts` across all packages | Production code |
| **QA/Human** | **Ivan** | `docs/vault/ivan-reviews/` | All source files |
| AI Intel | Advisor Tuner | `STATIC_SYSTEM` in `packages/backend/server.ts` | Endpoint contracts |
| AI Intel | Sim Validator | Batch test scripts | Engine internals |
| **Customer Service** | **CS Agent** | Nothing (routes only — never edits code) | All code files |

### Dependency chain
```
Product Owner
     │
    Ada  ← central nervous system / project manager
     │
     ├── CS Agent (routes user requests)
     ├── Jess (types frozen)
     │     ├─→ Niran (engine)
     │     │     └─→ Maya (UI)
     │     │           └─→ Dao (analytics)
     │     ├─→ Lena (assets)
     │     └─→ Priya (UX specs)
     ├── Aran: validates all lanes from day 1
     └── Ivan: reviews human experience → Advanced Review Panel (Ada convenes)

Ada's Advanced Review Panel (quality gate):
  Ivan  40% weight — human/player experience
  Priya 30% weight — UX/design quality
  Aran  30% weight — technical quality
  Score < 7.0 → back to dev | Score ≥ 7.0 → report to product owner

Advisor Tuner: reads SimSnapshot → improves backend/server.ts
Sim Validator: runs batch sims → flags statistical anomalies
NestAgent: orchestrates all agents via REST API
```

---

## Banned Patterns (all agents)

```typescript
Math.random()                       // → use createPRNG(seed)()
import { x } from '../ui/...'       // sim-engine must not import UI
fetch('https://api.anthropic.com')  // → use backend proxy at localhost:3001
process.env.ANTHROPIC_API_KEY       // → only in packages/backend/server.ts
```

---

## SimSnapshot — Protected Contract

`packages/shared/types.ts` fields are **frozen**. This contract is the spine of the system.

- Any field rename or removal requires a decision doc in `docs/vault/decisions/`
- Always run `pnpm typecheck` after any edit to `types.ts`
- Never change without Jess agent approval
- Changing breaks: worker, renderer, analytics, AI advisor, and all tests simultaneously

---

## Knowledge Base (Obsidian Vault)

All agents should read relevant notes before acting:

```
docs/vault/
├── agents/          ← Team roster + per-agent capabilities
├── domain-knowledge/← Thai buffet market data, formulas, benchmarks
├── decisions/       ← Architecture Decision Records (ADRs)
└── sim-runs/        ← Exported simulation analysis notes
```

**Before making any significant change, check `docs/vault/` for prior decisions.**

---

## How to Invoke an Agent

Paste the relevant prompt from `agents/<name>.md` into your Claude Code session:

| Task | Agent to invoke |
|------|----------------|
| **Send a feature request or bug report** | **`POST /customer-service/chat`** (routes automatically) |
| Change `SimSnapshot` fields | `agents/jess-conductor.md` |
| Modify ECS systems or distributions | `agents/niran-sim-engine.md` |
| Change Phaser scenes or React panel | `agents/maya-frontend.md` |
| Edit charts, P&L, or Hono server | `agents/dao-analytics-backend.md` |
| Update tile PNGs or sprite mapping | `agents/lena-pixel-art.md` |
| Redesign control panel layout | `agents/priya-ux.md` |
| Write or fix tests | `agents/aran-qa.md` |
| Improve AI advisor responses | `agents/advisor-tuner.md` |
| Run statistical validation | `agents/sim-validator.md` |
| Add agent API endpoints | `agents/nestjs-agent.md` |

---

## Phase Gates

| Phase | Gate | Status |
|-------|------|--------|
| 1 — Foundation | `pnpm test && pnpm typecheck` → 41 tests | ✅ Done |
| 2 — Sim Engine | `pnpm test` → 82 tests, perf < 1s | ✅ Done |
| 3 — Pixel UI | `pnpm --filter @buffet/ui dev` → serves :5173 | ✅ Done |
| 4 — Analytics | live charts, IndexedDB save/load | ✅ Done |
| 5 — AI Advisor | `pnpm --filter @buffet/backend dev` → `/health` 200 | ✅ Done |
| 6 — Polish | `pnpm e2e` → E2E suite green, VS Code ext packaged | 🔜 Next |

---

## Quick Start

```bash
# All tests
pnpm test

# Type check
pnpm typecheck

# Game frontend
pnpm --filter @buffet/ui dev

# Claude advisor backend
pnpm --filter @buffet/backend dev

# Agent coordination API (NestJS)
pnpm --filter @buffet/agent-api dev

# Regenerate Metro City tiles
node packages/ui/scripts/gen-tiles.mjs
```
