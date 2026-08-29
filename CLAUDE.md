# Buffet Sim — CLAUDE.md

TypeScript strict, pnpm workspaces, Vite + Phaser 3 + React 18.
Reference details: `docs/reference.md`

## Working Modes

Activate by saying **"Save Mode"** or **"Full Auto"** at the start of a message.
Default is **Save Mode** unless told otherwise.

### Save Mode (default)
- No agent spawning. Use Read, Edit, Bash, Grep directly.
- Targeted file reads only — no broad exploration.
- Work in one package at a time.
- Short responses. No trailing summaries.
- Only load `docs/reference.md` when task involves financials, distributions, or assets.

### Full Auto Mode
- Spawn parallel agents for cross-package work.
- Always load `docs/reference.md`.
- Full exploration allowed across all packages.
- Validate types, tests, and SimSnapshot contract after every change.
- **Auto-escalate to Full Auto** whenever a change touches `packages/shared/` — that package breaks everything simultaneously.

## Architecture rules (never break these)

1. Sim runs in a **Web Worker only** — never on the main thread.
2. Phaser/React share no state — all communication through `packages/shared/eventbus.ts`.
3. One data contract: **`SimSnapshot`** — import from `packages/shared/types.ts` only.
4. **`Math.random()` is banned** — use `createPRNG(seed)` from `packages/shared/prng.ts`.
5. **API keys never reach the browser** — all Claude calls via `packages/backend/server.ts`.
6. All displayed numbers rounded: `.toFixed(1)` for %, `Math.round()` for counts/currency.
7. **Zod validates at the worker message boundary** — bad SimSnapshot throws immediately.

## Package ownership

| Package | Rule |
|---------|------|
| `packages/shared/` | No upstream deps. All others import from here. |
| `packages/sim-engine/` | Imports from shared only. No UI imports. |
| `packages/ui/` | Imports from shared + sim-engine. Never writes to sim-engine. |
| `packages/analytics/` | Imports from shared. Subscribes to EventBus. |
| `packages/backend/` | Node only. Key in env. 50-line Hono proxy. |
| `assets/` | 16×16 PNG sprites + Tiled JSON tilemap. |

## Banned patterns

```typescript
Math.random()                      // use createPRNG(seed)()
import { x } from '../ui/...'      // sim-engine must not import UI
fetch('https://api.anthropic.com') // use backend proxy only
process.env.ANTHROPIC_API_KEY      // only in packages/backend/server.ts
```

## SimSnapshot

Defined in `packages/shared/types.ts`. Do not change field names or remove fields without a decision doc in `docs/decisions/`.
