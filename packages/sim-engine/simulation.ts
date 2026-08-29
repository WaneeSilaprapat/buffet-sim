import type { SimSnapshot, FinancialSnapshot, SimStats } from "@buffet/shared";
import type { SimWorld } from "./world.js";
import { runArrivalSystem } from "./systems/arrival.js";
import { runSeatingSystem } from "./systems/seating.js";
import { runEatingSystem } from "./systems/eating.js";
import { runFoodLaneSystem } from "./systems/foodlane.js";
import { runRevenueSystem } from "./systems/revenue.js";
import { runLoyaltySystem } from "./systems/loyalty.js";

// Run one full simulation tick. Systems must execute in this order.
export function runTick(world: SimWorld): void {
  world.tick++;
  runArrivalSystem(world);   // 1. new customers → queuing
  runSeatingSystem(world);   // 2. queuing → seated (or leave if too long)
  runEatingSystem(world);    // 3. seated → eating → leaving
  runFoodLaneSystem(world);  // 4. restock lanes
  runRevenueSystem(world);   // 5. leaving → departed (P&L + table free)
  runLoyaltySystem(world);   // 6. departed visit history + cleanup
}

// Build an immutable SimSnapshot from current world state.
export function buildSnapshot(world: SimWorld): SimSnapshot {
  const { tick, seed, financial, stats, customers, foodLanes, config } = world;

  const totalCosts =
    financial.fixedCosts +
    financial.variableCosts +
    financial.semiVariableCosts;
  const grossProfit = financial.revenue - totalCosts;
  const marginPct =
    financial.revenue > 0
      ? Math.round((grossProfit / financial.revenue) * 1000) / 10
      : 0;
  // Note: rounded values computed below for snapshot consistency

  const variableCostPerCustomer =
    config.foodCostPerCustomer +
    config.wasteCostPerCustomer +
    config.utilitiesPerCustomer;
  // Use the REALIZED average revenue per customer — actual revenue already folds
  // in the spend multiplier, loyalty multiplier, and upsells, so the plain ticket
  // price badly understates it (and inflates break-even). Before anyone is served,
  // fall back to the expected value: the capped Pareto(α=1.5) spend multiplier has
  // a realized mean of ≈1.85, plus the expected upsell.
  const EXPECTED_SPEND_MULTIPLIER = 1.85;
  const revenuePerCustomer =
    financial.customersServed > 0
      ? financial.revenue / financial.customersServed
      : config.ticketPrice * EXPECTED_SPEND_MULTIPLIER +
        config.upsellProb * config.upsellValue;
  const breakEvenCustomers =
    variableCostPerCustomer < revenuePerCustomer
      ? (financial.fixedCosts + config.utilitiesBase) /
        (revenuePerCustomer - variableCostPerCustomer)
      : 999_999;

  const roundedRevenue = Math.round(financial.revenue);
  const roundedFixed = Math.round(financial.fixedCosts);
  const roundedVariable = Math.round(financial.variableCosts);
  const roundedSemiVar = Math.round(financial.semiVariableCosts);
  const roundedTotalCosts = roundedFixed + roundedVariable + roundedSemiVar;
  const roundedGrossProfit = roundedRevenue - roundedTotalCosts;

  const fin: FinancialSnapshot = {
    revenue: roundedRevenue,
    fixedCosts: roundedFixed,
    variableCosts: roundedVariable,
    semiVariableCosts: roundedSemiVar,
    totalCosts: roundedTotalCosts,
    grossProfit: roundedGrossProfit,
    marginPct,
    customersServed: financial.customersServed,
    breakEvenCustomers: isFinite(breakEvenCustomers)
      ? Math.ceil(breakEvenCustomers)
      : 999_999,
  };

  const activeCustomers = Array.from(customers.values());
  const queueLen = activeCustomers.filter((c) => c.state === "queuing").length;
  const avgSatisfaction =
    activeCustomers.length > 0
      ? Math.round(
          (activeCustomers.reduce((s, c) => s + c.satisfaction, 0) /
            activeCustomers.length) *
            10
        ) / 10
      : 100;

  const simStats: SimStats = {
    totalArrivals: stats.totalArrivals,
    currentQueueLength: queueLen,
    avgSatisfaction,
    avgDwellTicks:
      stats.departedCount > 0
        ? Math.round(stats.totalDwellTicksUsed / stats.departedCount)
        : 0,
    peakQueueLength: stats.peakQueueLength,
    totalRevenue: Math.round(financial.revenue),
    totalCustomersLost: stats.totalCustomersLost,
  };

  return {
    tick,
    seed,
    timestampMs: Date.now(),
    customers: activeCustomers,
    foodLanes: Array.from(foodLanes.values()),
    financial: fin,
    stats: simStats,
  };
}
