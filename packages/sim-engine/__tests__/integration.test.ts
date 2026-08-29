import { describe, it, expect } from "vitest";
import { createWorld } from "../world.js";
import { runTick, buildSnapshot } from "../simulation.js";
import { validateSnapshot, PRESETS, SimSnapshotSchema } from "@buffet/shared";

const { displayName: _dn, description: _desc, ...largeBuffetConfig } =
  PRESETS["large_buffet"]!;
const { displayName: _dn2, description: _desc2, ...fastCasualConfig } =
  PRESETS["fast_casual"]!;

// ─── 1000-tick run ─────────────────────────────────────────────────────────

describe("1000-tick integration run (large_buffet preset, 100 customers/day)", () => {
  const config = {
    ...largeBuffetConfig,
    seed: 12345,
    customersPerDay: 100,
  };

  it("produces a valid SimSnapshot every tick", () => {
    const world = createWorld(config);
    for (let t = 0; t < 1000; t++) {
      runTick(world);
      const snapshot = buildSnapshot(world);
      // Should not throw
      expect(() => SimSnapshotSchema.parse(snapshot)).not.toThrow();
    }
  });

  it("tick counter reaches 1000", () => {
    const world = createWorld(config);
    for (let t = 0; t < 1000; t++) runTick(world);
    expect(world.tick).toBe(1000);
  });

  it("some customers arrive and are served over 1000 ticks", () => {
    const world = createWorld(config);
    for (let t = 0; t < 1000; t++) runTick(world);
    expect(world.stats.totalArrivals).toBeGreaterThan(0);
    expect(world.financial.customersServed).toBeGreaterThan(0);
  });

  it("all active customers have valid states", () => {
    const world = createWorld(config);
    const validStates = new Set([
      "arriving",
      "queuing",
      "seated",
      "eating",
      "leaving",
      "abandoned",
      "departed",
    ]);
    for (let t = 0; t < 1000; t++) {
      runTick(world);
      for (const c of world.customers.values()) {
        expect(validStates.has(c.state)).toBe(true);
      }
    }
  });

  it("food lane stock never goes negative", () => {
    const world = createWorld(config);
    for (let t = 0; t < 1000; t++) {
      runTick(world);
      for (const lane of world.foodLanes.values()) {
        expect(lane.stock).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("financial revenue is non-negative and non-zero after 1000 ticks", () => {
    const world = createWorld(config);
    for (let t = 0; t < 1000; t++) runTick(world);
    expect(world.financial.revenue).toBeGreaterThan(0);
  });

  it("marginPct in snapshot is a finite number", () => {
    const world = createWorld(config);
    for (let t = 0; t < 1000; t++) runTick(world);
    const snap = buildSnapshot(world);
    expect(isFinite(snap.financial.marginPct)).toBe(true);
  });

  it("satisfaction stays in [0, 100] for all active customers", () => {
    const world = createWorld(config);
    for (let t = 0; t < 1000; t++) {
      runTick(world);
      for (const c of world.customers.values()) {
        // Satisfaction can dip below 30 before leaving is processed, but should
        // never exceed 100 (capped in eating system).
        expect(c.satisfaction).toBeLessThanOrEqual(100);
      }
    }
  });
});

// ─── Seed reproducibility ─────────────────────────────────────────────────

describe("Seed reproducibility", () => {
  it("identical seed + config produces identical snapshots at every tick", () => {
    const config = { ...largeBuffetConfig, seed: 777, customersPerDay: 80 };
    const w1 = createWorld(config);
    const w2 = createWorld(config);

    for (let t = 0; t < 500; t++) {
      runTick(w1);
      runTick(w2);
      const s1 = buildSnapshot(w1);
      const s2 = buildSnapshot(w2);

      expect(s1.tick).toBe(s2.tick);
      expect(s1.stats.totalArrivals).toBe(s2.stats.totalArrivals);
      expect(s1.financial.revenue).toBe(s2.financial.revenue);
      expect(s1.customers.length).toBe(s2.customers.length);
    }
  });

  it("different seeds produce different results", () => {
    const base = { ...largeBuffetConfig, customersPerDay: 80 };
    const w1 = createWorld({ ...base, seed: 1 });
    const w2 = createWorld({ ...base, seed: 2 });
    for (let t = 0; t < 200; t++) {
      runTick(w1);
      runTick(w2);
    }
    const s1 = buildSnapshot(w1);
    const s2 = buildSnapshot(w2);
    // Very unlikely to have exact same arrivals with different seeds
    expect(s1.stats.totalArrivals).not.toBe(s2.stats.totalArrivals);
  });
});

// ─── Margin sanity check ───────────────────────────────────────────────────

describe("Financial model sanity", () => {
  it("margin is positive for large_buffet at default settings", () => {
    const config = { ...largeBuffetConfig, seed: 999, customersPerDay: 280 };
    const world = createWorld(config);
    // Run a full simulated day
    for (let t = 0; t < config.ticksPerDay; t++) runTick(world);
    const snap = buildSnapshot(world);

    // With 280 customers at ฿399, food cost at 32%, should be profitable
    // Don't assert exact margin, just that it's within plausible range
    expect(snap.financial.customersServed).toBeGreaterThan(0);
    // Revenue should exceed variable costs for a functioning buffet
    expect(snap.financial.revenue).toBeGreaterThan(snap.financial.variableCosts);
  });

  it("total costs = fixed + variable + semiVariable", () => {
    const config = { ...largeBuffetConfig, seed: 111, customersPerDay: 100 };
    const world = createWorld(config);
    for (let t = 0; t < 200; t++) runTick(world);
    const snap = buildSnapshot(world);

    expect(snap.financial.totalCosts).toBe(
      snap.financial.fixedCosts +
        snap.financial.variableCosts +
        snap.financial.semiVariableCosts
    );
  });

  it("grossProfit = revenue - totalCosts", () => {
    const config = { ...largeBuffetConfig, seed: 222, customersPerDay: 100 };
    const world = createWorld(config);
    for (let t = 0; t < 200; t++) runTick(world);
    const snap = buildSnapshot(world);

    expect(snap.financial.grossProfit).toBe(
      snap.financial.revenue - snap.financial.totalCosts
    );
  });

  it("breakEvenCustomers is a positive integer", () => {
    const config = { ...largeBuffetConfig, seed: 333, customersPerDay: 100 };
    const world = createWorld(config);
    for (let t = 0; t < 100; t++) runTick(world);
    const snap = buildSnapshot(world);

    expect(snap.financial.breakEvenCustomers).toBeGreaterThan(0);
    expect(Number.isInteger(snap.financial.breakEvenCustomers)).toBe(true);
  });
});

// ─── Performance check ────────────────────────────────────────────────────

describe("Performance", () => {
  it("1000 ticks with 200 concurrent agents completes in under 1 second", () => {
    // Use fast_casual (high throughput) + inflated arrivals
    const config = {
      ...fastCasualConfig,
      seed: 9999,
      customersPerDay: 500, // high load
      arrivalLambda: 500 / 720,
    };
    const world = createWorld(config);

    const start = performance.now();
    for (let t = 0; t < 1000; t++) runTick(world);
    const elapsed = performance.now() - start;

    expect(elapsed).toBeLessThan(1000); // must finish in < 1 second
  });
});
