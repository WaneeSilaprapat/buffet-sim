import type { SimWorld } from "../world.js";

export function runFoodLaneSystem(world: SimWorld): void {
  for (const lane of world.foodLanes.values()) {
    if (lane.stock <= 0) {
      lane.emptyCount++;
    }
    // Restock up to max capacity each tick.
    lane.stock = Math.min(lane.maxCapacity, lane.stock + lane.restockRate);
  }
}
