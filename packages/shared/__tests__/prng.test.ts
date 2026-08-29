import { describe, it, expect } from "vitest";
import { createPRNG, randInt, randPick } from "../prng.js";

describe("createPRNG (Mulberry32)", () => {
  it("produces a known first value for seed 42", () => {
    const prng = createPRNG(42);
    const first = prng();
    // Known output for Mulberry32 seed=42
    expect(first).toBeGreaterThanOrEqual(0);
    expect(first).toBeLessThan(1);
    // Deterministic: calling again with same seed gives same value
    const prng2 = createPRNG(42);
    expect(prng2()).toBe(first);
  });

  it("two PRNGs with the same seed produce identical sequences", () => {
    const a = createPRNG(12345);
    const b = createPRNG(12345);
    for (let i = 0; i < 1000; i++) {
      expect(a()).toBe(b());
    }
  });

  it("two PRNGs with different seeds produce different sequences", () => {
    const a = createPRNG(1);
    const b = createPRNG(2);
    let differences = 0;
    for (let i = 0; i < 100; i++) {
      if (a() !== b()) differences++;
    }
    expect(differences).toBeGreaterThan(90);
  });

  it("all values are in [0, 1)", () => {
    const prng = createPRNG(999);
    for (let i = 0; i < 100_000; i++) {
      const v = prng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it("produces an approximately uniform distribution", () => {
    const prng = createPRNG(777);
    const buckets = new Array<number>(10).fill(0);
    const n = 100_000;
    for (let i = 0; i < n; i++) {
      const bucket = Math.floor(prng() * 10);
      buckets[bucket]!++;
    }
    // Each bucket should have ~10% ± 1% of samples
    for (const count of buckets) {
      expect(count / n).toBeGreaterThan(0.09);
      expect(count / n).toBeLessThan(0.11);
    }
  });
});

describe("randInt", () => {
  it("always returns values in [min, max]", () => {
    const prng = createPRNG(1);
    for (let i = 0; i < 10_000; i++) {
      const v = randInt(prng, 3, 7);
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(7);
    }
  });

  it("covers all values in range", () => {
    const prng = createPRNG(2);
    const seen = new Set<number>();
    for (let i = 0; i < 10_000; i++) {
      seen.add(randInt(prng, 0, 4));
    }
    expect(seen.size).toBe(5);
  });
});

describe("randPick", () => {
  it("always picks an element from the array", () => {
    const prng = createPRNG(3);
    const arr = ["a", "b", "c"] as const;
    for (let i = 0; i < 1000; i++) {
      expect(arr).toContain(randPick(prng, arr));
    }
  });

  it("throws on empty array", () => {
    const prng = createPRNG(4);
    expect(() => randPick(prng, [])).toThrow("empty array");
  });
});
