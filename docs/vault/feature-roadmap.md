# Feature Gap Analysis & Strategic Roadmap
**Date:** 2026-05-13
**Author:** Jess (Coordinator / Knowledge Base Agent)
**Purpose:** Identify what is missing for Buffet Sim to feel like a genuine modern simulation game, not a prototype.

Priority legend: 🔴 Critical (blocks "real game" feel) | 🟡 Important (meaningfully improves depth) | 🟢 Nice-to-have (polish layer)

---

## ✅ Completed

| Item | Completed | Notes |
|------|-----------|-------|
| Directional eating animations | 2026-05-13 (Session 3) | eat_up (frames 10-11), eat_right (frames 17-18), eat_down (existing); customers face table center while eating; flipX for left-facing |
| Outdoor waiting area | 2026-05-13 (Session 3) | MAP_H 20→22; rows 20-21 outdoor pavement; south wall at row 19 with entrance cols 12-15; queuing customers now appear outside — ADR-006 |
| Visual table merge (bridge indicator) | 2026-05-13 (Session 3) | Warm brown rectangle bridge between adjacent tables sharing a group; mergeOverlays Map per groupId; dynamic appear/disappear — ADR-007 |
| Dynamic table count visualization | 2026-05-13 (Session 3) | BuffetScene listens to config:update; furnitureLayer destroyed and rebuilt on tableCount change — ADR-007 |

---

## Current State Baseline

The player today can:
- Load a preset configuration (ticket price, costs, capacity)
- Start/pause/reset a simulation
- Watch pixel-art customers walk in, queue, sit, and leave
- Observe 6 live metrics (revenue, margin, served, queue, satisfaction, lost)
- View analytics charts in a separate tab
- Get AI advisor feedback via the Advisor tab

The player **cannot**:
- Change anything while the simulation is running and see effects in real time (most sliders affect the next run)
- Make mid-game decisions (hire staff, change menu, run a promotion)
- Fail or succeed — there is no win/lose condition
- Progress over time — there is no day-2, week-2, or season progression

---

## Missing Gameplay Loops

### 🔴 No mid-run decision making
The simulation runs autonomously. Sliders change config for the *next* run, not the current one. The player is a passive observer, not a manager.

**What to add:**
- "Panic button" actions: `[Open extra lane]`, `[Call in extra staff]`, `[Offer discount today]` — these trigger immediate sim-engine events mid-tick.
- These decisions should have a cost (e.g., calling in extra staff costs ฿2,000) and a cooldown.

### 🔴 No win/lose conditions or goals
Without a goal, there is no game — only a screensaver.

**What to add:**
- Daily profit target: "End the day with margin > 15%"
- Survival challenges: "Serve 200 customers without losing more than 10"
- Growth targets: "Hit ฿100,000 revenue in 7 days"
- A "You survived Day 1!" / "Bankrupt — game over" resolution screen.

### 🔴 No multi-day / session progression
Every run starts from zero with the same config. There is no "Day 2".

**What to add:**
- Persistent session state: profit from Day 1 carries into Day 2 as available capital.
- Compounding consequences: high satisfaction on Day 1 → more arrivals on Day 2.
- A 7-day "week" loop with increasing difficulty (rent due on Day 7).

### 🟡 No upgrade system
The player cannot invest profits into improvements.

**What to add:**
- Upgrades purchasable between days: "Add food lane" (฿15,000), "Upgrade seating" (+20 seats, ฿25,000), "Hire additional server" (-satisfaction decay, ฿8,000/day).
- Each upgrade visible on the Phaser canvas (new tile, new NPC).

### 🟡 No event-driven variation
Every day is statistically identical (same Poisson λ, same distributions).

**What to add:**
- Random daily events: "Online food blogger visits today — satisfaction affects review reach", "Public holiday — +60% arrivals but +30% food cost".
- Monthly events: "Rent renewal — price increases 10%", "Health inspection — pass/fail".

---

## Missing Immersion Features

### 🔴 No audio
The game is completely silent. Sound is disproportionately powerful for immersion.

**What to add:**
- Ambient restaurant background noise loop (chatter, cutlery, soft music).
- Arrival chime when a customer enters.
- Negative event sound (buzz/warning) when queue exceeds threshold.
- All audio from free Kenney.nl audio packs to match existing asset philosophy.

### 🟡 Day/night cycle
The simulation runs in a timeless vacuum. No visual indication of time of day.

**What to add:**
- Sky background tint in the Phaser canvas that shifts from pale yellow (morning) to amber (lunch peak) to deep orange (dinner peak) to dark blue (closing time).
- Clock display on canvas or TopBar showing in-game time ("12:30 PM").

### 🟡 Weather effects on arrivals
Real Thai restaurants are heavily affected by rain.

