# Buffet Sim — Reference

Load this file only when working on financials, distributions, assets, or phase gates.

## Financial model (3-bucket P&L)

```
Revenue = (ticketPrice × customersServed) + (upsellProb × upsellValue × customersServed)
Fixed   = rent + baseStaff + insurance
Variable = customersServed × (foodCostPerCustomer + wasteCostPerCustomer)
SemiVar = utilitiesBase + (customersServed × utilitiesPerCustomer) + overtime
Margin% = (Revenue - Fixed - Variable - SemiVar) / Revenue × 100
```

## Distribution rules

- Arrivals: Poisson(λ) × peakHourMultiplier
- Dwell time: LogNormal(μ, σ)
- Spend multiplier: Pareto(α=1.5, min=1.0)
- All in `packages/shared/distributions.ts`

## Phase gates

- **Phase 1:** `pnpm typecheck` and `pnpm test` both exit 0.
- **Phase 2:** 1000-tick run with 100 agents produces valid SimSnapshot every tick. Margin matches manual spreadsheet.
- **Phase 3:** Player sees customers walking, can change ticket price via slider.

## Asset notes

Kenney.nl free packs (placeholders). All 16×16 tiles.
Atlas: `assets/sprites.png` + `assets/sprites.json`. Tilemap: `assets/tilemap.json` (Tiled format).

## Thai buffet pricing tiers

| Tier | THB/person |
|------|-----------|
| Budget | ฿199–299 |
| Mid-range | ฿399–599 |
| Premium | ฿799–1,299 |
| Luxury | ฿1,500–3,000 |

Food cost target: 28–35% of ticket price. Danger zone: >45%.
