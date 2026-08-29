/**
 * groups.test.ts — Aran / QA agent
 *
 * Stress tests for group-aware seating (seating.ts) and leave-together
 * behaviour (eating.ts). These tests focus on group mechanics introduced
 * by Niran. Production code is never edited here.
 */

import { describe, it, expect, beforeEach } from "vitest";
import { createWorld } from "../world.js";
import { runSeatingSystem } from "../systems/seating.js";
import { runEatingSystem } from "../systems/eating.js";
import { PRESETS, SimSnapshotSchema } from "@buffet/shared";
import { buildSnapshot, runTick } from "../simulation.js";
import type { SimWorld } from "../world.js";
import type { CustomerAgent, SimConfig } from "@buffet/shared";

// ── Shared helpers ────────────────────────────────────────────────────────────

const { displayName: _dn, description: _desc, ...largeBuffetRaw } =
  PRESETS["large_buffet"]!;

/**
 * Minimal config for deterministic group tests.
 * customersPerDay/arrivalLambda both 0 → no auto-arrivals.
 * 6 tables × 4 seats = 24 total seats.
 * COLS=3 in seating.ts means tables 0,1,2 are row 0;
 *                                    tables 3,4,5 are row 1.
 * Adjacent pairs within the same row: (0,1), (1,2), (3,4), (4,5).
 */
const baseConfig: SimConfig = {
  ...largeBuffetRaw,
  tableCount: 6,
  maxSeats: 24, // 4 seats per table (24/6)
  customersPerDay: 0,
  arrivalLambda: 0,
  seed: 42,
};

function makeControlledWorld(): SimWorld {
  return createWorld(baseConfig);
}

/**
 * Insert a customer into the world directly (no PRNG arrivals needed).
 * Mirrors the helper in systems.test.ts.
 */
function insertCustomer(
  world: SimWorld,
  id: string,
  overrides: Partial<CustomerAgent> = {}
): void {
  world.customers.set(id, {
    id,
    position: { x: 10, y: 14 },
    state: "queuing",
    satisfaction: 80,
    loyaltyTier: "bronze",
    visitCount: 0,
    dwellTimeRemaining: 30,
    spendMultiplier: 1.0,
    tableId: null,
    groupId: null,
    ...overrides,
  });
  world.stats.totalArrivals++;
}

// ── 1. Group seating — happy path ─────────────────────────────────────────────

describe("Group seating — happy path", () => {
  it("all 3 members of a group are seated at the SAME table", () => {
    const world = makeControlledWorld();

    insertCustomer(world, "g1a", { groupId: "grp1" });
    insertCustomer(world, "g1b", { groupId: "grp1" });
    insertCustomer(world, "g1c", { groupId: "grp1" });

    runSeatingSystem(world);

    const g1a = world.customers.get("g1a")!;
    const g1b = world.customers.get("g1b")!;
    const g1c = world.customers.get("g1c")!;

    expect(g1a.state).toBe("seated");
    expect(g1b.state).toBe("seated");
    expect(g1c.state).toBe("seated");

    // All three must share the same tableId.
    expect(g1a.tableId).not.toBeNull();
    expect(g1a.tableId).toBe(g1b.tableId);
    expect(g1b.tableId).toBe(g1c.tableId);
  });

  it("all 3 group members have a tableId set after seating", () => {
    const world = makeControlledWorld();
    insertCustomer(world, "g2a", { groupId: "grp2" });
    insertCustomer(world, "g2b", { groupId: "grp2" });
    insertCustomer(world, "g2c", { groupId: "grp2" });

    runSeatingSystem(world);

    for (const id of ["g2a", "g2b", "g2c"]) {
      const c = world.customers.get(id)!;
      expect(c.tableId).not.toBeNull();
    }
  });

  it("seated group appears in that table's occupants list", () => {
    const world = makeControlledWorld();
    insertCustomer(world, "g3a", { groupId: "grp3" });
    insertCustomer(world, "g3b", { groupId: "grp3" });

    runSeatingSystem(world);

    const tableId = world.customers.get("g3a")!.tableId!;
    const table = world.tables.find((t) => t.id === tableId)!;
    expect(table.occupants).toContain("g3a");
    expect(table.occupants).toContain("g3b");
  });
});

// ── 2. Group stays in queue if no large-enough single table AND no adjacent pair ──

