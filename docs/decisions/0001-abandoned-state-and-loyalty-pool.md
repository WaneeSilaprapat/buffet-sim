# 0001 — Queue-abandon state, returning-customer pool, dwell & break-even fixes

Date: 2026-07-20
Status: accepted

## Context

Four correctness bugs were found in the sim engine, two of which required
contract changes (`CustomerState`, `SimConfig`) and are therefore recorded here
per CLAUDE.md rule 3.

## Decisions

### 1. New `CustomerState` value: `"abandoned"` (serious bug fix)

`seating.ts` marked queue-give-ups as `"leaving"`, and `revenue.ts` bills every
`"leaving"` customer — so people who never sat down were booked as full revenue
**and** full food cost. The longer the queue, the "better" revenue looked.

Fix: queue-abandoners are now marked `"abandoned"`. `revenue.ts` bills only
`"leaving"` (customers who were actually seated). `loyalty.ts` removes
`"abandoned"` customers with **no** visit credit and **no** departure count.

Contract impact: additive enum value in `CustomerState` + `CustomerStateSchema`.
Abandoned customers are removed before `buildSnapshot`, so the value never
appears in a `SimSnapshot`; consumers (Phaser/analytics) are unaffected.

### 2. Returning-customer pool via `SimConfig.returnRate` (loyalty was dead)

Customer ids embedded the tick (`c{tick}_{i}_{j}`), so no id ever recurred,
`visitHistory` never hit, and everyone was `bronze` forever.

Fix: **regulars pool** model. A solo arrival is, with probability
`config.returnRate`, a returning regular drawn (uniformly) from past diners not
currently in the restaurant — reusing their stable id so `visitHistory`
accumulates and tiers climb. Groups remain new each time. New field
`returnRate` added to `SimConfig` + schema + presets (default `0.25`).

Tuning note: the pool grows unbounded and picks uniformly, so with a large
customer base individuals return rarely — VIP is reachable but uncommon. Raise
`returnRate` (or later bias the pick toward frequent returners) to make regulars
build faster.

### 3. Actual dwell measurement (internal, no contract change)

`eating.ts` measured dwell as `config.avgDwellTimeTicks - remaining`, pinning
`avgDwellTicks` to the config median and ignoring the per-customer LogNormal
sample. The sampled dwell is now stored in a sim-engine-side
`SimWorld.assignedDwell` map (not on the snapshot) and used for the measurement,
with a fallback to the config median for test-injected customers.

### 4. Break-even uses realized revenue (internal, no contract change)

`simulation.ts` used raw `ticketPrice` as per-head revenue, ignoring the spend
multiplier (~1.85×) + loyalty + upsell — inflating break-even ~1.85×. It now
divides fixed costs by the realized average revenue per served customer
(`revenue / customersServed`), falling back to
`ticketPrice * 1.85 + expected upsell` before anyone is served.

Note: the Pareto spend cap (3.0 == the α=1.5 theoretical mean) was left as-is by
decision — only the break-even formula was corrected.

## Also fixed

`SimConfigSchema` was missing `waiterCount / waiterHourlyCost / chefCount /
chefHourlyCost`, so `validateConfig` stripped them in the worker path →
`NaN` staff wages / financials in the real app. Added to the schema.
