import type { CustomerAgent } from "@buffet/shared";
import type { SimWorld, Table } from "../world.js";

const COLS = 3; // matches generateTables layout in world.ts

// Combined-table seating capacity (joined-side model):
//   1 table  = 4 seats  (4 sides)
//   2 tables = 6 seats  (4+4 – 2 shared inner sides)
//   3 tables = 8 seats  (4+4+4 – 4 shared inner sides)
//   n tables = 4 + (n-1)*2 = 2n+2 seats
// Minimum tables for groupSize:
//   groupSize ≤ 4 → 1 table
//   groupSize 5–6 → 2 tables
//   groupSize 7–8 → 3 tables
function tablesForGroup(groupSize: number): number {
  if (groupSize <= 4) return 1;
  return Math.ceil((groupSize - 2) / 2);
}

function seatCustomer(c: CustomerAgent, table: Table): void {
  c.state = "seated";
  c.tableId = table.id;
  c.position = { x: table.col, y: table.row };
  table.occupants.push(c.id);
}

// Find N consecutive empty tables in the same engine row.
function findAdjacentEmptyGroup(tables: Table[], n: number): Table[] | null {
  for (let i = 0; i <= tables.length - n; i++) {
    const group: Table[] = [];
    for (let j = 0; j < n; j++) {
      const idx = i + j;
      const sameRow = Math.floor(idx / COLS) === Math.floor(i / COLS);
      if (!sameRow || tables[idx]!.occupants.length > 0) break;
      group.push(tables[idx]!);
    }
    if (group.length === n) return group;
  }
  return null;
}

export function runSeatingSystem(world: SimWorld): void {
  const { config, customers, tables, stats } = world;

  // ── Step 1: Decay satisfaction + collect customers wanting to leave ──────

  const toLeave: string[] = [];
  let queueLength = 0;

  for (const customer of customers.values()) {
    if (customer.state !== "queuing") continue;

    customer.satisfaction -= config.satisfactionDecayPerQueueTick;
    if (customer.satisfaction < 30) {
      toLeave.push(customer.id);
    } else {
      queueLength++;
    }
  }

  for (const id of toLeave) {
    const c = customers.get(id);
    if (c) {
      // They gave up in the queue without ever being seated — mark "abandoned"
      // so the revenue system does NOT bill them (only "leaving" pays).
      c.state = "abandoned";
      stats.totalCustomersLost++;
    }
  }

  if (queueLength > stats.peakQueueLength) {
    stats.peakQueueLength = queueLength;
  }

  // ── Step 2: Collect queuing customers, split by groupId ──────────────────

  const groups = new Map<string, CustomerAgent[]>();
  const solos: CustomerAgent[] = [];

  for (const customer of customers.values()) {
    if (customer.state !== "queuing") continue;

    if (customer.groupId === null) {
      solos.push(customer);
    } else {
      const members = groups.get(customer.groupId) ?? [];
      members.push(customer);
      groups.set(customer.groupId, members);
    }
  }

  // ── Step 3: Seat groups ───────────────────────────────────────────────────

  for (const [, members] of groups) {
    const groupSize = members.length;
    const needed = tablesForGroup(groupSize);

    // Case a: group fits at a single empty table
    if (needed === 1) {
      const singleTable = tables.find(
        (t) => t.occupants.length === 0 && t.capacity >= groupSize
      );
      if (singleTable) {
        for (const c of members) seatCustomer(c, singleTable);
        continue;
      }
    }

    // Case b/c: group needs N adjacent empty tables (2 for 5–6 pax, 3 for 7–8 pax)
    const tableGroup = findAdjacentEmptyGroup(tables, needed);
    if (tableGroup) {
      for (let i = 0; i < members.length; i++) {
        const tableIdx = Math.floor((i * needed) / members.length);
        seatCustomer(members[i]!, tableGroup[tableIdx]!);
      }
      continue;
    }

    // No fitting layout → group stays in queue
  }

  // ── Step 4: Seat solos ────────────────────────────────────────────────────
  // Solos may only sit at tables that:
  //   - have free seats
  //   - have NO group members (all current occupants must be solos, i.e. groupId === null)

  for (const solo of solos) {
    // Find a table with free seats that is either empty or occupied only by solos
    const table = tables.find((t) => {
      const freeSeats = t.capacity - t.occupants.length;
      if (freeSeats <= 0) return false;

      // If the table has any occupants, make sure NONE is a group member
      if (t.occupants.length > 0) {
        const hasGroupMember = t.occupants.some(
          (id) => customers.get(id)?.groupId !== null
        );
        if (hasGroupMember) return false;
      }

      return true;
    });

    if (table) {
      seatCustomer(solo, table);
    }
  }
}
