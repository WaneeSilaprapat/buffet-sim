# ADR 001 — Simulation-First Architecture

**Date:** 2026-05-12  
**Status:** Accepted  
**Decided by:** Jess (Project Conductor)

---

## Context

Early in the project, there was pressure to build the Phaser UI first (it's visible), then add a simulation behind it. This is the classic game dev mistake: you end up with business logic spread across the renderer, making the sim impossible to test or replay.

## Decision

The simulation engine is the **source of truth**. Everything else is a consumer:

```
Simulation Engine
  → SimSnapshot
    → Phaser Renderer (stateless visualization)
    → React Dashboard (live metrics display)
    → Analytics Charts (historical data)
    → Claude AI Advisor (recommendations)
```

No downstream system may write back to the simulation. Data flows one way.

## Consequences

- The Web Worker boundary is non-negotiable. The sim cannot run on the main thread.
- Phaser scenes are stateless. They read a snapshot, render it, and forget it.
- The React control panel can only change `SimConfig` — it sends config updates to the worker, not state updates.
- Every feature must prove it doesn't violate this rule before it ships.

## Enforcement

- Aran writes tests that catch import violations
- Jess reviews any PR that touches `packages/shared/types.ts`
- CLAUDE.md Rule 1–3 encode this decision as hard rules

---

## What Would Break This

- Phaser scene stores customer positions as React state ← **BANNED**
- React panel reads simulation tick counter from a global ← **BANNED**
- Analytics chart directly mutates SimConfig ← **BANNED**
