import { describe, it, expect } from "vitest";
import { SimSnapshotSchema, SimConfigSchema, validateSnapshot } from "../schemas.js";
import { PRESETS } from "../presets.js";

const validSnapshot = {
  tick: 1,
  seed: 42,
  timestampMs: Date.now(),
  customers: [
    {
      id: "c1",
      position: { x: 5, y: 3 },
      state: "eating",
      satisfaction: 75,
      loyaltyTier: "silver",
      visitCount: 3,
      dwellTimeRemaining: 20,
      spendMultiplier: 1.2,
      tableId: "t1",
      groupId: null,
    },
  ],
  foodLanes: [
    {
      id: "hot",
      name: "Hot Dishes",
      restockRate: 5,
      maxCapacity: 100,
      costPerUnit: 0.8,
      stock: 80,
      visitCount: 10,
      emptyCount: 0,
    },
  ],
  financial: {
    revenue: 1200,
    fixedCosts: 300,
    variableCosts: 200,
    semiVariableCosts: 100,
    totalCosts: 600,
    grossProfit: 600,
    marginPct: 50.0,
    customersServed: 4,
    breakEvenCustomers: 12,
  },
  stats: {
    totalArrivals: 5,
    currentQueueLength: 1,
    avgSatisfaction: 72.5,
    avgDwellTicks: 40,
    peakQueueLength: 3,
    totalRevenue: 1200,
    totalCustomersLost: 0,
  },
};

describe("SimSnapshotSchema", () => {
  it("accepts a valid snapshot", () => {
    expect(() => SimSnapshotSchema.parse(validSnapshot)).not.toThrow();
  });

  it("rejects a snapshot with missing tick", () => {
    const { tick: _, ...noTick } = validSnapshot;
    expect(() => SimSnapshotSchema.parse(noTick)).toThrow();
  });

  it("rejects a snapshot with satisfaction out of range", () => {
    const bad = {
      ...validSnapshot,
      customers: [{ ...validSnapshot.customers[0], satisfaction: 150 }],
    };
    expect(() => SimSnapshotSchema.parse(bad)).toThrow();
  });

  it("rejects an invalid customer state", () => {
    const bad = {
      ...validSnapshot,
      customers: [{ ...validSnapshot.customers[0], state: "dancing" }],
    };
    expect(() => SimSnapshotSchema.parse(bad)).toThrow();
  });

  it("rejects an invalid loyalty tier", () => {
    const bad = {
      ...validSnapshot,
      customers: [{ ...validSnapshot.customers[0], loyaltyTier: "platinum" }],
    };
    expect(() => SimSnapshotSchema.parse(bad)).toThrow();
  });
});

describe("validateSnapshot", () => {
  it("returns the parsed snapshot on valid input", () => {
    const result = validateSnapshot(validSnapshot);
    expect(result.tick).toBe(1);
    expect(result.customers).toHaveLength(1);
  });

  it("throws ZodError on invalid input", () => {
    expect(() => validateSnapshot({ tick: "not a number" })).toThrow();
  });
});

describe("SimConfigSchema", () => {
  it("accepts all 5 presets as valid configs", () => {
    for (const [id, preset] of Object.entries(PRESETS)) {
      const { displayName: _, description: __, ...config } = preset;
      expect(
        () => SimConfigSchema.parse(config),
        `Preset "${id}" failed validation`
      ).not.toThrow();
    }
  });

  it("rejects arrivalLambda ≤ 0", () => {
    const { displayName: _, description: __, ...config } = PRESETS["small_cafe"]!;
    expect(() => SimConfigSchema.parse({ ...config, arrivalLambda: 0 })).toThrow();
  });

  it("rejects ticketPrice ≤ 0", () => {
    const { displayName: _, description: __, ...config } = PRESETS["small_cafe"]!;
    expect(() => SimConfigSchema.parse({ ...config, ticketPrice: -100 })).toThrow();
  });
});
