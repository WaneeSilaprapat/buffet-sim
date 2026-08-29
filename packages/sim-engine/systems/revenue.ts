import { LOYALTY_TIERS } from "@buffet/shared";
import type { SimWorld } from "../world.js";

export function runRevenueSystem(world: SimWorld): void {
  const { config, customers, tables, financial, prng } = world;

  // Fixed and utilities base costs accrue every tick.
  const staffWagesDaily =
    (config.waiterCount * config.waiterHourlyCost +
      config.chefCount * config.chefHourlyCost) * 12; // 12 operating hours
  const fixedPerTick =
    (config.rent + config.baseStaff + config.insurance + staffWagesDaily) /
    config.ticksPerDay;
  const utilitiesBasePerTick = config.utilitiesBase / config.ticksPerDay;
  financial.fixedCosts += fixedPerTick;
  financial.semiVariableCosts += utilitiesBasePerTick;

  // Process every customer marked 'leaving' this tick.
  const toDepart: string[] = [];
  for (const customer of customers.values()) {
    if (customer.state !== "leaving") continue;
    toDepart.push(customer.id);
  }

  for (const id of toDepart) {
    const customer = customers.get(id);
    if (!customer) continue;

    // Revenue: ticket × spend multiplier × loyalty multiplier + optional upsell.
    const loyaltyMult = LOYALTY_TIERS[customer.loyaltyTier].spendMultiplier;
    const upsell = prng() < config.upsellProb ? config.upsellValue : 0;
    const customerRevenue =
      config.ticketPrice * customer.spendMultiplier * loyaltyMult + upsell;

    // Variable costs.
    const varCost = config.foodCostPerCustomer + config.wasteCostPerCustomer;

    // Semi-variable: per-customer utilities + overtime if over threshold.
    const isOvertime = financial.customersServed >= config.overtimeThreshold;
    const semiVar =
      config.utilitiesPerCustomer +
      (isOvertime ? config.overtimeCostPerCustomer : 0);

    financial.revenue += customerRevenue;
    financial.variableCosts += varCost;
    financial.semiVariableCosts += semiVar;
    financial.customersServed++;

    // Free the table seat.
    if (customer.tableId) {
      const table = tables.find((t) => t.id === customer.tableId);
      if (table) {
        table.occupants = table.occupants.filter((oid) => oid !== id);
      }
    }

    customer.state = "departed";
  }
}
