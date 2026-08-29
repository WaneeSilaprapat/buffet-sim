# Phase 4 — Analytics Plan

**Date:** 2026-05-13  
**Goal:** Live Recharts dashboard + IndexedDB save/load. Gate: run sim, see live charts, compare 2 saved runs.

## New package: packages/analytics

```
packages/analytics/
├── package.json
├── pnl.ts              # 3-bucket P&L engine + break-even calc
├── store.ts            # IndexedDB via idb-keyval (save/load runs)
├── export.ts           # CSV + Obsidian MD export
└── charts/
    ├── Dashboard.tsx   # main container, subscribes to snapshots
    ├── RevenueChart.tsx
    ├── QueueChart.tsx
    ├── SatisfactionChart.tsx
    └── LaneChart.tsx
```

## UI integration

Add a tab system to App.tsx:
- Tab 1: Game view (Phaser canvas + control panel) — existing
- Tab 2: Analytics (charts dashboard) — new

Or: slide-up analytics panel below the game. Decision: tab system is cleaner.

## Charts (Recharts LineChart/BarChart)

| Chart | X-axis | Y-axis | Note |
|-------|--------|--------|------|
| Revenue vs Cost | tick | THB | Revenue line + totalCosts line + grossProfit area |
| Margin % | tick | % | Line + target zone (28-35%) shaded |
| Queue Length | tick | customers | Bar chart, red if > 10 |
| Satisfaction | tick | 0-100 | Line + danger zone < 30 |
| Food Lane Utilization | lane name | % capacity | Bar chart per lane |

## Data model

SnapHistory: array of SimSnapshot (last 500 ticks for live view)
SavedRun: { id, name, seed, config, snapshots[], savedAt }
Store: IndexedDB "buffet-sim" DB, "runs" object store (max 20 runs)

## P&L engine (pnl.ts)

Already have 3-bucket logic in sim-engine. Analytics pnl.ts wraps it for
display purposes:
- dailyProjection: extrapolate current run to full day
- breakEvenAnalysis: {breakEvenCustomers, currentCustomers, surplusDeficit}
- marginCategory: 'excellent' | 'good' | 'tight' | 'loss'

## Dependencies

recharts@^2.12, idb-keyval@^6.2
