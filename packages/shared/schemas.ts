import { z } from "zod";

// Zod schemas for runtime validation at the worker message boundary.
// A malformed SimSnapshot throws immediately — it never silently passes.

export const CustomerStateSchema = z.enum([
  "arriving",
  "queuing",
  "seated",
  "eating",
  "leaving",
  "abandoned",
  "departed",
]);

export const LoyaltyTierSchema = z.enum(["bronze", "silver", "gold", "vip"]);

export const CustomerAgentSchema = z.object({
  id: z.string().min(1),
  position: z.object({ x: z.number(), y: z.number() }),
  state: CustomerStateSchema,
  satisfaction: z.number().min(0).max(100),
  loyaltyTier: LoyaltyTierSchema,
  visitCount: z.number().int().min(0),
  dwellTimeRemaining: z.number().min(0),
  spendMultiplier: z.number().min(1.0),
  tableId: z.string().nullable(),
  groupId: z.string().nullable(),
});

export const FoodLaneConfigSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  restockRate: z.number().positive(),
  maxCapacity: z.number().positive(),
  costPerUnit: z.number().nonnegative(),
});

export const FoodLaneSchema = FoodLaneConfigSchema.extend({
  stock: z.number().min(0),
  visitCount: z.number().int().min(0),
  emptyCount: z.number().int().min(0),
});

export const FinancialSnapshotSchema = z.object({
  revenue: z.number().min(0),
  fixedCosts: z.number().min(0),
  variableCosts: z.number().min(0),
  semiVariableCosts: z.number().min(0),
  totalCosts: z.number().min(0),
  grossProfit: z.number(),
  marginPct: z.number(),
  customersServed: z.number().int().min(0),
  breakEvenCustomers: z.number(),
});

export const SimStatsSchema = z.object({
  totalArrivals: z.number().int().min(0),
  currentQueueLength: z.number().int().min(0),
  avgSatisfaction: z.number().min(0).max(100),
  avgDwellTicks: z.number().min(0),
  peakQueueLength: z.number().int().min(0),
  totalRevenue: z.number().min(0),
  totalCustomersLost: z.number().int().min(0),
});

export const SimSnapshotSchema = z.object({
  tick: z.number().int().min(0),
  seed: z.number().int(),
  timestampMs: z.number().positive(),
  customers: z.array(CustomerAgentSchema),
  foodLanes: z.array(FoodLaneSchema),
  financial: FinancialSnapshotSchema,
  stats: SimStatsSchema,
});

export const FoodLaneConfigListSchema = z.array(FoodLaneConfigSchema).min(1);

export const SimConfigSchema = z.object({
  seed: z.number().int(),
  customersPerDay: z.number().int().min(1).max(1000),
  arrivalLambda: z.number().positive(),
  peakHourMultiplier: z.number().min(0.2).max(2.5),
  soloRatio: z.number().min(0).max(1),
  avgGroupSize: z.number().min(1).max(20),
  returnRate: z.number().min(0).max(1),
  avgDwellTimeTicks: z.number().int().min(1).max(200),
  dwellTimeVariance: z.number().min(0.1).max(1.0),
  satisfactionDecayPerQueueTick: z.number().min(0).max(5),
  satisfactionGainPerFoodVisit: z.number().min(0).max(20),
  satisfactionLossOnEmptyLane: z.number().min(0).max(30),
  ticketPrice: z.number().positive(),
  upsellProb: z.number().min(0).max(1),
  upsellValue: z.number().min(0),
  rent: z.number().min(0),
  baseStaff: z.number().min(0),
  insurance: z.number().min(0),
  foodCostPerCustomer: z.number().min(0),
  wasteCostPerCustomer: z.number().min(0),
  utilitiesBase: z.number().min(0),
  utilitiesPerCustomer: z.number().min(0),
  overtimeThreshold: z.number().int().min(0),
  overtimeCostPerCustomer: z.number().min(0),
  waiterCount: z.number().int().min(0),
  waiterHourlyCost: z.number().min(0),
  chefCount: z.number().int().min(0),
  chefHourlyCost: z.number().min(0),
  foodLanes: FoodLaneConfigListSchema,
  ticksPerDay: z.number().int().positive(),
  maxSeats: z.number().int().positive(),
  tableCount: z.number().int().positive(),
});

export const WorkerInboundMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("start"), config: SimConfigSchema }),
  z.object({ type: z.literal("stop") }),
  z.object({ type: z.literal("reset") }),
  z.object({
    type: z.literal("updateConfig"),
    config: SimConfigSchema.partial(),
  }),
  z.object({
    type: z.literal("setSpeed"),
    multiplier: z.number().positive(),
  }),
]);

// Validate a SimSnapshot at the worker boundary; throws ZodError if invalid.
export function validateSnapshot(data: unknown): ReturnType<typeof SimSnapshotSchema.parse> {
  return SimSnapshotSchema.parse(data);
}

export function validateConfig(data: unknown): ReturnType<typeof SimConfigSchema.parse> {
  return SimConfigSchema.parse(data);
}
