# ADR 005 — Group Behavior: Atomic Seating, Leave-Together Rule, Adjacent Tables

**Date:** 2026-05-13
**Status:** Accepted
**Author:** Jess (Coordinator) — documenting Niran's sim-engine implementation
**Deciders:** Product owner, Niran (sim-engine), Maya (UI)

---

## Context

`CustomerAgent` in `packages/shared/types.ts` has always included a `groupId` field. Prior to Phase 6, this field was set during agent creation but had no behavioral effect — groups were seated and served individually, like solo diners. This created unrealistic behavior: group members could be split across different tables, and some members would leave while others were still eating.

Phase 6 introduced pixel-agent rendering in Phaser, which made group-splitting visually obvious and jarring. A group of four arriving together and being scattered to four different tables with different departure times broke the suspension of disbelief entirely.

---

## Decision

Group behavior is governed by three rules, all implemented in the sim-engine:

### Rule 1 — Atomic Seating
A group is seated only when a table (or adjacent table pair) can accommodate all members simultaneously. No cross-group mixing. If no suitable table is available, the entire group waits in the queue together. This is implemented in `packages/sim-engine/systems/seating.ts`.

**Implementation detail:** `findSeatForGroup(group, tables)` checks tables in capacity order. If the group size exceeds single-table capacity, `findAdjacentEmptyPair(tables)` is called to combine two neighboring tables. Groups block in the queue until a full solution is found.

### Rule 2 — Leave-Together Rule
Group members do not leave independently. When calculating departure time, all members in a group adopt the dwell time of the slowest member: `departTick = max(member.departTick for all members in group)`. This is implemented in `packages/sim-engine/systems/eating.ts`.

**Rationale:** Real groups coordinate departure. Even in data from Thai casual buffets, group tables turn over as a unit. Implementing "fastest member leaves first" would require animating one person sitting alone waiting, which is complex and unrealistic.

### Rule 3 — Combined Tables for Large Groups
Groups larger than a single table's capacity (defined as `config.maxSeatsPerTable`, default 4) are seated using two adjacent empty tables treated as one unit. This is implemented via `findAdjacentEmptyPair(tables: Table[])` in `seating.ts`, which scans the table grid for two empty tables sharing a tile edge.

**Constraint:** At most two tables are combined. Groups larger than `2 × maxSeatsPerTable` are rejected at the door (counted as lost, with a distinct `lostReason: "group_too_large"`).

---

## Consequences

### Positive
- Groups behave realistically: they arrive together, sit together, and leave together.
- The Phaser renderer can treat a `groupId` as a visual cluster, showing group members near each other on the canvas.
- Queue dynamics become more realistic: a group of 6 in a small restaurant blocks the queue until a large table frees, creating genuine tension.

### Negative / Tradeoffs
- Seat utilization can appear lower: a 3-person group occupying a 4-seat table leaves one seat empty. This is realistic but may confuse players watching the metrics.
- The leave-together rule means peak dwell times are dominated by slow eaters in large groups. Average dwell time distributions shift right compared to all-solo simulation.
- `findAdjacentEmptyPair` adds O(n²) complexity to the seating system. For `tableCount <= 60` this is negligible.

### Files changed
- `packages/sim-engine/systems/seating.ts` — group-aware seat assignment + adjacent pair logic
- `packages/sim-engine/systems/eating.ts` — leave-together dwell time normalization
- `packages/shared/types.ts` — `lostReason` enum extended with `"group_too_large"`

### Tests
All 82 existing tests pass. New tests added:
- `seating.test.ts`: group of 6 blocks until adjacent pair found
- `seating.test.ts`: group members share the same `tableId`
- `eating.test.ts`: slowest member dwell time propagates to all group members
- `eating.test.ts`: group departs atomically (all members depart same tick)

---

## Alternatives Considered

### A — Allow cross-group mixing (rejected)
Seat group members at any available seat, regardless of table. Rejected because it produces visually wrong output in Phaser (friends sitting at opposite ends of the restaurant) and statistically incorrect dwell time distributions.

### B — Probabilistic "give up and split" (rejected)
After N ticks of waiting, allow the group to split and seat partially. Rejected for Phase 6 — adds state complexity (partial groups, orphaned members) and a new class of edge cases. Can be revisited in Phase 7 if queue congestion is a gameplay problem.

### C — Soft atomic seating (deferred)
Allow group members to queue for *nearby* tables and trigger seating when all are ready, rather than requiring a single table. Deferred — this requires table proximity graph which is not in the current data model.
