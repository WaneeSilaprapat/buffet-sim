// SimSnapshot is the frozen data contract between the sim worker, renderer, and analytics.
// Never rename or remove fields without a decision doc in docs/decisions/.

export type CustomerState =
  | "arriving"
  | "queuing"
  | "seated"
  | "eating"
  | "leaving" // left after being seated/eating — generates revenue
  | "abandoned" // left the queue without ever being seated — NO revenue
  | "departed";

export type LoyaltyTier = "bronze" | "silver" | "gold" | "vip";

export interface CustomerAgent {
  id: string;
  position: { x: number; y: number };
  state: CustomerState;
  satisfaction: number; // 0–100
  loyaltyTier: LoyaltyTier;
  visitCount: number;
  dwellTimeRemaining: number;
  spendMultiplier: number; // Pareto-distributed, min 1.0
  tableId: string | null;
  groupId: string | null;
}

export interface FoodLaneConfig {
  id: string;
  name: string;
  restockRate: number; // stock units restored per tick
  maxCapacity: number; // max stock units
  costPerUnit: number; // THB per stock unit consumed
}

export interface FoodLane extends FoodLaneConfig {
  stock: number; // current stock 0–maxCapacity
  visitCount: number; // total visits this simulation run
  emptyCount: number; // number of ticks spent empty
}

export interface FinancialSnapshot {
  revenue: number; // THB, cumulative
  fixedCosts: number; // THB, per-tick fixed
  variableCosts: number; // THB, scales with customersServed
  semiVariableCosts: number; // THB, base + per-customer
  totalCosts: number; // sum of all 3 buckets
  grossProfit: number; // revenue - totalCosts
  marginPct: number; // (grossProfit / revenue) * 100, 1 decimal
  customersServed: number; // count of departed customers
  breakEvenCustomers: number; // customers needed to break even
}

export interface SimStats {
  totalArrivals: number;
  currentQueueLength: number;
  avgSatisfaction: number; // 0–100, 1 decimal
  avgDwellTicks: number;
  peakQueueLength: number;
  totalRevenue: number;
  totalCustomersLost: number; // left early due to satisfaction < 30
}

export interface SimSnapshot {
  tick: number;
  seed: number;
  timestampMs: number;
  customers: CustomerAgent[];
  foodLanes: FoodLane[];
  financial: FinancialSnapshot;
  stats: SimStats;
}

// SimConfig is what the React panel sends to the worker.
export interface SimConfig {
  seed: number;

  // Arrival parameters
  customersPerDay: number; // total expected daily customers
  arrivalLambda: number; // Poisson λ per tick (derived: customersPerDay / 720)
  peakHourMultiplier: number; // multiplier during peak hours (12–13, 19–20)
  soloRatio: number; // fraction of customers arriving alone (0.1–0.5)
  avgGroupSize: number; // mean group size for non-solo customers (3–6)
  returnRate: number; // fraction of solo arrivals that are returning regulars (0–1)

  // Dwell time (LogNormal)
  avgDwellTimeTicks: number; // median dwell time in ticks
  dwellTimeVariance: number; // σ for LogNormal (0.2–0.6)

  // Satisfaction
  satisfactionDecayPerQueueTick: number; // points lost per tick in queue (0.3–1.5)
  satisfactionGainPerFoodVisit: number; // points gained per food lane visit (default 2)
  satisfactionLossOnEmptyLane: number; // points lost when lane is empty (default 5)

  // Financials
  ticketPrice: number; // THB per customer
  upsellProb: number; // probability of upsell (0–1)
  upsellValue: number; // THB value of upsell

  // Fixed costs (per simulated day)
  rent: number; // THB/day
  baseStaff: number; // THB/day
  insurance: number; // THB/day

  // Variable costs (per customer)
  foodCostPerCustomer: number; // THB
  wasteCostPerCustomer: number; // THB

  // Semi-variable costs
  utilitiesBase: number; // THB/day
  utilitiesPerCustomer: number; // THB per customer
  overtimeThreshold: number; // customers/day above which overtime kicks in
  overtimeCostPerCustomer: number; // THB per customer above threshold

  // Food lanes
  foodLanes: FoodLaneConfig[];

  // Staff — individual roles with hourly wages
  // Combined daily cost = (waiterCount * waiterHourlyCost + chefCount * chefHourlyCost) * 12 hrs
  waiterCount: number;
  waiterHourlyCost: number; // THB/hour per waiter
  chefCount: number;
  chefHourlyCost: number;   // THB/hour per chef/cook

  // Simulation control
  ticksPerDay: number; // simulation ticks representing one day (default 720)
  maxSeats: number; // total seat capacity
  tableCount: number; // number of tables
}

// Message types for worker <-> main thread communication
export type WorkerInboundMessage =
  | { type: "start"; config: SimConfig }
  | { type: "stop" }
  | { type: "reset" }
  | { type: "updateConfig"; config: Partial<SimConfig> }
  | { type: "setSpeed"; multiplier: number };

export type WorkerOutboundMessage =
  | { type: "snapshot"; snapshot: SimSnapshot }
  | { type: "error"; message: string }
  | { type: "stopped" };

// Loyalty tier thresholds and multipliers
export const LOYALTY_TIERS: Record<
  LoyaltyTier,
  { minVisits: number; returnProb: number; spendMultiplier: number }
> = {
  bronze: { minVisits: 0, returnProb: 0.1, spendMultiplier: 1.0 },
  silver: { minVisits: 3, returnProb: 0.3, spendMultiplier: 1.1 },
  gold: { minVisits: 5, returnProb: 0.6, spendMultiplier: 1.2 },
  vip: { minVisits: 10, returnProb: 0.85, spendMultiplier: 1.4 },
};

export function getLoyaltyTier(visitCount: number): LoyaltyTier {
  if (visitCount >= 10) return "vip";
  if (visitCount >= 5) return "gold";
  if (visitCount >= 3) return "silver";
  return "bronze";
}

// Default tile map dimensions
export const DEFAULT_MAP_WIDTH = 20;
export const DEFAULT_MAP_HEIGHT = 16;
export const TILE_SIZE = 16; // pixels