describe("Group seating — group stays in queue when no table can fit them", () => {
  it("group of 4 stays queuing when all tables have capacity 2 and no adjacent pair is empty", () => {
    const world = makeControlledWorld();

    // Force all tables to capacity 2 and mark them as occupied to block adjacent pair.
    for (const table of world.tables) {
      table.capacity = 2;
      table.occupants = ["dummy1", "dummy2"]; // full tables, no adjacents free
    }

    insertCustomer(world, "g4a", { groupId: "grpX" });
    insertCustomer(world, "g4b", { groupId: "grpX" });
    insertCustomer(world, "g4c", { groupId: "grpX" });
    insertCustomer(world, "g4d", { groupId: "grpX" });

    // Also set satisfaction high enough to avoid leaving-queue path.
    for (const id of ["g4a", "g4b", "g4c", "g4d"]) {
      world.customers.get(id)!.satisfaction = 99;
    }

    runSeatingSystem(world);

    // All 4 must still be queuing — no valid placement exists.
    for (const id of ["g4a", "g4b", "g4c", "g4d"]) {
      const c = world.customers.get(id)!;
      expect(c.state).toBe("queuing");
    }
  });

  it("partial seating never occurs — zero or all members are seated", () => {
    const world = makeControlledWorld();

    // Only one table has enough capacity but only capacity 2.
    for (const table of world.tables) {
      table.capacity = 2;
      table.occupants = ["phantom1", "phantom2"]; // block all
    }
    // Free up only table index 0 but only partially (1 seat left).
    world.tables[0]!.occupants = ["phantom1"];

    insertCustomer(world, "p1", { groupId: "grpPartial", satisfaction: 99 });
    insertCustomer(world, "p2", { groupId: "grpPartial", satisfaction: 99 });
    insertCustomer(world, "p3", { groupId: "grpPartial", satisfaction: 99 });

    runSeatingSystem(world);

    const states = ["p1", "p2", "p3"].map(
      (id) => world.customers.get(id)!.state
    );
    const seatedCount = states.filter((s) => s === "seated").length;
    // Either all 3 are seated OR none are — never a partial seating.
    expect(seatedCount === 0 || seatedCount === 3).toBe(true);
  });
});

// ── 3. Large group uses 2 adjacent tables ─────────────────────────────────────

describe("Group seating — large group uses 2 adjacent tables", () => {
  /**
   * 6 tables (capacity 4) in a 3-col grid:
   *   row 0: t_0, t_1, t_2
   *   row 1: t_3, t_4, t_5
   * Adjacent pairs in same row: (t_0,t_1), (t_1,t_2), (t_3,t_4), (t_4,t_5).
   * A group of 6 can't fit in a single table of capacity 4.
   * Two adjacent empty tables (combined capacity 8) can fit them.
   */
  it("group of 6 is fully seated across 2 adjacent tables", () => {
    const world = makeControlledWorld(); // 6 tables, capacity 4

    const members = ["h1", "h2", "h3", "h4", "h5", "h6"];
    for (const id of members) {
      insertCustomer(world, id, { groupId: "bigGroup", satisfaction: 99 });
    }

    runSeatingSystem(world);

    for (const id of members) {
      const c = world.customers.get(id)!;
      expect(c.state).toBe("seated");
      expect(c.tableId).not.toBeNull();
    }

    // No member should still be queuing.
    const queuingCount = members.filter(
      (id) => world.customers.get(id)!.state === "queuing"
    ).length;
    expect(queuingCount).toBe(0);
  });

  it("all 6 share the same groupId", () => {
    const world = makeControlledWorld();
    const members = ["h1", "h2", "h3", "h4", "h5", "h6"];
    for (const id of members) {
      insertCustomer(world, id, { groupId: "bigGroup2", satisfaction: 99 });
    }
    runSeatingSystem(world);
    for (const id of members) {
      expect(world.customers.get(id)!.groupId).toBe("bigGroup2");
    }
  });

  it("members split across at most 2 distinct tables", () => {
    const world = makeControlledWorld();
    const members = ["h1", "h2", "h3", "h4", "h5", "h6"];
    for (const id of members) {
      insertCustomer(world, id, { groupId: "bigGroup3", satisfaction: 99 });
    }
    runSeatingSystem(world);

    const tableIds = new Set(
      members.map((id) => world.customers.get(id)!.tableId)
    );
    // Group should occupy exactly 1 or 2 tables.
    expect(tableIds.size).toBeLessThanOrEqual(2);
    expect(tableIds.size).toBeGreaterThanOrEqual(1);
  });
});

