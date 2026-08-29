import type { SavedRun } from "./store.js";
import type { ChartPoint } from "./pnl.js";

// ─── CSV ────────────────────────────────────────────────────────────────────
export function exportCSV(run: SavedRun): void {
  const header = "tick,revenue,totalCosts,grossProfit,marginPct,queueLength,satisfaction,customersServed,customersLost";
  const rows = run.history.map((p) =>
    [p.tick, p.revenue, p.totalCosts, p.grossProfit,
     p.marginPct.toFixed(1), p.queueLength, p.satisfaction.toFixed(1),
     p.customersServed, p.customersLost].join(",")
  );
  const csv = [header, ...rows].join("\n");
  downloadText(`buffet-sim-${run.name.replace(/\s+/g, "_")}.csv`, csv, "text/csv");
}

// ─── Obsidian Markdown ───────────────────────────────────────────────────────
export function exportObsidianMD(run: SavedRun): void {
  const fin = run.finalSnap.financial;
  const stats = run.finalSnap.stats;
  const d = new Date(run.savedAt).toISOString().split("T")[0];

  const md = `---
tags: [buffet-sim, analytics]
date: ${d}
seed: ${run.seed}
preset: ${run.config.ticketPrice}฿/person
---

# ${run.name}

## Summary

| Metric | Value |
|--------|-------|
| Revenue | ฿${fin.revenue.toLocaleString()} |
| Total Costs | ฿${fin.totalCosts.toLocaleString()} |
| Gross Profit | ฿${fin.grossProfit.toLocaleString()} |
| Margin % | **${fin.marginPct.toFixed(1)}%** |
| Customers Served | ${fin.customersServed} |
| Customers Lost | ${stats.totalCustomersLost} |
| Peak Queue | ${stats.peakQueueLength} |
| Avg Satisfaction | ${stats.avgSatisfaction.toFixed(1)}/100 |
| Break-Even Customers | ${fin.breakEvenCustomers} |

## Config

- Ticket price: ฿${run.config.ticketPrice}
- Customers/day: ${run.config.customersPerDay}
- Food cost: ฿${run.config.foodCostPerCustomer.toFixed(0)}/customer
- Seed: \`${run.seed}\`

## Notes

>

`;
  downloadText(`buffet-sim-${run.name.replace(/\s+/g, "_")}.md`, md, "text/markdown");
}

// ─── Simple XLSX (SpreadsheetML format — opens in Excel without extra deps) ──
export function exportXLSX(run: SavedRun): void {
  const cols = ["tick","revenue","totalCosts","grossProfit","marginPct","queueLength","satisfaction","customersServed","customersLost"] as const;
  type Col = typeof cols[number];

  const headerRow = cols.map((c) => `<Cell><Data ss:Type="String">${c}</Data></Cell>`).join("");
  const dataRows = run.history.map((p: ChartPoint) => {
    const cells = cols.map((c) => {
      const v = p[c];
      return `<Cell><Data ss:Type="Number">${typeof v === "number" ? v : 0}</Data></Cell>`;
    }).join("");
    return `<Row>${cells}</Row>`;
  });

  const xml = `<?xml version="1.0"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
          xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="SimData">
    <Table>
      <Row>${headerRow}</Row>
      ${dataRows.join("\n      ")}
    </Table>
  </Worksheet>
</Workbook>`;

  downloadText(
    `buffet-sim-${run.name.replace(/\s+/g, "_")}.xml`,
    xml,
    "application/vnd.ms-excel"
  );
}

// ─── Bulk summary CSV (one row per run) ──────────────────────────────────────
export function exportSelectedCSV(runs: SavedRun[]): void {
  const header = "name,date,revenue,totalCosts,grossProfit,marginPct,customersServed,customersLost,avgSatisfaction,peakQueue,ticketPrice,seed";
  const rows = runs.map((r) => {
    const fin   = r.finalSnap.financial;
    const stats = r.finalSnap.stats;
    const d     = new Date(r.savedAt).toISOString().split("T")[0];
    return [
      `"${r.name}"`, d,
      fin.revenue, fin.totalCosts, fin.grossProfit,
      fin.marginPct.toFixed(1),
      fin.customersServed, stats.totalCustomersLost,
      stats.avgSatisfaction.toFixed(1), stats.peakQueueLength,
      r.config.ticketPrice, r.seed,
    ].join(",");
  });
  downloadText("buffet-sim-selected-runs.csv", [header, ...rows].join("\n"), "text/csv");
}

// ─── Copy runs summary to clipboard ──────────────────────────────────────────
export async function copyRunsSummary(runs: SavedRun[]): Promise<void> {
  const header = ["Name", "Date", "Revenue", "Margin%", "Served", "Lost", "Satisfaction"].join("\t");
  const rows = runs.map((r) => {
    const fin   = r.finalSnap.financial;
    const stats = r.finalSnap.stats;
    const d     = new Date(r.savedAt).toLocaleDateString();
    return [
      r.name, d,
      `฿${fin.revenue.toLocaleString()}`,
      `${fin.marginPct.toFixed(1)}%`,
      fin.customersServed,
      stats.totalCustomersLost,
      `${stats.avgSatisfaction.toFixed(0)}/100`,
    ].join("\t");
  });
  await navigator.clipboard.writeText([header, ...rows].join("\n"));
}

function downloadText(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
