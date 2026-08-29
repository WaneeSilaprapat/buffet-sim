import type { SimConfig } from "./types.js";

const defaultFoodLanes = [
  {
    id: "hot",
    name: "Hot Dishes",
    restockRate: 5,
    maxCapacity: 100,
    costPerUnit: 0.8,
  },
  {
    id: "seafood",
    name: "Seafood",
    restockRate: 3,
    maxCapacity: 80,
    costPerUnit: 1.5,
  },
  {
    id: "grill",
    name: "Grill",
    restockRate: 4,
    maxCapacity: 90,
    costPerUnit: 1.2,
  },
  {
    id: "dessert",
    name: "Desserts",
    restockRate: 6,
    maxCapacity: 60,
    costPerUnit: 0.5,
  },
  {
    id: "drinks",
    name: "Drinks",
    restockRate: 8,
    maxCapacity: 120,
    costPerUnit: 0.3,
  },
];

// Produce a full SimConfig from required fields + optional overrides.
// Derived values (arrivalLambda, foodCostPerCustomer) are computed from the
// required fields but can be overridden via overrides.
function base(
  required: Pick<SimConfig, "seed" | "customersPerDay" | "ticketPrice">,
  overrides: Partial<SimConfig> = {}
): SimConfig {
  const ticksPerDay = overrides.ticksPerDay ?? 720;
  const defaults: SimConfig = {
    seed: required.seed,
    customersPerDay: required.customersPerDay,
    ticketPrice: required.ticketPrice,
    arrivalLambda: required.customersPerDay / ticksPerDay,
    peakHourMultiplier: 1.8,
    soloRatio: 0.25,
    avgGroupSize: 4,
    returnRate: 0.25,
    avgDwellTimeTicks: 45,
    dwellTimeVariance: 0.35,
    satisfactionDecayPerQueueTick: 0.6,
    satisfactionGainPerFoodVisit: 2,
    satisfactionLossOnEmptyLane: 5,
    upsellProb: 0.15,
    upsellValue: 80,
    rent: 3000,
    baseStaff: 2000,
    insurance: 500,
    foodCostPerCustomer: required.ticketPrice * 0.32,
    wasteCostPerCustomer: required.ticketPrice * 0.04,
    utilitiesBase: 800,
    utilitiesPerCustomer: 8,
    overtimeThreshold: 200,
    overtimeCostPerCustomer: 15,
    foodLanes: defaultFoodLanes,
    ticksPerDay,
    maxSeats: 80,
    tableCount: 20,
    waiterCount: 0,
    waiterHourlyCost: 50,
    chefCount: 0,
    chefHourlyCost: 70,
  };
  return { ...defaults, ...overrides };
}

export const PRESETS: Record<
  string,
  SimConfig & { displayName: string; description: string }
> = {
  small_cafe: {
    displayName: "Small Café",
    description:
      "Intimate 30-seat café in a shophouse. Budget-friendly, loyal regulars.",
    ...base({ seed: 1001, customersPerDay: 80, ticketPrice: 249 }, {
      soloRatio: 0.4,
      avgGroupSize: 2,
      avgDwellTimeTicks: 35,
      maxSeats: 30,
      tableCount: 8,
      rent: 1500,
      baseStaff: 1200,
      foodLanes: defaultFoodLanes.slice(0, 3),
    }),
  },

  large_buffet: {
    displayName: "Large Buffet",
    description: "High-volume standalone buffet. Strong lunch and dinner peaks.",
    ...base({ seed: 1002, customersPerDay: 280, ticketPrice: 399 }, {
      soloRatio: 0.2,
      avgGroupSize: 4,
      avgDwellTimeTicks: 55,
      maxSeats: 120,
      tableCount: 30,
      rent: 5000,
      baseStaff: 3500,
      peakHourMultiplier: 2.2,
    }),
  },

  family_chain: {
    displayName: "Family Chain",
    description:
      "Mid-range family-style buffet. Weekend groups, children's menus.",
    ...base({ seed: 1003, customersPerDay: 200, ticketPrice: 299 }, {
      soloRatio: 0.1,
      avgGroupSize: 5,
      avgDwellTimeTicks: 60,
      maxSeats: 100,
      tableCount: 25,
      rent: 4000,
      baseStaff: 2800,
    }),
  },

  luxury_dining: {
    displayName: "Luxury Dining",
    description:
      "Premium hotel buffet. Wagyu, live stations, high spend, long dwell.",
    ...base({ seed: 1004, customersPerDay: 60, ticketPrice: 1299 }, {
      soloRatio: 0.3,
      avgGroupSize: 3,
      avgDwellTimeTicks: 80,
      dwellTimeVariance: 0.25,
      satisfactionDecayPerQueueTick: 1.2,
      maxSeats: 60,
      tableCount: 15,
      rent: 15000,
      baseStaff: 8000,
      insurance: 2000,
      upsellProb: 0.35,
      upsellValue: 500,
      foodLanes: [
        { id: "wagyu", name: "Wagyu Station", restockRate: 2, maxCapacity: 40, costPerUnit: 8 },
        { id: "sashimi", name: "Sashimi Bar", restockRate: 2, maxCapacity: 50, costPerUnit: 6 },
        { id: "lobster", name: "Lobster Station", restockRate: 1, maxCapacity: 30, costPerUnit: 10 },
        { id: "dessert", name: "Patisserie", restockRate: 4, maxCapacity: 60, costPerUnit: 2 },
        { id: "drinks", name: "Bar & Drinks", restockRate: 6, maxCapacity: 100, costPerUnit: 1.5 },
      ],
    }),
  },

  fast_casual: {
    displayName: "Fast Casual",
    description:
      "Quick-service buffet near office district. Short dwell, high throughput.",
    ...base({ seed: 1005, customersPerDay: 420, ticketPrice: 199 }, {
      soloRatio: 0.5,
      avgGroupSize: 2,
      avgDwellTimeTicks: 25,
      dwellTimeVariance: 0.2,
      satisfactionDecayPerQueueTick: 1.0,
      peakHourMultiplier: 2.4,
      maxSeats: 60,
      tableCount: 15,
      rent: 2500,
      baseStaff: 1800,
      overtimeThreshold: 300,
      foodLanes: defaultFoodLanes.slice(0, 4),
    }),
  },
};

export const PRESET_IDS = Object.keys(PRESETS) as Array<keyof typeof PRESETS>;

export function getPreset(
  id: string
): (SimConfig & { displayName: string; description: string }) | undefined {
  return PRESETS[id];
}