// ── 4. Solos don't mix with groups ───────────────────────────────────────────

describe("Solos don't mix with groups", () => {
  it("solos are not seated at a table occupied by a group", () => {
    const world = makeControlledWorld(); // 6 tables, capacity 4

    // Seat a group of 2 at the first available table (will go to t_0).
    insertCustomer(world, "ga", { groupId: "occupiedGrp", satisfaction: 99 });
    insertCustomer(world, "gb", { groupId: "occupiedGrp", satisfaction: 99 });
    runSeatingSystem(world);

    const groupTableId = world.customers.get("ga")!.tableId!;

    // Now add 2 solos and run seating again.
    insertCustomer(world, "solo1", { groupId: null, satisfaction: 99 });
    insertCustomer(world, "solo2", { groupId: null, satisfaction: 99 });
    runSeatingSystem(world);

    // Solos must not sit at the group's table.
    const solo1TableId = world.customers.get("solo1")!.tableId;
    const solo2TableId = world.customers.get("solo2")!.tableId;

    if (solo1TableId !== null) {
      expect(solo1TableId).not.toBe(groupTableId);
    }
    if (solo2TableId !== null) {
      expect(solo2TableId).not.toBe(groupTableId);
    }
  });

  it("solos remain queuing when only group-occupied tables have free seats", () => {
    const world = makeControlledWorld();

    // Fill tables 0,1,2,3,4 with groups (2 members each, capacity 4 → 2 seats free).
    for (let i = 0; i < 5; i++) {
      const gid = `grpFill${i}`;
      insertCustomer(world, `gf${i}a`, { groupId: gid, satisfaction: 99 });
      insertCustomer(world, `gf${i}b`, { groupId: gid, satisfaction: 99 });
    }
    runSeatingSystem(world);

    // Verify groups are seated (takes up tables 0-4).
    const seatedGroupCount = [...world.customers.values()].filter(
      (c) => c.state === "seated" && c.groupId !== null
    ).length;
    expect(seatedGroupCount).toBe(10);

    // Add solos — only table 5 (index 5) is empty.
    // All other tables have group members, so solos can only go to table 5.
    insertCustomer(world, "lonelyS1", { groupId: null, satisfaction: 99 });
    insertCustomer(world, "lonelyS2", { groupId: null, satisfaction: 99 });
    insertCustomer(world, "lonelyS3", { groupId: null, satisfaction: 99 });
    insertCustomer(world, "lonelyS4", { groupId: null, satisfaction: 99 });
    insertCustomer(world, "lonelyS5", { groupId: null, satisfaction: 99 });

    runSeatingSystem(world);

    // None of the solos should be at any group-occupied table.
    for (let i = 0; i < 5; i++) {
      const gid = `grpFill${i}`;
      const groupTableId = world.customers.get(`gf${i}a`)!.tableId!;
      for (const soloId of [
        "lonelyS1", "lonelyS2", "lonelyS3", "lonelyS4", "lonelyS5",
      ]) {
        const soloTableId = world.customers.get(soloId)!.tableId;
        if (soloTableId !== null) {
          expect(soloTableId).not.toBe(groupTableId);
        }
      }
    }
  });

  it("group table check only examines the first occupant (potential bug flag)", () => {
    /**
     * BUG PROBE: The seating.ts solo check reads:
     *   const firstOccupant = customers.get(t.occupants[0]!)
     *   if (firstOccupant && firstOccupant.groupId !== null) return false;
     *
     * This only checks the FIRST occupant, not ALL occupants.  If a table's
     * first occupant is a solo (groupId: null) but a later occupant is a group
     * member, a second solo could be placed at that table alongside the group
     * member — this would violate the "solos may not sit at tables with group
     * members" invariant.
     *
     * This test probes for the bug by constructing exactly that scenario.
     */
    const world = makeControlledWorld();

    // Manually craft a table where occupants[0] is a solo and occupants[1] is a group member.
    const table = world.tables[0]!;

    // Insert a solo already seated at t_0.
    insertCustomer(world, "soloAlreadySeated", {
      groupId: null,
      state: "eating",
      tableId: table.id,
      satisfaction: 99,
    });
    table.occupants.push("soloAlreadySeated");

    // Insert a group member already seated at t_0 (occupants[1]).
    insertCustomer(world, "groupMemberSeated", {
      groupId: "hiddenGroup",
      state: "eating",
      tableId: table.id,
      satisfaction: 99,
    });
    table.occupants.push("groupMemberSeated");

    // Two remaining seats exist. Add a new solo queuing.
    insertCustomer(world, "newSolo", { groupId: null, satisfaction: 99 });

    runSeatingSystem(world);

    const newSolo = world.customers.get("newSolo")!;
    if (newSolo.state === "seated") {
      // If the solo was seated, it must NOT be at t_0 (which has a group member).
      // If it IS at t_0, the bug is confirmed.
      const isAtMixedTable = newSolo.tableId === table.id;
      if (isAtMixedTable) {
        // Document the bug — the assertion below WILL fail if the bug exists.
        expect(isAtMixedTable).toBe(false);
      }
    }
  });
});

