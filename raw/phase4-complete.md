# Phase 4 — Complete

**Date:** 2026-05-13  
**Status:** DONE. Gate passed.

## What was built

| File | Purpose |
|------|---------|
| `packages/analytics/package.json` | Package: recharts, idb-keyval, react |
| `packages/analytics/pnl.ts` | calcPnL() → PnLSummary with margin category, break-even, daily projection; snapToChartPoint(); trimHistory() |
| `packages/analytics/store.ts` | IndexedDB via idb-keyval: saveRun, listRuns, loadRun, deleteRun, auto-prune at 20 runs |
| `packages/analytics/export.ts` | exportCSV(), exportObsidianMD(), exportXLSX() (SpreadsheetML — no extra deps) |
| `packages/analytics/charts/RevenueChart.tsx` | Revenue + TotalCosts + GrossProfit area; compare run overlay |
| `packages/analytics/charts/MarginChart.tsx` | Margin % with green target zone (28-35%) shaded |
| `packages/analytics/charts/QueueChart.tsx` | Bar chart, red≥10/amber≥5/blue |
| `packages/analytics/charts/SatisfactionChart.tsx` | Area chart with red danger zone <30 |
| `packages/analytics/charts/LaneChart.tsx` | Horizontal bar per food lane (live snapshot data) |
| `packages/analytics/charts/Dashboard.tsx` | Full dashboard: P&L summary cards + 5 charts + save/compare/export UI |
| `packages/ui/src/App.tsx` | Tab system: 🎮 Game tab + 📊 Analytics tab |

## Gate results
- `pnpm typecheck` ✓ 0 errors
- `pnpm test` ✓ 82/82 tests
- Vite serves 200 at http://localhost:5173

## Features working
- **5 live charts** updating from EventBus `snapshot:update`
- **P&L summary**: Revenue, TotalCosts, GrossProfit, Margin%, Served, Break-Even, Projected Day
- **IndexedDB save/load**: name a run, save it, reload later (persists across page refresh)
- **Compare mode**: load a saved run alongside live data — shown as dashed purple overlay on Revenue, Margin, Satisfaction charts
- **Export**: CSV (raw data), Obsidian MD (formatted summary note), Excel XML (SpreadsheetML)
- **Tab navigation**: 🎮 Game ↔ 📊 Analytics

## Gotchas learned
- `exactOptionalPropertyTypes: true` requires `T | undefined` not just `T` for optional props that receive `value?.prop`
- analytics package needs `react` in its own package.json (not just peer deps) for tsx compilation
- App.tsx import path from `packages/ui/src/` to `packages/analytics/charts/`: `../../analytics/charts/Dashboard.js`
- recharts `<Area data={compareData}>` — when data is undefined, recharts silently skips rendering (safe)
- idb-keyval `keys()` returns `IDBValidKey[]` not `string[]` — need `String(k)` comparison in store.ts

## To run
```bash
pnpm --filter @buffet/ui dev
# Open http://localhost:5173
# Click 📊 Analytics tab to see live charts
```
