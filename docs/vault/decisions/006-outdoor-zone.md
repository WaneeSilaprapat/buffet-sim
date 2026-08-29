# ADR-006: Outdoor Waiting Zone

**Date:** 2026-05-13
**Status:** Accepted

## Decision
MAP_H expanded from 20 → 22 tiles (CANVAS_H 640 → 704 px).
Rows 20-21 are outdoor pavement (OUTDOOR tile type, cool gray #8a9a9e).
South wall moved to row 19 with entrance opening at cols 12-15.
Queuing customers target outdoor bench positions (row 20) instead of inside.
Leaving customers exit to row 22 (off bottom of canvas).

## Why
Restaurant felt closed off — no sense of "arriving from outside." Outdoor zone
gives spatial context, makes arrival/departure feel natural.

## Affected files
- packages/ui/src/game/scenes/BuffetScene.ts
- packages/ui/scripts/gen-tiles.mjs (new outdoor_floor.png tile)