// ── 5. Leave-together — group waits for slowest member ───────────────────────

describe("Leave-together — group waits for slowest member", () => {
  /**
   * Helper: seat a group at a table by directly mutating world state.
   */
  function seatGroupDirectly(
    world: SimWorld,
    ids: string[],
    groupId: string
  ): void {
    const table = world.tables.find((t) => t.occupants.length === 0)!;
    for (const id of ids) {
      const c = world.customers.get(id)!;
      c.state = "eating";
      c.tableId = table.id;
      table.occupants.push(id);
    }
  }

  it("member A (dwell=0) does NOT transition to leaving while member B (dwell=5) is eating", () => {
    const world = makeControlledWorld();

    insertCustomer(world, "grpA1", { groupId: "togGrp", satisfaction: 80 });
    insertCustomer(world, "grpA2", { groupId: "togGrp", satisfaction: 80 });

    seatGroupDirectly(world, ["grpA1", "grpA2"], "togGrp");

    world.customers.get("grpA1")!.dwellTimeRemaining = 0;
    world.customers.get("grpA2")!.dwellTimeRemaining = 5;

    runEatingSystem(world);

    const a1 = world.customers.get("grpA1")!;
    const a2 = world.customers.get("grpA2")!;

    // A1 wants to leave but must wait for A2 → still "eating".
    expect(a1.state).toBe("eating");
    // A2 still eating.
    expect(a2.state).toBe("eating");
  });

  it("group with a still-seated member does not depart early", () => {
    const world = makeControlledWorld();

    insertCustomer(world, "late1", { groupId: "lateGrp", satisfaction: 80 });
    insertCustomer(world, "late2", { groupId: "lateGrp", satisfaction: 80 });

    // late1 is eating, late2 is seated (hasn't started eating yet).
    const table = world.tables[0]!;
    const c1 = world.customers.get("late1")!;
    c1.state = "eating";
    c1.tableId = table.id;
    c1.dwellTimeRemaining = 0;
    table.occupants.push("late1");

    const c2 = world.customers.get("late2")!;
    c2.state = "seated";
    c2.tableId = table.id;
    c2.dwellTimeRemaining = 0;
    table.occupants.push("late2");

    runEatingSystem(world);

    // late1 should NOT leave because late2 is still "seated" (blocks group).
    expect(world.customers.get("late1")!.state).toBe("eating");
    // late2 transitions seated → eating inside runEatingSystem.
    expect(world.customers.get("late2")!.state).toBe("eating");
  });
});

// ── 6. Leave-together — whole group departs together ─────────────────────────

describe("Leave-together — whole group departs together", () => {
  it("both members transition to leaving when both have dwell=0", () => {
    const world = makeControlledWorld();

    insertCustomer(world, "dep1", { groupId: "depGrp", satisfaction: 80 });
    insertCustomer(world, "dep2", { groupId: "depGrp", satisfaction: 80 });

    const table = world.tables[0]!;
    for (const id of ["dep1", "dep2"]) {
      const c = world.customers.get(id)!;
      c.state = "eating";
      c.tableId = table.id;
      c.dwellTimeRemaining = 1; // will hit 0 after the tick's decrement
      table.occupants.push(id);
    }

    runEatingSystem(world);

    expect(world.customers.get("dep1")!.state).toBe("leaving");
    expect(world.customers.get("dep2")!.state).toBe("leaving");
  });

  it("group of 3 all transition to leaving simultaneously when all dwell=0", () => {
    const world = makeControlledWorld();

    const ids = ["trio1", "trio2", "trio3"];
    for (const id of ids) {
      insertCustomer(world, id, { groupId: "trioGrp", satisfaction: 80 });
    }

    const table = world.tables[0]!;
    for (const id of ids) {
      const c = world.customers.get(id)!;
      c.state = "eating";
      c.tableId = table.id;
      c.dwellTimeRemaining = 1;
      table.occupants.push(id);
    }

    runEatingSystem(world);

    for (const id of ids) {
      expect(world.customers.get(id)!.state).toBe("leaving");
    }
  });
});

