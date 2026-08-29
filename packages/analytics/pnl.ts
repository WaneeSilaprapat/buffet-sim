import type { SimSnapshot, SimConfig } from "@buffet/shared";

export type MarginCategory = "excellent" | "good" | "tight" | "loss";

export interface PnLSummary {
  revenue: number;
  fixedCosts: number;
  variableCosts: number;
  semiVariableCosts: number;
  totalCosts: number;
  grossProfit: number;
  marginPct: number;
  marginCategory: MarginCategory;

  customersServed: number;
  revenuePerCustomer: number;
  costPerCustomer: number;

  // Daily projection (extrapolate current run to full ticksPerDay)
  projectedDailyRevenue: number;
  projectedDailyProfit: number;
  projectedDailyMarginPct: number;

  // Break-even
  breakEvenCustomers: number;
  surplusCustomers: number; // positive = above break-even
}

export function calcPnL(snap: SimSnapshot, config: SimConfig): PnLSummary {
  const fin = snap.financial;
  const served = fin.customersServed;

  const marginCategory: MarginCategory =
    fin.marginPct >= 30 ? "excellent"
    : fin.marginPct >= 15 ? "good"
    : fin.marginPct >= 0  ? "tight"
    : "loss";

  const revenuePerCustomer = served > 0 ? fin.revenue / served : 0;
  const costPerCustomer    = served > 0 ? fin.totalCosts / served : 0;

  // Extrapolate to full day based on progress through ticksPerDay
  const progress = config.ticksPerDay > 0 ? snap.tick / config.ticksPerDay : 1;
  const scale = progress > 0 ? 1 / progress : 1;
  const projectedDailyRevenue = Math.round(fin.revenue * scale);
  const projectedDailyProfit  = Math.round(fin.grossProfit * scale);
  const projectedDailyMarginPct =
    projectedDailyRevenue > 0
      ? Math.round((projectedDailyProfit / projectedDailyRevenue) * 1000) / 10
      : 0;

  const surplusCustomers = served - fin.breakEvenCustomers;

  return {
    revenue:      fin.revenue,
    fixedCosts:   fin.fixedCosts,
    variableCosts: fin.variableCosts,
    semiVariableCosts: fin.semiVariableCosts,
    totalCosts:   fin.totalCosts,
    grossProfit:  fin.grossProfit,
    marginPct:    fin.marginPct,
    marginCategory,
    customersServed: served,
    revenuePerCustomer: Math.round(revenuePerCustomer),
    costPerCustomer:    Math.round(costPerCustomer),
    projectedDailyRevenue,
    projectedDailyProfit,
    projectedDailyMarginPct,
    breakEvenCustomers: fin.breakEvenCustomers,
    surplusCustomers:   Math.round(surplusCustomers),
  };
}

export interface ChartPoint {
  tick: number;
  revenue: number;
  totalCosts: number;
  grossProfit: number;
  marginPct: number;
  queueLength: number;
  satisfaction: number;
  customersServed: number;
  customersLost: number;
}

export function snapToChartPoint(snap: SimSnapshot): ChartPoint {
  return {
    tick:            snap.tick,
    revenue:         snap.financial.revenue,
    totalCosts:      snap.financial.totalCosts,
    grossProfit:     snap.financial.grossProfit,
    marginPct:       snap.financial.marginPct,
    queueLength:     snap.stats.currentQueueLength,
    satisfaction:    snap.stats.avgSatisfaction,
    customersServed: snap.financial.customersServed,
    customersLost:   snap.stats.totalCustomersLost,
  };
}

// Keep only the last N points to bound memory usage
export function trimHistory(history: ChartPoint[], maxPoints = 500): ChartPoint[] {
  if (history.length <= maxPoints) return history;
  // Down-sample: keep every Nth point + always keep last
  const step = Math.ceil(history.length / maxPoints);
  const sampled = history.filter((_, i) => i % step === 0);
  const last = history[history.length - 1];
  if (last && sampled[sampled.length - 1]?.tick !== last.tick) sampled.push(last);
  return sampled;
}
