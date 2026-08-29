import type { CustomerAgent } from "@buffet/shared";
import {
  getLoyaltyTier,
  poisson,
  logNormalFromMedian,
  spendMultiplier,
  peakMultiplier,
  tickToHour,
} from "@buffet/shared";
import type { SimWorld } from "../world.js";

export function runArrivalSystem(world: SimWorld): void {
  const { config, prng, tick } = world;

  const hour = tickToHour(tick, config.ticksPerDay);
  const peak = peakMultiplier(hour, config.peakHourMultiplier);
  const arrivals = poisson(prng, config.arrivalLambda * peak);

  for (let i = 0; i < arrivals; i++) {
    const isSolo = prng() < config.soloRatio;

    if (isSolo) {
      spawnSolo(world, tick, i);
    } else {
      const rawSize = Math.round(
        logNormalFromMedian(prng, config.avgGroupSize, 0.3)
      );
      const groupSize = Math.max(2, Math.min(rawSize, 10));
      const groupId = `g${tick}_${i}`;
      spawnGroup(world, groupId, tick, i, groupSize);
    }
  }
}

// A solo arrival is either a brand-new face (fresh unique id) or a returning
// regular drawn from the pool of past diners. Reusing a stable id is what lets
// visitHistory accumulate and loyalty tiers climb across visits.
function spawnSolo(world: SimWorld, tick: number, arrivalIdx: number): void {
  const { config, prng } = world;
  const returningId =
    prng() < config.returnRate ? pickReturningId(world) : null;
  const id = returningId ?? `c${tick}_${arrivalIdx}_0`;
  spawnCustomer(world, id, null);
}

// Pick a past diner (present in visitHistory) who is not currently in the
// restaurant. Returns null when there are no regulars available yet.
function pickReturningId(world: SimWorld): string | null {
  const { visitHistory, customers, prng } = world;
  const candidates: string[] = [];
  for (const id of visitHistory.keys()) {
    if (!customers.has(id)) candidates.push(id);
  }
  if (candidates.length === 0) return null;
  return candidates[Math.floor(prng() * candidates.length)]!;
}

function spawnGroup(
  world: SimWorld,
  groupId: string | null,
  tick: number,
  arrivalIdx: number,
  size: number
): void {
  for (let j = 0; j < size; j++) {
    const id = `c${tick}_${arrivalIdx}_${j}`;
    spawnCustomer(world, id, groupId);
  }
}

function spawnCustomer(
  world: SimWorld,
  id: string,
  groupId: string | null
): void {
  const { config, prng, visitHistory, assignedDwell, stats } = world;
  const pastVisits = visitHistory.get(id) ?? 0;

  const dwellTime = Math.max(
    5,
    Math.round(
      logNormalFromMedian(prng, config.avgDwellTimeTicks, config.dwellTimeVariance)
    )
  );

  const customer: CustomerAgent = {
    id,
    position: { x: 10, y: 14 }, // entrance tile
    state: "queuing",
    satisfaction: 70 + prng() * 20, // 70–90 at arrival
    loyaltyTier: getLoyaltyTier(pastVisits),
    visitCount: pastVisits,
    dwellTimeRemaining: dwellTime,
    spendMultiplier: spendMultiplier(prng),
    tableId: null,
    groupId,
  };

  world.customers.set(id, customer);
  assignedDwell.set(id, dwellTime); // remember the sampled dwell for measurement
  stats.totalArrivals++;
}
