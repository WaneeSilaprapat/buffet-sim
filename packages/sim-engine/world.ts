import type { CustomerAgent, FoodLane, SimConfig } from "@buffet/shared";
import { createPRNG, type PRNG } from "@buffet/shared";

export interface Table {
  id: string;
  row: number;
  col: number;
  capacity: number;
  occupants: string[]; // customer IDs currently seated
}

export interface FinancialAccumulator {
  revenue: number;
  fixedCosts: number;
  variableCosts: number;
  semiVariableCosts: number;
  customersServed: number;
}

export interface StatsAccumulator {
  totalArrivals: number;
  peakQueueLength: number;
  totalCustomersLost: number; // left early (satisfaction < 30)
  totalDwellTicksUsed: number; // sum of dwell ticks consumed across departed customers
  departedCount: number;
}

export interface SimWorld {
  tick: number;
  seed: number;
  prng: PRNG;
  config: SimConfig;
  customers: Map<string, CustomerAgent>;
  foodLanes: Map<string, FoodLane>;
  tables: Table[];
  financial: FinancialAccumulator;
  stats: StatsAccumulator;
  // Tracks lifetime visit count per customer id for loyalty tier calculation.
  // Persists across resets so loyalty builds up over time.
  visitHistory: Map<string, number>;
  // The dwell time originally sampled for each active customer (id → ticks).
  // Used to measure actual dwell consumed; cleared when the customer leaves.
  assignedDwell: Map<string, number>;
}

export function createWorld(config: SimConfig): SimWorld {
  const prng = createPRNG(config.seed);

  const foodLanes = new Map<string, FoodLane>();
  for (const laneConfig of config.foodLanes) {
    foodLanes.set(laneConfig.id, {
      ...laneConfig,
      stock: laneConfig.maxCapacity,
      visitCount: 0,
      emptyCount: 0,
    });
  }

  return {
    tick: 0,
    seed: config.seed,
    prng,
    config,
    customers: new Map(),
    foodLanes,
    tables: generateTables(config.tableCount, config.maxSeats),
    financial: zeroFinancial(),
    stats: zeroStats(),
    visitHistory: new Map(),
    assignedDwell: new Map(),
  };
}

// Soft reset: keeps visitHistory (loyalty) intact, resets everything else.
export function resetWorld(world: SimWorld): void {
  world.tick = 0;
  world.prng = createPRNG(world.seed);
  world.customers.clear();
  world.assignedDwell.clear();
  world.financial = zeroFinancial();
  world.stats = zeroStats();
  for (const table of world.tables) table.occupants = [];
  for (const lane of world.foodLanes.values()) {
    lane.stock = lane.maxCapacity;
    lane.visitCount = 0;
    lane.emptyCount = 0;
  }
}

function zeroFinancial(): FinancialAccumulator {
  return {
    revenue: 0,
    fixedCosts: 0,
    variableCosts: 0,
    semiVariableCosts: 0,
    customersServed: 0,
  };
}

function zeroStats(): StatsAccumulator {
  return {
    totalArrivals: 0,
    peakQueueLength: 0,
    totalCustomersLost: 0,
    totalDwellTicksUsed: 0,
    departedCount: 0,
  };
}

// Lay tables out in a 3-column grid, each with equal seat share.
function generateTables(tableCount: number, maxSeats: number): Table[] {
  const seatsPerTable = Math.max(2, Math.ceil(maxSeats / tableCount));
  const tables: Table[] = [];
  for (let i = 0; i < tableCount; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    tables.push({
      id: `t_${i}`,
      row: 3 + row * 3,
      col: 2 + col * 4,
      capacity: seatsPerTable,
      occupants: [],
    });
  }
  return tables;
}
