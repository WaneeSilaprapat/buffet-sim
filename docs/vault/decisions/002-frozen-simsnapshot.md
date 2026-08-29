# ADR 002 — SimSnapshot Fields Are Frozen

**Date:** 2026-05-12  
**Status:** Accepted  
**Decided by:** Jess (Project Conductor)

---

## Context

`SimSnapshot` is the data contract between the sim engine (Web Worker), the renderer (Phaser), the analytics (React/Recharts), and the AI advisor (Hono/Claude). Every package imports `SimSnapshot` from `packages/shared/types.ts`.

If a field is renamed or removed without coordinating all consumers, the build fails silently in some packages and throws at runtime in others. This happened once in Phase 2 development when `statsAccumulator` was renamed to `stats`.

## Decision

After Phase 1, `SimSnapshot` fields are **frozen**. The frozen fields are:

```typescript
interface SimSnapshot {
  tick: number;          // FROZEN
  seed: number;          // FROZEN
  timestampMs: number;   // FROZEN
  customers: CustomerAgent[];   // FROZEN (array may change, interface fields frozen)
  foodLanes: FoodLane[];        // FROZEN
  financial: FinancialSnapshot; // FROZEN
  stats: SimStats;              // FROZEN
}
```

## What "Frozen" Means

- **Adding a new field:** allowed, but requires updating `schemas.ts` and a decision doc
- **Renaming a field:** NOT allowed without a decision doc and pnpm typecheck passing across all packages
- **Removing a field:** NOT allowed without a decision doc, migration guide, and approval from Niran + Maya + Dao

## Consequences

- Any agent that edits `types.ts` must immediately run `pnpm typecheck`
- Any field change requires a new ADR in `docs/vault/decisions/NNN-*.md`
- Jess must approve all changes to `types.ts` — no unilateral edits

## What Agents Should Do Instead of Renaming

If a field name is confusing, add a computed accessor or a comment. Do not rename. The field name is now part of the public API of this simulation.
