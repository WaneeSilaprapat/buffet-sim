import type { PRNG } from "./prng.js";

// Box-Muller transform: produces standard normal N(0,1).
// Consumes 2 PRNG values, returns 1. Pairs are used together for efficiency.
export function normalPair(prng: PRNG): [number, number] {
  const u1 = Math.max(prng(), 1e-10); // avoid log(0)
  const u2 = prng();
  const mag = Math.sqrt(-2 * Math.log(u1));
  const z0 = mag * Math.cos(2 * Math.PI * u2);
  const z1 = mag * Math.sin(2 * Math.PI * u2);
  return [z0, z1];
}

// Normal distribution N(mean, stddev).
export function normal(prng: PRNG, mean: number, stddev: number): number {
  const [z] = normalPair(prng);
  return mean + z * stddev;
}

// LogNormal distribution. Most values cluster around e^μ; right-skewed tail.
// Use for dwell times: most customers stay around the median, some linger much longer.
// μ and σ are the underlying normal parameters (not the mean/stddev of the output).
export function logNormal(prng: PRNG, mu: number, sigma: number): number {
  const [z] = normalPair(prng);
  return Math.exp(mu + sigma * z);
}

// LogNormal parameterized by desired median and shape (σ).
// median = e^μ, so μ = log(median).
export function logNormalFromMedian(
  prng: PRNG,
  median: number,
  sigma: number
): number {
  return logNormal(prng, Math.log(median), sigma);
}

// Poisson distribution: number of events in a fixed interval given mean rate λ.
// Uses Knuth's algorithm — suitable for λ < 30. For larger λ use normal approx.
export function poisson(prng: PRNG, lambda: number): number {
  if (lambda <= 0) return 0;
  if (lambda > 30) {
    // Normal approximation for large λ: N(λ, √λ)
    const approx = Math.round(normal(prng, lambda, Math.sqrt(lambda)));
    return Math.max(0, approx);
  }
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= prng();
  } while (p > L);
  return k - 1;
}

// Pareto distribution: heavy-tailed. Good for spend multipliers.
// Most values are near xMin; a small fraction are very large.
// alpha: shape parameter (higher = lighter tail). Typically 1.5 for spend.
// xMin: minimum value (minimum spend multiplier = 1.0).
export function pareto(prng: PRNG, alpha: number, xMin: number): number {
  const u = Math.max(prng(), 1e-10);
  return xMin / Math.pow(u, 1 / alpha);
}

// Pareto spend multiplier capped at 3.0 to prevent runaway values.
export function spendMultiplier(
  prng: PRNG,
  alpha = 1.5,
  cap = 3.0
): number {
  return Math.min(pareto(prng, alpha, 1.0), cap);
}

// Weighted random choice. weights must sum to > 0.
export function weightedChoice<T>(
  prng: PRNG,
  items: readonly T[],
  weights: readonly number[]
): T {
  if (items.length === 0) throw new Error("weightedChoice: empty items");
  if (items.length !== weights.length)
    throw new Error("weightedChoice: items and weights length mismatch");

  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) throw new Error("weightedChoice: weights must sum to > 0");

  let r = prng() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i] ?? 0;
    if (r <= 0) return items[i] as T;
  }
  return items[items.length - 1] as T;
}

// Peak-hour multiplier curve: returns a multiplier (1.0–2.5) for a given hour (0–23).
// Thai buffet peaks at lunch (12–13) and dinner (19–20).
export function peakMultiplier(hour: number, multiplier: number): number {
  const isLunch = hour >= 11 && hour <= 13;
  const isDinner = hour >= 18 && hour <= 20;
  if (isLunch || isDinner) return multiplier;
  if (hour >= 10 && hour <= 14) return 1 + (multiplier - 1) * 0.5;
  if (hour >= 17 && hour <= 21) return 1 + (multiplier - 1) * 0.5;
  return 1.0;
}

// Convert tick number to simulated hour of day.
// Assumes ticksPerDay = 720, representing 12 hours of operation (10:00–22:00).
export function tickToHour(tick: number, ticksPerDay = 720): number {
  const fractionOfDay = (tick % ticksPerDay) / ticksPerDay;
  return 10 + Math.floor(fractionOfDay * 12); // 10:00 to 22:00
}
