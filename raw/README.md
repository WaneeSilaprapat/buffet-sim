# Raw Knowledge Folder

Build notes, gotchas, and phase summaries for the Buffet Sim project.

| File | Contents |
|------|---------|
| `phase1-complete.md` | Phase 1 done: workspace + packages/shared |
| `phase2-plan.md` | Phase 2 design notes |
| `phase2-complete.md` | Phase 2 done: 6-system ECS sim engine |
| `phase3-plan.md` | Phase 3 design notes |
| `phase3-complete.md` | Phase 3 done: Phaser canvas + React panel + Pixel Agents sprites |
| `phase4-plan.md` | Phase 4 design notes |
| `phase4-complete.md` | Phase 4 done: Recharts dashboard + IndexedDB + export |
| `phase5-plan.md` | Phase 5 design notes |
| `phase5-complete.md` | Phase 5 done: Hono backend + Claude AI advisor + streaming |
| `pixel-agents-integration.md` | Pixel Agents sprite spec, Metro City tiles, asset paths |

## Current status

| Phase | Status | Gate |
|-------|--------|------|
| Phase 1 — Foundation | Done | typecheck + 41 tests |
| Phase 2 — Sim Engine | Done | 82 tests, 1000-tick integration, perf <1s |
| Phase 3 — Pixel UI | Done | Vite serves, Pixel Agents sprites, Metro City tiles |
| Phase 4 — Analytics | Done | live charts, IndexedDB save/compare/export |
| Phase 5 — AI Advisor | Done | backend health OK, typecheck clean, 82 tests |
| Phase 6 — Polish + VS Code ext | Next | E2E, export, VS Code marketplace |

## Quick commands

```bash
# Terminal 1 — backend (needs ANTHROPIC_API_KEY in .env)
pnpm --filter @buffet/backend dev

# Terminal 2 — frontend
pnpm --filter @buffet/ui dev

# Tests
pnpm test                    # 82 tests
pnpm typecheck               # 0 errors
node packages/ui/scripts/gen-tiles.mjs  # regenerate Metro City tiles
```