// ── 7. Solo departs independently ────────────────────────────────────────────

describe("Solo departs independently", () => {
  it("solo with dwell=0 transitions to leaving immediately", () => {
    const world = makeControlledWorld();

    insertCustomer(world, "soloLeave", { groupId: null, satisfaction: 80 });
    const table = world.tables[0]!;
    const c = world.customers.get("soloLeave")!;
    c.state = "eating";
    c.tableId = table.id;
    c.dwellTimeRemaining = 1; // becomes 0 after tick
    table.occupants.push("soloLeave");

    runEatingSystem(world);

    expect(world.customers.get("soloLeave")!.state).toBe("leaving");
  });

  it("solo does not wait for any other customer to leave", () => {
    const world = makeControlledWorld();

    // Solo and a separate group at different tables.
    insertCustomer(world, "indy", { groupId: null, satisfaction: 80 });
    insertCustomer(world, "grpStill1", { groupId: "stillGrp", satisfaction: 80 });
    insertCustomer(world, "grpStill2", { groupId: "stillGrp", satisfaction: 80 });

    const tableA = world.tables[0]!;
    const tableB = world.tables[1]!;

    const indy = world.customers.get("indy")!;
    indy.state = "eating";
    indy.tableId = tableA.id;
    indy.dwellTimeRemaining = 1;
    tableA.occupants.push("indy");

    for (const id of ["grpStill1", "grpStill2"]) {
      const c = world.customers.get(id)!;
      c.state = "eating";
      c.tableId = tableB.id;
      c.dwellTimeRemaining = 20; // still eating
      tableB.occupants.push(id);
    }

    runEatingSystem(world);

    // Solo should have left.
    expect(world.customers.get("indy")!.state).toBe("leaving");
    // Group members should still be eating.
    expect(world.customers.get("grpStill1")!.state).toBe("eating");
    expect(world.customers.get("grpStill2")!.state).toBe("eating");
  });
});

// ── 8. Edge case — only solos queuing (no groups) ────────────────────────────

describe("Edge case — no queuing groups", () => {
  it("seating tick does not crash when only solos are queuing", () => {
    const world = makeControlledWorld();

    for (let i = 0; i < 5; i++) {
      insertCustomer(world, `soloOnly${i}`, { groupId: null });
    }

    // Must not throw.
    expect(() => runSeatingSystem(world)).not.toThrow();
  });

  it("solos are seated normally when no groups are present", () => {
    const world = makeControlledWorld();

    for (let i = 0; i < 4; i++) {
      insertCustomer(world, `normalSolo${i}`, { groupId: null });
    }

    runSeatingSystem(world);

    let seatedCount = 0;
    for (let i = 0; i < 4; i++) {
      const c = world.customers.get(`normalSolo${i}`)!;
      if (c.state === "seated") seatedCount++;
    }

    expect(seatedCount).toBeGreaterThan(0);
  });
});

// ── 9. Stress test — 50 customers, mixed groups ───────────────────────────────

