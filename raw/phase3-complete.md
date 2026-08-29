# Phase 3 — Complete

**Date:** 2026-05-13  
**Status:** DONE. Gate passed.

## What was built

| File | Purpose |
|------|---------|
| `packages/ui/package.json` | deps: phaser@3.88, react@18, vite@5, tailwindcss@3 |
| `packages/ui/index.html` | Vite entry point |
| `packages/ui/vite.config.ts` | React plugin, @buffet/shared alias, ESM worker format |
| `packages/ui/postcss.config.cjs` | PostCSS (must be .cjs, not .ts — see gotchas) |
| `packages/ui/tailwind.config.cjs` | Tailwind content paths (must be .cjs) |
| `packages/ui/src/index.css` | Tailwind directives + custom range slider CSS |
| `packages/ui/src/main.tsx` | React root mount |
| `packages/ui/src/App.tsx` | Layout: PhaserGame (left, fixed) + ControlPanel (right, scrollable) |
| `packages/ui/src/game/bridge.ts` | Module-level singleton GameBridge — import from here |
| `packages/ui/src/game/GameBridge.ts` | Worker ↔ EventBus bridge class |
| `packages/ui/src/game/PhaserGame.tsx` | React wrapper for Phaser.Game, auto-starts with large_buffet |
| `packages/ui/src/game/scenes/BuffetScene.ts` | Phaser scene: static tilemap + food lane rects + customer Arc sprites |
| `packages/ui/src/panel/ControlPanel.tsx` | Main panel: Start/Stop/Reset + MetricsBar + sections |
| `packages/ui/src/panel/Slider.tsx` | Reusable labeled range slider with tooltip support |
| `packages/ui/src/panel/MetricsBar.tsx` | Live 6-metric grid (Revenue, Margin%, Served, Queue, Satisfaction, Lost) |
| `packages/ui/src/panel/PresetLoader.tsx` | Preset dropdown, calls bridge.start() with selected preset config |
| `packages/ui/src/panel/sections/CustomerSection.tsx` | Sliders: customersPerDay, peakMultiplier, soloRatio, groupSize, dwellTime |
| `packages/ui/src/panel/sections/FinanceSection.tsx` | Sliders: ticketPrice, foodCost%, rent, staff, upsell |
| `packages/ui/src/panel/sections/FoodSection.tsx` | Sliders: satisfaction decay/gain/loss, waste cost |
| `packages/ui/src/panel/sections/SimSection.tsx` | Seed input + random seed button + seating capacity + table count |

## Gate results
- `pnpm typecheck` ✓ 0 errors
- `pnpm test` ✓ 82/82 tests (Phase 1+2 tests still pass)
- `pnpm --filter @buffet/ui dev` ✓ Vite starts, serves 200, `<title>Buffet Sim 101</title>`

## How the game works
1. App loads → PhaserGame.tsx creates Phaser.Game + auto-starts large_buffet preset via `bridge.start(config)`
2. Worker posts SimSnapshot every 16ms → GameBridge emits `snapshot:update` on EventBus
3. BuffetScene listens to `snapshot:update`, queues snapshot, renders in Phaser `update()` loop:
   - Food lane Rectangles: green/amber/red based on stock ratio
   - Customer arcs: spawned at entrance, lerp to table position (0.18 factor per frame)
   - Colors: bronze=white, silver=#B0BEC5, gold=yellow, vip=#CE93D8
4. ControlPanel sliders emit `config:update` → GameBridge forwards as `updateConfig` to worker
5. Bridge singleton (`bridge.ts`) prevents double-worker from React StrictMode

## Gotchas learned
- PostCSS and Tailwind configs MUST be `.cjs` (not `.ts`) in ESM packages — PostCSS can't load TS without `ts-node`
- mitt's `bus.on()` takes exactly 2 arguments (type, handler) — no third `this` context arg (unlike Node EventEmitter)
- Phaser `shutdown()` is not typed on `Scene` in the TS types — use `this.events.once(Phaser.Scenes.Events.SHUTDOWN, ...)` for cleanup
- `override` keyword works for `update()` but not `shutdown()` (not declared in base type)
- Worker URL from `packages/ui/src/game/GameBridge.ts`: `new URL('../../../sim-engine/worker.ts', import.meta.url)` = 3 levels up to `packages/`
- Always store the bound EventBus handler as a class property so it can be removed: `private readonly handler = (s: SimSnapshot) => { ... }`

## To run the game
```bash
pnpm --filter @buffet/ui dev
# Open http://localhost:5173
```
