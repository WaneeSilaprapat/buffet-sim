// Mulberry32 — fast, seedable, good statistical properties.
// Math.random() is banned in this project. Use createPRNG(seed) everywhere.

export type PRNG = () => number;

export function createPRNG(seed: number): PRNG {
  let s = seed >>> 0; // ensure unsigned 32-bit
  return function (): number {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Generate a random integer in [min, max] inclusive.
export function randInt(prng: PRNG, min: number, max: number): number {
  return Math.floor(prng() * (max - min + 1)) + min;
}

// Pick a random element from a non-empty array.
export function randPick<T>(prng: PRNG, arr: readonly T[]): T {
  if (arr.length === 0) throw new Error("randPick: empty array");
  const idx = Math.floor(prng() * arr.length);
  return arr[idx] as T;
}

// Generate a random seed suitable for seeding another PRNG.
export function randomSeed(): number {
  return (Date.now() ^ (Math.random() * 0x100000000)) >>> 0;
}
