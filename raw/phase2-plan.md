# Phase 2 — Sim Engine Plan

**Date:** 2026-05-13  
**Goal:** Build 6 ECS systems in a Web Worker. Gate: 1000-tick run with 100 agents produces valid SimSnapshot every tick. Margin matches manual calculation.

## Files to create

```
packages/sim-engine/
├── package.json
├── world.ts          # SimWorld state + createWorld() + resetWorld()
├── simulation.ts     # runTick() + buildSnapshot() — importable without Worker
└── systems/
    ├── arrival.ts    # Poisson arrivals, spawn CustomerAgent
    ├── seating.ts    # Queue → seated, satisfaction decay in queue
    ├── eating.ts     # Dwell countdown, food lane visits, early leave
    ├── foodlane.ts   # Stock depletion + restock
    ├── revenue.ts    # P&L accumulation, table free-up on depart
    └── loyalty.ts    # Visit history, tier upgrade, cleanup departed
packages/sim-engine/worker.ts          # Web Worker entry (not imported in tests)
packages/sim-engine/__tests__/
├── systems.test.ts   # Unit tests per system
└── integration.test.ts  # 1000-tick, seed reproducibility, margin check
```

## SimWorld (internal mutable state)

- tick: number
- seed: number  
- prng: PRNG (Mulberry32 instance, stateful)
- config: SimConfig
- customers: Map<string, CustomerAgent>  (active only; departed get deleted)
- foodLanes: Map<string, FoodLane>
- tables: Table[]  (id, row, col, capacity, occupants[])
- financial: FinancialAccumulator  (running totals)
- stats: StatsAccumulator
- visitHistory: Map<string, number>  (customerId → lifetime visit count for loyalty)

## System execution order per tick

1. ArrivalSystem — Poisson(λ * peakMultiplier) new customers → queuing
2. SeatingSystem — decay queue satisfaction, seat queuing customers at free tables
3. EatingSystem — dwell countdown, probabilistic food lane visits
4. FoodLaneSystem — restock lanes
5. RevenueSystem — process 'leaving' customers: revenue + costs, free table seat, mark 'departed'
6. LoyaltySystem — update visit history for 'departed', delete them from map

Then buildSnapshot() → validateSnapshot() → postMessage

## Key design decisions

- Worker entry: `/// <reference lib="webworker" />` at top of worker.ts
- Tests import simulation.ts directly (no Worker API needed)
- Food visits: probabilistic per tick (prng() < 1/10) not global interval (avoids all-customers-visit-same-tick spike)
- Tables: generated as grid, stored in world.tables[]
- Departed customers: deleted from Map in LoyaltySystem (after revenue has processed them)
- Satisfaction threshold for leaving: < 30 (both queue and eating)
- breakEvenCustomers: computed fresh each snapshot from current financial accumulator

## Financial formulas (verified)

Revenue per customer = ticketPrice × spendMultiplier × loyaltyMultiplier + (upsellProb chance of + upsellValue)
Fixed cost per tick = (rent + baseStaff + insurance) / ticksPerDay
Variable cost per departing customer = foodCostPerCustomer + wasteCostPerCustomer
Semi-variable per tick = utilitiesBase / ticksPerDay
Semi-variable per departing customer = utilitiesPerCustomer + (overtime if above threshold)
Break-even = fixedCosts_accumulated / (ticketPrice - variableCostPerCustomer)

## Gotchas to watch

- Map iteration order is insertion order → deterministic with same seed ✓
- Don't delete from Map while iterating in same loop — collect ids first
- worker.ts should not be imported in tests (postMessage/onmessage not in Node)
- `pnpm test` uses Vitest in Node environment — no DOM/Worker globals
- tsconfig needs to include sim-engine for typecheck to work
- `/// <reference lib="webworker" />` in worker.ts gives WorkerGlobalScope types
