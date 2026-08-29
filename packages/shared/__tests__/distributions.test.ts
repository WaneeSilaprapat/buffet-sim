import { describe, it, expect } from "vitest";
import { createPRNG } from "../prng.js";
import {
  poisson,
  logNormalFromMedian,
  pareto,
  spendMultiplier,
  weightedChoice,
  peakMultiplier,
  tickToHour,
  normal,
} from "../distributions.js";

const N = 10_000;
const TOLERANCE = 0.05; // 5% tolerance

function mean(arr: number[]): number {
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function variance(arr: number[]): number {
  const m = mean(arr);
  return arr.reduce((a, b) => a + (b - m) ** 2, 0) / arr.length;
}

describe("poisson", () => {
  it("mean ≈ λ for λ=1", () => {
    const prng = createPRNG(100);
    const samples = Array.from({ length: N }, () => poisson(prng, 1));
    expect(Math.abs(mean(samples) - 1)).toBeLessThan(TOLERANCE);
  });

  it("mean ≈ λ for λ=5", () => {
    const prng = createPRNG(101);
    const samples = Array.from({ length: N }, () => poisson(prng, 5));
    expect(Math.abs(mean(samples) - 5) / 5).toBeLessThan(TOLERANCE);
  });

  it("mean ≈ λ for λ=20 (normal approximation path)", () => {
    const prng = createPRNG(102);
    const samples = Array.from({ length: N }, () => poisson(prng, 20));
    expect(Math.abs(mean(samples) - 20) / 20).toBeLessThan(TOLERANCE);
  });

  it("never returns negative values", () => {
    const prng = createPRNG(103);
    for (let i = 0; i < N; i++) {
      expect(poisson(prng, 3)).toBeGreaterThanOrEqual(0);
    }
  });

  it("returns 0 for λ=0", () => {
    const prng = createPRNG(104);
    expect(poisson(prng, 0)).toBe(0);
  });
});

describe("logNormalFromMedian", () => {
  it("median of samples ≈ target median", () => {
    const prng = createPRNG(200);
    const median = 45;
    const sigma = 0.35;
    const samples = Array.from({ length: N }, () =>
      logNormalFromMedian(prng, median, sigma)
    ).sort((a, b) => a - b);
    const actualMedian = samples[Math.floor(N / 2)]!;
    expect(Math.abs(actualMedian - median) / median).toBeLessThan(TOLERANCE);
  });

  it("all values are positive", () => {
    const prng = createPRNG(201);
    for (let i = 0; i < 1000; i++) {
      expect(logNormalFromMedian(prng, 30, 0.3)).toBeGreaterThan(0);
    }
  });

  it("is right-skewed: mean > median", () => {
    const prng = createPRNG(202);
    const median = 45;
    const samples = Array.from({ length: N }, () =>
      logNormalFromMedian(prng, median, 0.5)
    );
    const sampleMean = mean(samples);
    const sorted = [...samples].sort((a, b) => a - b);
    const sampleMedian = sorted[Math.floor(N / 2)]!;
    expect(sampleMean).toBeGreaterThan(sampleMedian);
  });
});

describe("pareto", () => {
  it("all values ≥ xMin", () => {
    const prng = createPRNG(300);
    for (let i = 0; i < N; i++) {
      expect(pareto(prng, 1.5, 1.0)).toBeGreaterThanOrEqual(1.0);
    }
  });

  it("theoretical mean ≈ empirical mean for α=2 (finite mean)", () => {
    const prng = createPRNG(301);
    const alpha = 2;
    const xMin = 1.0;
    // Theoretical mean = alpha * xMin / (alpha - 1) = 2
    const theoreticalMean = (alpha * xMin) / (alpha - 1);
    const samples = Array.from({ length: N }, () => pareto(prng, alpha, xMin));
    expect(Math.abs(mean(samples) - theoreticalMean) / theoreticalMean).toBeLessThan(0.1);
  });
});

describe("spendMultiplier", () => {
  it("always returns ≥ 1.0", () => {
    const prng = createPRNG(400);
    for (let i = 0; i < N; i++) {
      expect(spendMultiplier(prng)).toBeGreaterThanOrEqual(1.0);
    }
  });

  it("is capped at 3.0 by default", () => {
    const prng = createPRNG(401);
    for (let i = 0; i < N; i++) {
      expect(spendMultiplier(prng)).toBeLessThanOrEqual(3.0);
    }
  });
});

describe("weightedChoice", () => {
  it("respects weight ratios", () => {
    const prng = createPRNG(500);
    const items = ["a", "b", "c"] as const;
    const weights = [1, 2, 7]; // b should appear ~20%, c ~70%
    const counts: Record<string, number> = { a: 0, b: 0, c: 0 };
    for (let i = 0; i < N; i++) {
      counts[weightedChoice(prng, items, weights)]!++;
    }
    expect(counts["a"]! / N).toBeCloseTo(0.1, 1);
    expect(counts["b"]! / N).toBeCloseTo(0.2, 1);
    expect(counts["c"]! / N).toBeCloseTo(0.7, 1);
  });

  it("throws on empty items", () => {
    const prng = createPRNG(501);
    expect(() => weightedChoice(prng, [], [])).toThrow();
  });

  it("throws on length mismatch", () => {
    const prng = createPRNG(502);
    expect(() => weightedChoice(prng, ["a"], [1, 2])).toThrow();
  });
});

describe("normal", () => {
  it("mean ≈ target mean", () => {
    const prng = createPRNG(600);
    const samples = Array.from({ length: N }, () => normal(prng, 50, 10));
    expect(Math.abs(mean(samples) - 50) / 50).toBeLessThan(TOLERANCE);
  });

  it("variance ≈ σ²", () => {
    const prng = createPRNG(601);
    const samples = Array.from({ length: N }, () => normal(prng, 0, 5));
    expect(Math.abs(variance(samples) - 25) / 25).toBeLessThan(0.1);
  });
});

describe("peakMultiplier", () => {
  it("returns provided multiplier at peak hours", () => {
    expect(peakMultiplier(12, 2.0)).toBe(2.0);
    expect(peakMultiplier(19, 2.0)).toBe(2.0);
  });

  it("returns 1.0 at off-peak hours", () => {
    expect(peakMultiplier(3, 2.0)).toBe(1.0);
    expect(peakMultiplier(15, 2.0)).toBe(1.0);
  });
});

describe("tickToHour", () => {
  it("tick 0 = hour 10", () => {
    expect(tickToHour(0)).toBe(10);
  });

  it("tick 720 wraps to hour 10 (next day)", () => {
    expect(tickToHour(720)).toBe(10);
  });

  it("tick 360 = hour 16 (midday)", () => {
    expect(tickToHour(360)).toBe(16);
  });
});