describe("Stress test — 50 customers, mixed groups", () => {
  it("no table has both solo and group occupants after 20 seating ticks", () => {
    // Larger world so everyone can be seated.
    const stressConfig: SimConfig = {
      ...largeBuffetRaw,
      tableCount: 20,
      maxSeats: 160, // 8 seats per table
      customersPerDay: 0,
      arrivalLambda: 0,
      seed: 77,
    };
    const world = createWorld(stressConfig);

    // 10 groups of 3 = 30 customers.
    for (let g = 0; g < 10; g++) {
      const gid = `stressGrp${g}`;
      for (let m = 0; m < 3; m++) {
        insertCustomer(world, `sg${g}_m${m}`, { groupId: gid, satisfaction: 95 });
      }
    }

    // 20 solos.
    for (let s = 0; s < 20; s++) {
      insertCustomer(world, `stressSolo${s}`, { groupId: null, satisfaction: 95 });
    }

    // Run 20 seating ticks.
    for (let t = 0; t < 20; t++) {
      runSeatingSystem(world);
    }

    // Validate: no table has both solo and group occupants.
    for (const table of world.tables) {
      if (table.occupants.length === 0) continue;

      const occupantAgents = table.occupants
        .map((id) => world.customers.get(id))
        .filter((c): c is CustomerAgent => c !== undefined);

      const hasGroup = occupantAgents.some((c) => c.groupId !== null);
      const hasSolo = occupantAgents.some((c) => c.groupId === null);

      expect(hasGroup && hasSolo).toBe(false);
    }
  });

  it("all seated customers at same table share the same groupId (or all null)", () => {
    const stressConfig: SimConfig = {
      ...largeBuffetRaw,
      tableCount: 20,
      maxSeats: 160,
      customersPerDay: 0,
      arrivalLambda: 0,
      seed: 78,
    };
    const world = createWorld(stressConfig);

    for (let g = 0; g < 10; g++) {
      const gid = `stressGrp${g}`;
      for (let m = 0; m < 3; m++) {
        insertCustomer(world, `sg${g}_m${m}`, { groupId: gid, satisfaction: 95 });
      }
    }
    for (let s = 0; s < 20; s++) {
      insertCustomer(world, `stressSolo${s}`, { groupId: null, satisfaction: 95 });
    }

    for (let t = 0; t < 20; t++) {
      runSeatingSystem(world);
    }

    for (const table of world.tables) {
      if (table.occupants.length === 0) continue;

      const occupantAgents = table.occupants
        .map((id) => world.customers.get(id))
        .filter((c): c is CustomerAgent => c !== undefined);

      const groupIds = new Set(occupantAgents.map((c) => c.groupId));

      if (occupantAgents.every((c) => c.groupId === null)) {
        // All solos — valid.
        expect(groupIds.has(null)).toBe(true);
        expect(groupIds.size).toBe(1);
      } else {
        // All must share one non-null groupId.
        groupIds.delete(null);
        expect(groupIds.size).toBe(1);
      }
    }
  });

  it("tables do not exceed seat capacity during stress", () => {
    const stressConfig: SimConfig = {
      ...largeBuffetRaw,
      tableCount: 20,
      maxSeats: 160,
      customersPerDay: 0,
      arrivalLambda: 0,
      seed: 79,
    };
    const world = createWorld(stressConfig);

    for (let g = 0; g < 10; g++) {
      const gid = `stressGrp${g}`;
      for (let m = 0; m < 3; m++) {
        insertCustomer(world, `sg${g}_m${m}`, { groupId: gid, satisfaction: 95 });
      }
    }
    for (let s = 0; s < 20; s++) {
      insertCustomer(world, `stressSolo${s}`, { groupId: null, satisfaction: 95 });
    }

    for (let t = 0; t < 20; t++) {
      runSeatingSystem(world);
    }

    for (const table of world.tables) {
      expect(table.occupants.length).toBeLessThanOrEqual(table.capacity);
    }
  });
});

// ── 10. Simulation instability test ──────────────────────────────────────────

