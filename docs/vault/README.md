# Buffet Sim — Knowledge Vault

This is the Obsidian vault for Buffet Sim. Open this folder in Obsidian for a linked knowledge graph.

**All agents should read relevant notes here before acting.**

---

## Current Phase

**As of 2026-05-13: Phases 1–5 complete. Phase 6 in progress.**

| Phase | Status | Summary |
|-------|--------|---------|
| 1 | Done | workspace + packages/shared, 41 tests green |
| 2 | Done | 6-system ECS sim engine, 82 tests green, 1000-tick integration pass |
| 3 | Done | Phaser 3 canvas + React panel + EventBus wiring |
| 4 | Done | Analytics dashboard + IndexedDB save/load |
| 5 | Done | Hono backend proxy for Claude AI advisor |
| 6 | In progress | E2E suite + VS Code ext packaged |

**Current focus:** Visual polish before deeper simulation systems. The product owner confirmed a visual-first direction on 2026-05-13 — see [[003-visual-first-phase6]].

Key decisions made this session (Session 2):
- Map enlarged from 20×16 to 28×20 tiles
- 4-seat chair slot system (N/S/E/W per table)
- BASE_INTERVAL changed from 16ms to 250ms for readable arrivals
- Speed multiplier (1×/2×/5×/10×) wired from UI through Web Worker
- Group behavior implemented (ADR 005): atomic seating, leave-together rule, adjacent table pairs for large groups
- Bench waiting area added: customers waiting for a table now use bench tiles instead of standing in a line
- Slower customer movement: lerp factor reduced from 0.15 → 0.08 for more natural-looking walking speed
- UX audit completed: see [[ux-audit-2026-05-13]] for findings across typography, color, layout, and Tailwind tokens
- Feature roadmap created: see [[feature-roadmap]] for prioritized gap analysis across gameplay, management, analytics, and onboarding

Key decisions made in Session 3 (2026-05-13):
- Directional eat animations fixed: customers now face toward table center while eating (eat_up frames 10-11, eat_right frames 17-18, eat_down existing); all 3 directions covered with flipX for left-facing
- Outdoor waiting zone: MAP_H expanded 20→22 tiles (CANVAS_H 640→704 px); rows 20-21 are outdoor pavement (OUTDOOR tile, cool gray #8a9a9e); south wall at row 19 with entrance at cols 12-15; queuing customers now appear outside — see [[006-outdoor-zone]]
- Dynamic table count rebuild: BuffetScene listens to config:update EventBus event, destroys and rebuilds furnitureLayer on tableCount change — see [[007-dynamic-furniture]]
- Visual merge bridge: warm brown rectangle drawn between adjacent tables when a group is seated across both; tracked in mergeOverlays Map per groupId; appears/disappears dynamically — see [[007-dynamic-furniture]]
- New tiles added: sofa.png (teal lounge sofa, top-down 16×16), outdoor_floor.png (gray pavement, 2×2 paving stone pattern)
- Pixel-agents character assets: attempted download from https://github.com/pablodelucca/pixel-agents; files saved as char_pa1.png etc. in public/assets/characters/

---

## Vault Index

| Folder | Contents |
|--------|---------|
| `agents/` | Team roster, agent capabilities, file ownership |
| `domain-knowledge/` | Thai buffet market data, simulation formulas, benchmarks |
| `decisions/` | Architecture Decision Records (ADRs) |
| `sim-runs/` | Exported simulation analysis notes |

---

## Quick Links

- [[team-roster]] — who owns what
- [[thai-buffet-market]] — Thai market data agents reference
- [[simulation-formulas]] — exact math formulas used in the sim
- [[001-sim-first-architecture]] — why simulation owns reality
- [[002-frozen-simsnapshot]] — why SimSnapshot fields are frozen
- [[003-visual-first-phase6]] — visual-first direction for Phase 6
- [[004-speed-multiplier]] — speed multiplier architecture
- [[005-group-behavior]] — atomic seating, leave-together rule, adjacent table pairs
- [[006-outdoor-zone]] — MAP_H expansion, outdoor pavement rows, entrance opening
- [[007-dynamic-furniture]] — dynamic table count rebuild, visual merge bridge
- [[ux-audit-2026-05-13]] — UX audit: typography, color, layout, Tailwind tokens
- [[feature-roadmap]] — strategic feature gap analysis with priority labels

---

## How to Export a Sim Run

From the game's Analytics tab:
1. Run a simulation
2. Save the run (named)
3. Click **MD** export button
4. Move the `.md` file into `docs/vault/sim-runs/`

Agents (especially Advisor Tuner and Sim Validator) will read these to calibrate against real run data.
