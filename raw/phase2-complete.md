# Phase 2 — Complete

**Date:** 2026-05-13  
**Status:** DONE. Gate passed.

## What was built

| File | Purpose |
|------|---------|
| `packages/sim-engine/package.json` | Package: depends on @buffet/shared workspace |
| `packages/sim-engine/world.ts` | SimWorld type (mutable), createWorld(), resetWorld(), generateTables(), Table/FinancialAccumulator/StatsAccumulator |
| `packages/sim-engine/simulation.ts` | runTick() (6 systems in order) + buildSnapshot() — safe to import in tests (no Worker API) |
| `packages/sim-engine/worker.ts` | Web Worker entry: `/// <reference lib="webworker" />`, setInterval tick loop, postMessage snapshots, validateSnapshot() on every tick |
| `packages/sim-engine/systems/arrival.ts` | Poisson(λ × peakMultiplier) arrivals → CustomerAgent, spawned as 'queuing' |
| `packages/sim-engine/systems/seating.ts` | Queue satisfaction decay → leave if <30; seat remaining at free tables |
| `packages/sim-engine/systems/eating.ts` | seated→eating, dwell countdown, probabilistic food lane visit (1/10 prob per tick) |
| `packages/sim-engine/systems/foodlane.ts` | Track empty ticks, restock by restockRate capped at maxCapacity |
| `packages/sim-engine/systems/revenue.ts` | 'leaving'→'departed': revenue + P&L buckets, free table seat |
| `packages/sim-engine/systems/loyalty.ts` | Update visitHistory for departed, delete from Map |

## Gate results
- `pnpm typecheck` ✓ 0 errors
- `pnpm test` ✓ 82/82 tests (5 files)
  - 15 integration tests: 1000-tick run, seed reproducibility, financial sanity, performance (<1s)
  - 26 system unit tests (per-system isolation)
  - 41 Phase 1 tests (shared package)

## Key architecture decisions

- **System execution order per tick:** arrival → seating → eating → foodlane → revenue → loyalty
- **Departed cleanup:** loyalty.ts deletes 'departed' customers from Map after visit history update. Revenue frees the table seat first.
- **Food visits:** probabilistic per tick (prng() < 1/10) — avoids all-at-once depletion spike
- **Snapshot validation:** worker.ts calls validateSnapshot() after every tick; stops sim + posts error message if invalid
- **Tests never import worker.ts** — tests import simulation.ts + systems directly to avoid needing Worker API in Node
- **Satisfaction can go below 0** before 'leaving' state is processed — safe because the leaving check happens in seating/eating, not in the snapshot

## Gotchas learned
- Arrival PRNG: at lambda=0.138 (100 customers/720 ticks) there's ~13% chance of any arrival on tick 1 → unit tests that depend on arrivals were flaky. Fixed by inserting customers directly with `insertCustomer()` helper.
- `/// <reference lib="webworker" />` is needed in worker.ts for `self.onmessage`, `postMessage`, `setInterval` types. Without it, TS complains even though these exist at runtime.
- Worker.ts uses `self.onmessage` not bare `onmessage` — cleaner and avoids shadowing issues.
- `Map.delete()` during a separate loop (collect IDs first, then delete) is required — mutating the map while iterating causes missed entries.

## Performance (integration test result)
1000 ticks with 500 customers/day (fast_casual) completed in ~4ms — well under the 1000ms budget.