describe("Simulation instability test — 500 ticks with groups", () => {
  const stableConfig: SimConfig = {
    ...largeBuffetRaw,
    tableCount: 6,
    maxSeats: 24,
    customersPerDay: 0,
    arrivalLambda: 0,
    seed: 42,
  };

  it("500 ticks with manually inserted groups never throw", () => {
    const world = createWorld(stableConfig);

    // Insert a mix of groups and solos before tick loop.
    for (let g = 0; g < 3; g++) {
      const gid = `persistGrp${g}`;
      for (let m = 0; m < 3; m++) {
        insertCustomer(world, `pg${g}_m${m}`, {
          groupId: gid,
          satisfaction: 90,
          dwellTimeRemaining: 200,
        });
      }
    }
    for (let s = 0; s < 5; s++) {
      insertCustomer(world, `persistSolo${s}`, {
        groupId: null,
        satisfaction: 90,
        dwellTimeRemaining: 200,
      });
    }

    expect(() => {
      for (let t = 0; t < 500; t++) {
        runTick(world);
      }
    }).not.toThrow();
  });

  it("snapshot is valid every 50 ticks during 500-tick run", () => {
    const world = createWorld({ ...largeBuffetRaw, seed: 43 });

    for (let t = 0; t < 500; t++) {
      runTick(world);
      if (t % 50 === 0) {
        const snap = buildSnapshot(world);
        expect(() => SimSnapshotSchema.parse(snap)).not.toThrow();
      }
    }
  });

  it("financial margin stays in [-200%, +200%] range (never NaN or Infinity)", () => {
    const world = createWorld({ ...largeBuffetRaw, seed: 44, customersPerDay: 50 });

    for (let t = 0; t < 500; t++) {
      runTick(world);
      if (t % 50 === 0) {
        const snap = buildSnapshot(world);
        const m = snap.financial.marginPct;
        expect(isNaN(m)).toBe(false);
        expect(isFinite(m)).toBe(true);
        expect(m).toBeGreaterThanOrEqual(-200);
        expect(m).toBeLessThanOrEqual(200);
      }
    }
  });
});

// ── 11. Bug probe: solo-exclusion checks only first occupant ─────────────────

describe("Bug probe — solo exclusion only checks first occupant", () => {
  /**
   * This test deliberately constructs a scenario that exposes the incomplete
   * solo-exclusion check in seating.ts lines 117-119:
   *
   *   if (t.occupants.length > 0) {
   *     const firstOccupant = customers.get(t.occupants[0]!);
   *     if (firstOccupant && firstOccupant.groupId !== null) return false;
   *   }
   *
   * The code only checks occupants[0]. If a solo is occupants[0] but
   * occupants[1] is a group member, an additional solo will be placed next to
   * the group member — violating the invariant.
   */
  it("solo is not seated at a table where any occupant is a group member", () => {
    const world = makeControlledWorld();
    const table = world.tables[0]!;

    // occupants[0] → solo (groupId: null)
    insertCustomer(world, "soloFirst", {
      groupId: null,
      state: "eating",
      tableId: table.id,
      satisfaction: 99,
    });
    table.occupants.push("soloFirst");

    // occupants[1] → group member — this is what the bug MISSES
    insertCustomer(world, "groupSecond", {
      groupId: "sneakyGroup",
      state: "eating",
      tableId: table.id,
      satisfaction: 99,
    });
    table.occupants.push("groupSecond");

    // 2 free seats remain. A new solo queuing.
    insertCustomer(world, "newSoloProbe", { groupId: null, satisfaction: 99 });
    runSeatingSystem(world);

    const probed = world.customers.get("newSoloProbe")!;
    if (probed.state === "seated") {
      // Must NOT have been seated at the mixed table.
      expect(probed.tableId).not.toBe(table.id);
    }
  });
});

// ── 12. Group integrity across full runTick pipeline ─────────────────────────

describe("Group integrity across full runTick pipeline", () => {
  it("group members always have the same tableId while seated/eating", () => {
    const config: SimConfig = {
      ...largeBuffetRaw,
      tableCount: 10,
      maxSeats: 40,
      customersPerDay: 0,
      arrivalLambda: 0,
      seed: 55,
    };
    const world = createWorld(config);

    // Insert 4 groups of 3.
    for (let g = 0; g < 4; g++) {
      const gid = `intGrp${g}`;
      for (let m = 0; m < 3; m++) {
        insertCustomer(world, `ig${g}_m${m}`, {
          groupId: gid,
          satisfaction: 90,
          dwellTimeRemaining: 100,
        });
      }
    }

    // Run 30 ticks through the full pipeline.
    for (let t = 0; t < 30; t++) {
      runTick(world);

      // After each tick, every active group member (seated or eating) at the same
      // group must share the same tableId.
      const groupMap = new Map<string, Set<string | null>>();
      for (const c of world.customers.values()) {
        if (
          c.groupId !== null &&
          (c.state === "seated" || c.state === "eating")
        ) {
          const tableIds = groupMap.get(c.groupId) ?? new Set();
          tableIds.add(c.tableId);
          groupMap.set(c.groupId, tableIds);
        }
      }

      for (const [gid, tableIds] of groupMap) {
        // A group using 2 tables is allowed (large group), so max 2 tableIds.
        expect(tableIds.size).toBeLessThanOrEqual(2);
      }
    }
  });
});
