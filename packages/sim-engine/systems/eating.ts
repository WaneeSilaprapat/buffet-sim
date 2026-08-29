import type { SimWorld } from "../world.js";

// Average ticks between food lane visits per customer (probabilistic).
const FOOD_VISIT_PROB = 1 / 10;

export function runEatingSystem(world: SimWorld): void {
  const { config, customers, foodLanes, prng, stats, assignedDwell } = world;
  const laneIds = Array.from(foodLanes.keys());

  // Record who was seated at tick entry BEFORE transitioning them to eating.
  // This snapshot is used in Phase 2 to treat freshly-seated members as not
  // yet ready to leave (they haven't eaten a single tick yet).
  const wasSeatedAtEntry = new Set<string>();
  for (const customer of customers.values()) {
    if (customer.state === "seated") {
      wasSeatedAtEntry.add(customer.id);
      customer.state = "eating";
    }
  }

  // ── Phase 1: determine who WANTS to leave ────────────────────────────────

  const wantsToLeave = new Set<string>();

  for (const customer of customers.values()) {
    if (customer.state !== "eating") continue;

    // Tick down dwell time (clamp at 0 so it never goes negative — group members
    // may linger in "eating" while waiting for the rest of their group).
    customer.dwellTimeRemaining = Math.max(0, customer.dwellTimeRemaining - 1);

    // Probabilistic food lane visit this tick.
    if (laneIds.length > 0 && prng() < FOOD_VISIT_PROB) {
      const laneId = laneIds[Math.floor(prng() * laneIds.length)] as string;
      const lane = foodLanes.get(laneId);
      if (lane) {
        if (lane.stock > 0) {
          lane.stock = Math.max(0, lane.stock - 1);
          lane.visitCount++;
          customer.satisfaction = Math.min(
            100,
            customer.satisfaction + config.satisfactionGainPerFoodVisit
          );
        } else {
          customer.satisfaction -= config.satisfactionLossOnEmptyLane;
        }
      }
    }

    // Mark as wanting to leave when dwell expires or satisfaction collapses.
    if (customer.dwellTimeRemaining <= 0 || customer.satisfaction < 30) {
      wantsToLeave.add(customer.id);
    }
  }

  // ── Phase 2: apply leave-together rule ───────────────────────────────────
  // Pre-compute group readiness: all eating (or seated) members must want to leave.

  const groupAllReady = new Map<string, boolean>();
  const toLeave: string[] = [];

  for (const id of wantsToLeave) {
    const c = customers.get(id);
    if (!c) continue;

    if (c.groupId === null) {
      // Solo: leave immediately
      toLeave.push(id);
    } else {
      if (!groupAllReady.has(c.groupId)) {
        // All eating-or-freshly-seated members of the group must want to leave.
        // Members in wasSeatedAtEntry only just arrived this tick — they are
        // never ready to leave on the same tick they sat down.
        const members = [...customers.values()].filter(
          (m) =>
            m.groupId === c.groupId &&
            (m.state === "eating" || wasSeatedAtEntry.has(m.id))
        );
        const allReady = members.every(
          (m) => !wasSeatedAtEntry.has(m.id) && wantsToLeave.has(m.id)
        );
        groupAllReady.set(c.groupId, allReady);
      }
      if (groupAllReady.get(c.groupId)) {
        toLeave.push(id);
      }
    }
  }

  // ── Apply departures ──────────────────────────────────────────────────────

  for (const id of toLeave) {
    const c = customers.get(id);
    if (!c) continue;
    // Measure dwell against THIS customer's sampled dwell, not the config median,
    // so avgDwellTicks reflects the real LogNormal distribution. Fall back to the
    // config median only if the sampled value is unavailable (e.g. injected in tests).
    const sampledDwell = assignedDwell.get(id) ?? config.avgDwellTimeTicks;
    const dwellUsed = sampledDwell - c.dwellTimeRemaining;
    stats.totalDwellTicksUsed += Math.max(0, dwellUsed);
    if (c.satisfaction < 30) stats.totalCustomersLost++;
    c.state = "leaving";
  }
}
