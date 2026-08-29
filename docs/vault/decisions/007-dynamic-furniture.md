# ADR-007: Dynamic Table Count + Visual Merge Bridge

**Date:** 2026-05-13
**Status:** Accepted

## Decision
BuffetScene now listens to config:update and rebuilds furniture when tableCount changes.
All furniture GameObjects tracked in furnitureLayer array for clean destroy/rebuild.

Visual merge bridge: when a group spans 2 adjacent tables, a brown rectangle is drawn
between them in renderSnapshot(). Tracked in mergeOverlays Map<groupId, Rectangle>.

## Constraints
- furnitureLayer cleared on every rebuild — no memory leaks
- Bridge only shown for horizontally adjacent tables (|posA.y - posB.y| < 2 tiles)
- Stale overlays destroyed immediately when group no longer spans multiple tables
