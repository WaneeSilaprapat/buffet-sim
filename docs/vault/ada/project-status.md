# Buffet Sim — Project Status
**Maintained by:** Ada (Project Manager)
**Last updated:** 2026-05-13

---

## Phase Status

**Current Phase: Phase 6 — E2E Suite + VS Code Extension (In Progress)**

| Phase | Status | Gate Result |
|-------|--------|-------------|
| 1 | Done | workspace + packages/shared, 41 tests green |
| 2 | Done | 6-system ECS sim engine, 82 tests green, 1000-tick integration pass |
| 3 | Done | Phaser 3 canvas + React panel + EventBus wiring |
| 4 | Done | Analytics dashboard + IndexedDB save/load |
| 5 | Done | Hono backend proxy for Claude AI advisor |
| 6 | In progress | E2E suite + VS Code extension; visual polish confirmed as priority focus |

**Current session direction (confirmed by product owner, 2026-05-13):** Visual-first. The engine is production-ready. The session focus is on making the game feel real to a player — visual polish, behavioral believability, and onboarding. This direction is documented in ADR-003.

---

## Feature Tracker

### Completed & Accepted

| Feature | Completed | Notes |
|---------|-----------|-------|
| Phaser 3 canvas + React panel wiring | Phase 3 | EventBus communication only; no shared state |
| 6-system ECS sim engine | Phase 2 | 82 tests green; 1000-tick integration pass |
| Analytics dashboard (Recharts) | Phase 4 | 3-tab layout: Game / Analytics / Advisor |
| IndexedDB save/load | Phase 4 | Named save slots per run |
| Hono backend AI proxy | Phase 5 | ANTHROPIC_API_KEY server-side only; Advisor tab functional |
| Speed multiplier (1×/2×/5×/10×) | Session 2 | Wired from UI through Web Worker; amber highlight on active button |
| Group seating behavior | Session 2 | Atomic seating per ADR-005; leave-together rule; adjacent table pairs for large groups |
| Bench waiting area | Session 2 | Customers waiting for a table use bench tiles instead of standing in a line |
| Visual table merge bridge | Session 3 | Warm brown rectangle between adjacent tables sharing a group; appears/disappears dynamically per ADR-007 |
| Directional eating animations | Session 3 | eat_up frames 10-11, eat_right frames 17-18, eat_down existing; customers face table center; flipX for left-facing |
| Outdoor waiting zone | Session 3 | MAP_H expanded 20→22; rows 20-21 outdoor pavement (cool gray #8a9a9e); south wall at row 19; entrance cols 12-15; ADR-006 |
| Dynamic table count rebuild | Session 3 | BuffetScene listens to config:update EventBus event; furnitureLayer destroyed and rebuilt on tableCount change per ADR-007 |
| Map enlargement (28×20 tiles) | Session 2 | Expanded from 20×16 for more visual space |
| 4-seat chair slot system | Session 2 | N/S/E/W chair positions per table |
| Slower customer movement | Session 2 | lerp factor reduced 0.15→0.08 for natural-looking walking |
| UX audit | Session 3 | Full audit by Priya across typography, color, layout, Tailwind tokens |
| Feature roadmap | Session 3 | Strategic gap analysis by Jess; prioritized across gameplay, management, analytics, onboarding |

---

### In Progress

| Feature | Owner | Status |
|---------|-------|--------|
| E2E test suite | Aran | Phase 6 gate — not yet confirmed complete |
| VS Code extension packaging | Maya/Dao | Phase 6 gate — not yet confirmed complete |
| Pixel-agents character assets | Lena | Files saved as char_pa1.png etc. in public/assets/characters/ — integration into scene not yet confirmed |

---

### Backlogged (Requested but not started)

The following have been identified in Ivan's review (2026-05-13) and the feature roadmap as required but not yet implemented. Listed in priority order.

**Critical — blocks "real game" feel:**

| Item | Source | Notes |
|------|--------|-------|
| Win/lose condition + resolution screen | Ivan top-3, roadmap | Daily profit target; "Day Complete!" or "Bankrupt" screen; no current end state |
| Ambient audio | Ivan top-3, roadmap | Complete silence; Kenney.nl free audio packs already referenced |
| Plain-language slider labels + onboarding overlay | Ivan top-3, roadmap | "upsellProb", "baseStaff", "ticks" are developer language; 5-step first-run overlay needed |
| Mid-run decision making (panic buttons) | Roadmap | Extra lane, extra staff, discount actions with cost + cooldown |
| Multi-day / session progression | Roadmap | Day 2 doesn't exist; no persistent capital; no day-to-day consequences |
| Staff management (named roles, NPC sprites) | Roadmap | Staff is a single cost slider; no visible staff agents on canvas |
| First-time player guidance (welcome modal, auto-preset) | Roadmap | No welcome screen; canvas is dark and empty on load |

**Important — meaningfully improves depth:**

| Item | Source |
|------|--------|
| Upgrade system (buy between days) | Roadmap |
| Day/night cycle + in-game clock display | Roadmap, Ivan |
| Weather effects on arrivals | Roadmap |
| Supply chain / ingredient management | Roadmap |
| Menu design screen | Roadmap |
| Customer review / reputation system | Roadmap |
| Queue psychology (arrival rejection probability) | Roadmap |
| Named save/load UX improvements | Roadmap |
| Achievement system | Roadmap |
| Speed buttons context label + day progress bar | Roadmap, Ivan |
| Notification / alert toast system | Roadmap, Priya |
| Hourly traffic heatmap | Roadmap |
| Seat utilization chart | Roadmap |
| Contextual tooltips (custom popovers, not browser titles) | Priya |
| Live P&L breakdown panel | Priya |

**Nice-to-have:**

| Item | Source |
|------|--------|
| Competition (rival restaurants) | Roadmap |
| Health/hygiene system | Roadmap |
| Seasonal pricing | Roadmap |
| Special event days (Songkran, Valentine's) | Roadmap |
| Keyboard shortcuts | Roadmap |
| Scenario challenges (preset mode) | Roadmap |

---

### Quality Gate Failures (needs rework)

No feature cluster has formally been run through the Advanced Review Panel before this session. Based on Ivan's review scores and Priya's audit findings, the following are in the danger zone and require immediate attention before being marked done:

| Area | Concern | Ivan Score | Risk |
|------|---------|-----------|------|
| Polish / first impression | Empty canvas on load, double "Financials" heading, raw "(?) " tooltip text | 3/10 (polish) | Overall game fails to communicate readiness to a player |
| Immersion | No audio, no time display, no staff sprites | 3/10 (immersion) | Emotional engagement at minimum viable level |
| Usability / Onboarding | No goals, no welcome, technical labels | 3/10 (usability) | New player exits before understanding the game |

These will be scored formally in quality-gates.md.

---

## Team Alignment Check

**Vision:** All teams are aligned on the Thai buffet simulation concept and the pixel-art aesthetic. No disputes on project direction.

**Visual direction:** Lena's Metro City palette and 16×16 tile scale are consistent. Amber/dark gray color scheme is confirmed good by both Ivan and Priya. Maya's Phaser implementation uses these assets correctly.

**Gameplay goals:** There is a significant gap between what the development team has built (a technically excellent simulation engine) and what the game communicates to a player (almost nothing). Ivan's review makes clear that the "fun to watch and interact with" goal is not yet achieved. The engine is ready. The emotional layer is not. All teams are intellectually aware of this gap — it is now a priority execution problem, not an alignment problem.

**Quality standard:** The target is 7+/10 on every feature before marking done. Ivan's overall score is 4/10. The quality gap is real and will require directed effort from Maya (UI polish, onboarding), Niran (win/lose condition hooks), and Dao (notification system, day progress bar). The standard has not been compromised — it simply has not been achieved yet for the player-facing layer.
