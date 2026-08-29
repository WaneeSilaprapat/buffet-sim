import { getLoyaltyTier } from "@buffet/shared";
import type { SimWorld } from "../world.js";

export function runLoyaltySystem(world: SimWorld): void {
  const { customers, visitHistory, assignedDwell, stats } = world;

  // Update visit counts for newly departed customers, then remove them.
  // Abandoned customers (gave up in the queue) are removed too, but they never
  // dined — they earn no loyalty credit and are not counted as departures.
  const toDelete: string[] = [];
  for (const customer of customers.values()) {
    if (customer.state === "departed") {
      const newVisits = customer.visitCount + 1;
      visitHistory.set(customer.id, newVisits);
      customer.visitCount = newVisits;
      customer.loyaltyTier = getLoyaltyTier(newVisits);
      stats.departedCount++;
      toDelete.push(customer.id);
    } else if (customer.state === "abandoned") {
      toDelete.push(customer.id);
    }
  }

  for (const id of toDelete) {
    customers.delete(id);
    assignedDwell.delete(id);
  }
}