**What to add:**
- Random weather state per day: Sunny (+0% arrivals), Cloudy (no effect), Rainy (-20% walk-in arrivals, +10% dwell time — customers don't want to leave).
- Visual: rain particle layer on the Phaser canvas, a weather icon in the TopBar.

### 🟢 Special event days
**What to add:**
- Songkran (Thai New Year): arrivals ×2.5, festive tile overlay.
- Valentine's Day: group size skews toward couples (size=2), premium spend multiplier +20%.
- Public holiday (standard): arrivals ×1.8, food cost +15% (suppliers charge more).

---

## Missing Management Systems

### 🔴 Staff management
Staff is currently a single monthly cost slider (`baseStaff`). No individual staff agents exist in the Phaser canvas. There is no way to manage who is working.

**What to add:**
- Staff roster: 3–8 named staff roles (Server, Cook, Cashier, Cleaner).
- Each role has a daily cost and a sim-engine multiplier effect (e.g., adding a Cook increases food lane refill rate).
- Fatigue system: staff satisfaction drops during peak hours; overtime costs apply.
- Phaser: staff NPC sprites visibly moving food trays, cleaning tables.

### 🟡 Supply chain / ingredient management
Food cost is a single percentage slider. There is no concept of what food *is* being served.

**What to add:**
- 4–6 food categories (proteins, vegetables, desserts, drinks, premium items).
- Each category has a stock level that depletes as customers visit food lanes.
- Supplier orders placed between days; urgent orders cost 20% more.
- Running out of a premium item triggers satisfaction loss and is visible in Phaser (empty tray animation).

### 🟡 Menu design
The player has no concept of what the menu contains — only food cost as a percentage.

**What to add:**
- Menu screen: toggle items on/off, see estimated food cost impact.
- "Signature dish" system: one premium item drives upsell probability.
- Seasonal menu: some items only available in certain months (affects customer attraction).

### 🟡 Customer review / reputation system
Satisfaction score exists but has no persistent consequence. A day with 40% satisfaction looks identical on Day 2 to a day with 90%.

**What to add:**
- Daily "review score" (1–5 stars) calculated from satisfaction distribution.
- Reputation score accumulates across days and affects arrival lambda.
- Bad reviews can be "repaired" by running promotions (cost: ฿5,000 → +0.3 star recovery).

### 🟢 Competition (rival restaurants)
**What to add:**
- 1–3 rival restaurants with their own visible pricing (shown in a competitor panel).
- Arrival lambda partially shifts based on relative price/quality positioning.
- Rival can run promotions that temporarily steal customers.

---

## Missing Realism Systems

### 🟡 Queue psychology
Currently customers queue regardless of queue length. In reality, a long visible queue deters new arrivals.

**What to add:**
- Arrival rejection probability: `P(reject) = clamp(queueLength / maxWillingToWait, 0, 1)` where `maxWillingToWait` is configurable.
- Visual: rejected customers walk to the entrance, pause, and walk away with a `?` bubble.
- This creates a genuine feedback loop — bad seating efficiency → long queue → lost customers → lower revenue.

### 🟡 Group dynamics
Groups vs. solo diners already exist in the config (soloRatio, avgGroupSize) but the sim treats them identically for satisfaction and behavior.

**What to add:**
- Groups wait for the slowest member at the food lane (leave-together rule — partially designed in ADR 005).
- Business groups dwell longer (+30%) and spend more (upsell probability ×1.5).
- Families with children: shorter dwell time, lower satisfaction threshold before leaving, do not return.
- Romantic couples: longer dwell, high sensitivity to ambient noise/crowding.

### 🟡 Repeat customers / loyalty
`loyalCustomers` field exists in the sim but is not surfaced in the UI.

**What to add:**
- Loyalty tier display: Bronze/Silver/Gold based on visit frequency.
- Loyalty members: arrive more predictably (lower Poisson variance), have higher baseline satisfaction.
- Loyalty rewards cost (free dessert = -฿30/loyal customer) vs. benefit (guaranteed arrival).

### 🟢 Health / hygiene system
**What to add:**
- Hygiene score that decays as customers increase (more traffic = harder to keep clean).
- Cleaning actions between days (cost) maintain hygiene.
- Low hygiene → random "health incident" event → temporary closure penalty.

### 🟢 Seasonal pricing
**What to add:**
- Month-by-month multipliers on arrivalLambda (Thai school holidays = peak, rainy season = trough).
- Suggested price adjustments shown in the advisor.

---

## Missing UX Features

### 🔴 Onboarding / tutorial
See UX audit — there is zero guidance for a new player. The app opens to an array of sliders with no context.

**What to add:**
- First-run detection (localStorage flag).
- 5-step guided overlay: (1) "This is your restaurant", (2) "Set your ticket price", (3) "Press Start", (4) "Watch customers arrive", (5) "Check your margin".
- Tutorial uses a locked preset so the player cannot accidentally misconfigure.

### 🔴 Goals and win conditions
No goals, no stakes, no game.

See "Missing Gameplay Loops" — this is the same root issue. Goals and win conditions are the minimum viable addition.

### 🟡 Save / load named sessions
IndexedDB save/load exists (Phase 4) but the UX for it is unclear from the codebase.

**What to add:**
- Named save slots in a sidebar: "Budget Restaurant - Day 3", "Premium Experiment".
- Auto-save at end of each day.
- Export run as JSON for sharing.

### 🟡 Achievement system
**What to add:**
- 15–20 achievements: "First Profitable Day", "Served 500 customers", "Never lost a customer", "Hit 90% satisfaction".
- Achievement toast notification on unlock.
- Achievement panel in Analytics tab.

### 🟡 Time controls UI clarity
Speed buttons (1×/2×/5×/10×) exist but there is no indication of what "1×" means in real-world time.

**What to add:**
- Tooltip on each speed button: "1× = 1 game hour per 10 seconds", "10× = 1 day in ~30 seconds".
- Visual progress bar showing how far through the current day the sim is.

### 🟡 Notification / alert system
**What to add:**
- Real-time toast notifications for key events:
  - `"⚠ Queue at 18 — consider opening a second seating lane"`
  - `"🔴 Food lane empty — satisfaction dropping fast"`
  - `"✅ Profitable day! Margin at 24%"`
- Dismissable, auto-expires after 5 seconds.

### 🟢 Keyboard shortcuts
**What to add:**
- `Space` = Play/Pause
- `1/2/3/4` = set speed to 1×/2×/5×/10×
- `R` = Reset (with confirmation)
- `G/A/V` = switch tabs

---

## Missing Analytics Features

### 🟡 Hourly traffic heatmap
**What to add:**
- Bar chart or heatmap showing customer arrivals by in-game hour (6AM–10PM).
- Highlights peak hours vs. dead periods.
- Helps player tune `peakHourMultiplier` and `customersPerDay`.

### 🟡 Seat utilization rate
**What to add:**
- Chart: (seats occupied / maxSeats) over time.
- Ideal utilization: 70–85%. Below 50% = oversized restaurant. Above 95% = bottleneck.
- Directly actionable: shows whether to expand or reduce seating.

### 🟡 Customer satisfaction trend
**What to add:**
- Line chart of `avgSatisfaction` over the course of a day.
- Annotated with queue spikes — lets player see correlation between queue length and satisfaction drop.

### 🟡 Revenue per customer chart
**What to add:**
- Shows effective revenue per customer (including upsell) vs. ticket price.
- Helps tune upsell probability.

### 🟡 Queue length over time
**What to add:**
- Area chart of queue length throughout the day.
- Critical for diagnosing peak-hour bottlenecks.

### 🟢 Food lane usage comparison
**What to add:**
- Per-lane visit counts (when multi-lane is implemented).
- Identifies underused lanes (candidate for menu reduction) and overused lanes (restock priority).

---

## Missing Onboarding

### 🔴 First-time player guidance
**What to add:**
- Welcome modal on first load: short description of the game objective.
- Guided tour of the three panels: Left (financials), Center (restaurant view), Right (customer/food settings).
- Auto-loaded "starter" preset with conservative, profitable settings.

### 🟡 Contextual tooltips on sliders
Tooltips exist (`title` attribute) but require hover and show plain browser tooltips.

**What to add:**
- Custom tooltip popovers using a small floating `<div>` positioned relative to the `(?)` indicator.
- Include units and a real-world example: "Peak Hour Multiplier: At 2.0×, lunchtime arrivals double. Thai casual buffets typically run 1.8–2.2."

### 🟡 "What does this number mean?" explanations
**What to add:**
- Expandable info sections below each metric in MetricsBar.
- Example: clicking on "Margin 12.3%" expands to show the P&L breakdown formula.

### 🟢 Preset scenario challenges
**What to add:**
- Scenario mode: fixed presets with specific goals.
- "Budget Challenge": ฿199 ticket, 300 customers, hit 10% margin.
- "Luxury Run": ฿1,499 ticket, 80 customers, keep satisfaction > 80%.
- "Survive the Weekend": double arrivals, maintain < 5 lost customers.

---

## Summary Priority Matrix

| Priority | Count | Items |
|----------|-------|-------|
| 🔴 Critical | 7 | Mid-run decisions, win/lose conditions, multi-day progression, audio, onboarding, staff management, first-time guidance |
| 🟡 Important | 18 | Upgrade system, events, day/night, weather, supply chain, menu, reviews, queue psychology, group dynamics, loyalty UX, save/load UX, achievements, time clarity, notifications, hourly heatmap, seat utilization, satisfaction trend, contextual tooltips |
| 🟢 Nice-to-have | 9 | Competition, health/hygiene, seasonal pricing, special event days, food lane usage, scenario challenges, keyboard shortcuts, "explain this number", repeat customer tiers |

**Recommended immediate next steps:**
1. Add win/lose condition to give every run stakes.
2. Add 5-step onboarding overlay (low effort, highest new-user impact).
3. Implement notification/alert system for queue and empty lane events.
4. Add a day-progress bar to the TopBar so time feels real.
