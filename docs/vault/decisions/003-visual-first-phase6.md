# ADR-003: Visual-First Direction for Phase 6

**Date:** 2026-05-13
**Status:** Accepted
**Decided by:** Product owner

## Context

After Phases 1–5 (sim engine + analytics + AI advisor), the product owner directed that Phase 6 prioritize visual quality and restaurant atmosphere over deeper simulation systems.

The sim engine is stable (82 tests, 1000-tick integration pass). The risk of advancing simulation complexity before the visual layer is readable is a poor player experience — customers moved too fast and the map felt sparse.

## Decision

Phase 6 begins with visual improvements before adding simulation depth:

- Enlarged map (20×16 → 28×20 tiles)
- Tables with chairs: 4-seat N/S/E/W slot system; customers sit on chairs, not beside them
- Decorative tiles added: `chair.png`, `plant.png`, `lamp.png`, `wall_decor.png`, `floor_dark.png`
- Warmer restaurant atmosphere targeting Pixel-art Metro City / Pokémon interior aesthetic
- All 6 customer sprites used, selected deterministically by `customer.id` hash (no Math.random)
- Idle animations face toward the table
- Pre-sim setup modal added before simulation starts
- 3-column layout: LeftPanel | Canvas (centered) | RightPanel

## Consequences

- **Group behavior** (groups of 4–6 customers sharing combined tables) is the next planned feature but is **blocked** on a new ADR for adding `groupId` to `CustomerAgent` in `SimSnapshot`. Do not add this field without that ADR.
- Advanced animations are deprioritized; atmosphere and readability take priority.
- Advanced simulation mechanics (multi-category menus, staff scheduling) remain queued for Phase 7+.

## Affected packages

- `packages/ui` — `BuffetScene.ts`, `gen-tiles.mjs`, `TopBar.tsx`, panel layout
- `packages/sim-engine` — `worker.ts` speed multiplier, `BASE_INTERVAL` change
- `packages/shared` — `WorkerInboundMessage` schema: `setSpeed` variant added
