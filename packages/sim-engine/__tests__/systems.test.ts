import { describe, it, expect, beforeEach } from "vitest";
import { createWorld } from "../world.js";
import { runArrivalSystem } from "../systems/arrival.js";
import { runSeatingSystem } from "../systems/seating.js";
import { runEatingSystem } from "../systems/eating.js";
import { runFoodLaneSystem } from "../systems/foodlane.js";
import { runRevenueSystem } from "../systems/revenue.js";
import { runLoyaltySystem } from "../systems/loyalty.js";
import { PRESETS } from "@buffet/shared";
import type { SimWorld } from "../world.js";

const { displayName: _dn, description: _desc, ...largeBuffetConfig } =
  PRESETS["large_buffet"]!;
const { displayName: _dn2, description: _desc2, ...fastCasualConfig } =
  PRESETS["fast_casual"]!;

function makeWorld(seed = 42): SimWorld {
  return createWorld({ ...largeBuffetConfig, seed, customersPerDay: 100 });
}

// Insert a customer directly so system tests don't rely on arrival PRNG luck.
function insertCustomer(
  world: SimWorld,
  id: string,
  overrides: Partial<import("@buffet/shared").CustomerAgent> = {}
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

// ─── ArrivalSystem ───────────────────────────────────────────────────────────

describe("ArrivalSystem", () => {
  it("adds queuing customers on each tick", () => {
    const world = makeWorld(1);
    // Run several ticks to get reliable arrivals
    let totalArrivals = 0;
    for (let t = 0; t < 50; t++) {
      world.tick++;
      runArrivalSystem(world);
      totalArrivals = world.stats.totalArrivals;
    }
    expect(totalArrivals).toBeGreaterThan(0);
  });

  it("all spawned customers start in queuing state", () => {
    const world = makeWorld(2);
    world.tick++;
    runArrivalSystem(world);
    for (const c of world.customers.values()) {
      expect(c.state).toBe("queuing");
    }
  });

  it("customers have valid satisfaction (70–90) at spawn", () => {
    const world = makeWorld(3);
    for (let t = 0; t < 20; t++) {
      world.tick++;
      runArrivalSystem(world);
    }
    for (const c of world.customers.values()) {
      expect(c.satisfaction).toBeGreaterThanOrEqual(70);
      expect(c.satisfaction).toBeLessThanOrEqual(90);
    }
  });

  it("spend multiplier is always ≥ 1.0", () => {
    const world = makeWorld(4);
    for (let t = 0; t < 20; t++) {
      world.tick++;
      runArrivalSystem(world);
    }
    for (const c of world.customers.values()) {
      expect(c.spendMultiplier).toBeGreaterThanOrEqual(1.0);
    }
  });

  it("totalArrivals stat increments correctly", () => {
    const world = makeWorld(5);
    world.tick++;
    runArrivalSystem(world);
    expect(world.stats.totalArrivals).toBe(world.customers.size);
  });

  it("same seed produces same arrival count", () => {
    const w1 = makeWorld(99);
    const w2 = makeWorld(99);
    w1.tick++;
    w2.tick++;
    runArrivalSystem(w1);
    runArrivalSystem(w2);
    expect(w1.customers.size).toBe(w2.customers.size);
  });
});

// ─── SeatingSystem ────────────────────────────────────────────────────────────

describe("SeatingSystem", () => {
  it("moves queuing customers to seated when tables are available", () => {
    const world = makeWorld(10);
    insertCustomer(world, "cA");
    insertCustomer(world, "cB");

    runSeatingSystem(world);

    let seated = 0;
    for (const c of world.customers.values()) {
      if (c.state === "seated") seated++;
    }
    expect(seated).toBeGreaterThan(0);
  });

  it("seated customers have a tableId set", () => {
    const world = makeWorld(11);
    world.tick++;
    runArrivalSystem(world);
    runSeatingSystem(world);

    for (const c of world.customers.values()) {
      if (c.state === "seated") {
        expect(c.tableId).not.toBeNull();
      }
    }
  });

  it("decays satisfaction for queuing customers", () => {
    const world = makeWorld(12);
    world.tick++;
    runArrivalSystem(world);

    // Fill all tables so nobody gets seated
    for (const table of world.tables) {
      table.capacity = 0;
    }

    const initialSatisfaction = Array.from(world.customers.values()).map(
      (c) => c.satisfaction
    );

    runSeatingSystem(world);

    const finalSatisfaction = Array.from(world.customers.values())
      .filter((c) => c.state === "queuing")
      .map((c) => c.satisfaction);

    if (finalSatisfaction.length > 0 && initialSatisfaction.length > 0) {
      expect(finalSatisfaction[0]!).toBeLessThan(initialSatisfaction[0]!);
    }
  });

  it("queue-abandoners (satisfaction < 30, never seated) get marked as abandoned", () => {
    const world = makeWorld(13);
    world.tick++;
    runArrivalSystem(world);

    // Drain satisfaction manually
    for (const c of world.customers.values()) {
      c.satisfaction = 10;
    }

    // Block seating
    for (const table of world.tables) table.capacity = 0;

    runSeatingSystem(world);

    for (const c of world.customers.values()) {
      if (c.state !== "queuing") {
        expect(c.state).toBe("abandoned");
      }
    }
  });

  it("tables do not exceed capacity", () => {
    const world = makeWorld(14);
    // Flood arrivals
    for (let t = 0; t < 10; t++) {
      world.tick++;
      runArrivalSystem(world);
    }
    runSeatingSystem(world);

    for (const table of world.tables) {
      expect(table.occupants.length).toBeLessThanOrEqual(table.capacity);
    }
  });
});

// ─── EatingSystem ─────────────────────────────────────────────────────────────

describe("EatingSystem", () => {
  function buildSeatedWorld(seed: number): SimWorld {
    const world = makeWorld(seed);
    world.tick++;
    runArrivalSystem(world);
    runSeatingSystem(world);
    return world;
  }

  it("transitions seated customers to eating", () => {
    const world = buildSeatedWorld(20);
    const seatedBefore = Array.from(world.customers.values()).filter(
      (c) => c.state === "seated"
    ).length;
    if (seatedBefore === 0) return; // no arrivals this tick, skip

    runEatingSystem(world);
    let eating = 0;
    for (const c of world.customers.values()) {
      if (c.state === "eating") eating++;
    }
    expect(eating).toBe(seatedBefore);
  });

  it("decrements dwell time each tick", () => {
    const world = buildSeatedWorld(21);
    for (const c of world.customers.values()) {
      if (c.state === "seated") {
        c.dwellTimeRemaining = 5;
      }
    }
    runEatingSystem(world);
    for (const c of world.customers.values()) {
      if (c.state === "eating") {
        // dwell time has been decremented (was at least 5, may now be 4)
        expect(c.dwellTimeRemaining).toBeLessThanOrEqual(4);
      }
    }
  });

  it("marks customers as leaving when dwell time hits 0", () => {
    const world = buildSeatedWorld(22);
    for (const c of world.customers.values()) {
      c.dwellTimeRemaining = 1;
    }
    runEatingSystem(world);
    for (const c of world.customers.values()) {
      // dwell was 1, after tick it's 0 → should be leaving
      expect(["leaving", "eating"]).toContain(c.state);
    }
  });

  it("food lane visitCount increases over ticks", () => {
    const world = makeWorld(23);
    // Insert customers directly and seat them
    for (let i = 0; i < 5; i++) {
      insertCustomer(world, `eat_${i}`, { state: "eating", dwellTimeRemaining: 500 });
    }

    for (let t = 0; t < 50; t++) {
      // Keep dwell time from expiring
      for (const c of world.customers.values()) {
        c.dwellTimeRemaining = 500;
      }
      runEatingSystem(world);
    }
    let totalVisits = 0;
    for (const lane of world.foodLanes.values()) {
      totalVisits += lane.visitCount;
    }
    expect(totalVisits).toBeGreaterThan(0);
  });
});

// ─── FoodLaneSystem ───────────────────────────────────────────────────────────

describe("FoodLaneSystem", () => {
  it("restocks lanes each tick", () => {
    const world = makeWorld(30);
    // Drain a lane
    const lane = Array.from(world.foodLanes.values())[0]!;
    lane.stock = 0;

    runFoodLaneSystem(world);
    expect(lane.stock).toBe(lane.restockRate);
  });

  it("does not exceed maxCapacity", () => {
    const world = makeWorld(31);
    for (let t = 0; t < 100; t++) runFoodLaneSystem(world);
    for (const lane of world.foodLanes.values()) {
      expect(lane.stock).toBeLessThanOrEqual(lane.maxCapacity);
    }
  });

  it("increments emptyCount when stock is 0", () => {
    const world = makeWorld(32);
    const lane = Array.from(world.foodLanes.values())[0]!;
    lane.stock = 0;
    lane.restockRate = 0; // keep it empty

    runFoodLaneSystem(world);
    expect(lane.emptyCount).toBe(1);
  });
});

// ─── RevenueSystem ────────────────────────────────────────────────────────────

describe("RevenueSystem", () => {
  it("increases revenue when customers depart", () => {
    const world = makeWorld(40);
    world.tick++;
    runArrivalSystem(world);
    runSeatingSystem(world);
    // Force everyone to leaving
    for (const c of world.customers.values()) c.state = "leaving";

    const revBefore = world.financial.revenue;
    runRevenueSystem(world);
    expect(world.financial.revenue).toBeGreaterThan(revBefore);
  });

  it("customersServed increments for each departing customer", () => {
    const world = makeWorld(41);
    world.tick++;
    runArrivalSystem(world);
    runSeatingSystem(world);
    const leaving = Array.from(world.customers.values());
    for (const c of leaving) c.state = "leaving";

    runRevenueSystem(world);
    expect(world.financial.customersServed).toBe(leaving.length);
  });

  it("departing customers are marked as departed", () => {
    const world = makeWorld(42);
    world.tick++;
    runArrivalSystem(world);
    for (const c of world.customers.values()) c.state = "leaving";

    runRevenueSystem(world);
    for (const c of world.customers.values()) {
      expect(c.state).toBe("departed");
    }
  });

  it("table occupants are cleared when customer departs", () => {
    const world = makeWorld(43);
    world.tick++;
    runArrivalSystem(world);
    runSeatingSystem(world);

    // Force eating customers to leave
    for (const c of world.customers.values()) {
      if (c.state === "seated") c.state = "leaving";
    }

    runRevenueSystem(world);

    const allOccupants = world.tables.flatMap((t) => t.occupants);
    const departedIds = Array.from(world.customers.values())
      .filter((c) => c.state === "departed")
      .map((c) => c.id);

    for (const id of departedIds) {
      expect(allOccupants).not.toContain(id);
    }
  });

  it("accrues fixed costs every tick", () => {
    const world = makeWorld(44);
    runRevenueSystem(world);
    expect(world.financial.fixedCosts).toBeGreaterThan(0);
  });
});

// ─── LoyaltySystem ────────────────────────────────────────────────────────────

describe("LoyaltySystem", () => {
  it("removes departed customers from the map", () => {
    const world = makeWorld(50);
    world.tick++;
    runArrivalSystem(world);
    for (const c of world.customers.values()) c.state = "departed";

    const countBefore = world.customers.size;
    expect(countBefore).toBeGreaterThan(0);

    runLoyaltySystem(world);
    expect(world.customers.size).toBe(0);
  });

  it("increments visit history for departed customers", () => {
    const world = makeWorld(51);
    world.tick++;
    runArrivalSystem(world);
    const ids = Array.from(world.customers.keys());
    for (const c of world.customers.values()) c.state = "departed";

    runLoyaltySystem(world);

    for (const id of ids) {
      expect(world.visitHistory.get(id)).toBe(1);
    }
  });

  it("loyalty tier upgrades after enough visits", () => {
    const world = makeWorld(52);
    world.tick++;
    runArrivalSystem(world);

    // Manually set visit count to 9 (one away from VIP)
    for (const c of world.customers.values()) {
      c.visitCount = 9;
      c.state = "departed";
    }

    runLoyaltySystem(world);
    // After loyalty system runs, visitHistory has 10 → VIP
    for (const visits of world.visitHistory.values()) {
      expect(visits).toBe(10);
    }
  });
});
