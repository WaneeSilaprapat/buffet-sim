# ADR-004: Simulation Speed Multiplier Architecture

**Date:** 2026-05-13
**Status:** Accepted

## Context

Players need to fast-forward the simulation. The sim runs inside a Web Worker, so the UI cannot directly control its tick rate. We needed a clean pattern for the UI to signal speed changes across the worker boundary.

## Decision

Speed multiplier (1×/2×/5×/10×) is implemented by rebasing the Web Worker's `setInterval`:

1. UI emits: `bus.emit("sim:speed", multiplier)`
2. Bridge (main thread) relays as `postMessage({ type: "setSpeed", multiplier })`
3. Worker receives the message, clears its current interval, and restarts at `BASE_INTERVAL / multiplier`

`BASE_INTERVAL` changed from 16ms to 250ms so that customer arrivals are visually readable at 1× speed. At 10× the effective tick is 25ms, which remains smooth.

## Why not route directly through EventBus?

`EventBus` (mitt) is an in-process singleton and cannot cross the Web Worker boundary. Routing through `postMessage` is the only correct pattern. The bridge on the main thread translates bus events into structured worker messages.

## Consequences

- `WorkerInboundMessage` union in `packages/shared/schemas.ts` now includes a `"setSpeed"` variant: `{ type: "setSpeed", multiplier: number }`.
- Zod validates inbound worker messages; the new variant is covered.
- All 82 tests pass after the change.
- Any future control messages (pause, reset-seed, set-date) must follow the same bus → postMessage → worker pattern.
