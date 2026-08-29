# Priority Queue
**Maintained by:** Ada (Project Manager)
**Last updated:** 2026-05-13

---

## Immediate (fix before anything new)

These items are quality gate failures or player-blocking defects. No new features ship until these are resolved.

### 1. Remove duplicate "Financials" heading
**Owner:** Priya + Maya
**Effort:** 5 minutes
**Why now:** Every player sees this on first load. It looks like a broken UI. It is the cheapest trust repair available.
- Remove the `<h3>Financials</h3>` inside FinanceSection.tsx. Let ControlPanel.tsx drive the heading.

### 2. Remove dead ControlPanel export (lines 70–133)
**Owner:** Priya + Maya
**Effort:** 30 minutes (delete + verify nothing breaks)
**Why now:** Dead code that duplicates state management is an active maintenance risk. Aran must run typecheck after deletion.

### 3. Replace raw "(?) " tooltip text with a styled icon
**Owner:** Priya
**Effort:** 1–2 hours
**Why now:** Three literal characters `(?)` are the most visible polish gap in the entire UI. Ivan called them "placeholder text that was never replaced." This is in Ivan's top-3 polish failures.

### 4. Fix contrast: bump text-gray-500 to text-gray-400 in TopBar
**Owner:** Priya
**Effort:** 30 minutes (global replace in relevant files)
**Why now:** WCAG AA failure (~3.5:1 vs. required 4.5:1). Accessibility issue that affects all users.

### 5. Fix MetricsBar null return — add placeholder strip
**Owner:** Maya
**Effort:** 30 minutes
**Why now:** Causes a visible layout shift when the simulation starts. A new player's first action (pressing Play) breaks the layout. This breaks trust immediately.

---

## Next Sprint

These are the highest-impact improvements available. They address Ivan's top 3 urgent issues and the most significant gaps in the Advanced Review Panel scores.

### Sprint Priority 1: Win/lose condition + resolution screen
**Owner:** Niran (sim hook) + Maya (resolution screen UI)
**Effort:** 3–5 days
**Impact:** Transforms the game from a demo to a game. Ivan rated this as his single most urgent improvement. Without it, the simulation runs autonomously with no stakes and no ending. Every other improvement competes for attention on a product that currently has no reason to care about.
**Deliverable:** Daily profit target (e.g., margin > 10% to survive). "Day Complete — You survived!" or "Bankrupt — Day Failed" resolution screen. Score logged to IndexedDB.

### Sprint Priority 2: Ambient audio — single looping background track
**Owner:** Lena (asset sourcing from Kenney.nl) + Maya (Phaser audio integration)
**Effort:** 1–2 days
**Impact:** Ivan states audio "does about 50% of the emotional work." The immersion score of 3/10 is primarily driven by silence. A single ambient loop (restaurant chatter, cutlery, soft music) from Kenney.nl free audio packs requires no original composition.
**Deliverable:** Ambient loop plays when simulation starts; arrival chime on customer entry; negative buzz when queue exceeds threshold.

### Sprint Priority 3: Plain-language slider labels + 5-step onboarding overlay
**Owner:** Priya (label rewrites) + Maya (overlay component)
**Effort:** 2–3 days
**Impact:** Directly addresses Ivan's top-3 urgent improvement. "upsellProb" → "Chance of upsell order." "Satisfaction Decay (Queue)" → "How fast customers get impatient while waiting." "45 ticks" → "45 ticks (~22 min)." Onboarding overlay: 5 steps, locked preset, first-run flag in localStorage.
**Deliverable:** All slider labels in plain English. Dwell time shows dual units. First-run overlay: "Welcome to your Thai buffet. Here's your ticket price. Here's your food cost. Press Start."

### Sprint Priority 4: Canvas idle state ("Press Start" prompt)
**Owner:** Maya
**Effort:** 1 day
**Impact:** The first thing a player sees is a black rectangle. This single change removes the dead first impression. The restaurant should be visible — tables, chairs, outdoor area — before the simulation starts.
**Deliverable:** Phaser canvas renders the static restaurant scene on load. An overlay text prompt: "Press Start to open your restaurant." Customers appear only after Play.

### Sprint Priority 5: Day progress bar + in-game clock
**Owner:** Maya (Phaser canvas) + Priya (TopBar)
**Effort:** 1–2 days
**Impact:** "I have no idea what time it is in-game" is Ivan's complaint. Without a clock or progress bar, the player cannot feel the rhythm of the day or build anticipation for the peak hour rush.
**Deliverable:** "12:30 PM" clock display in the canvas corner or TopBar. Progress bar showing "Day X% complete" in the TopBar.

### Sprint Priority 6: Add "(sim speed)" context label + group speed with playback controls
**Owner:** Priya
**Effort:** 2 hours
**Impact:** Closes the "speed of what?" ambiguity. Grouping speed buttons adjacent to playback controls makes the UI logic obvious.

---

## Backlog

These items are on the roadmap and requested by the product owner via the feature gap analysis, but are appropriately sequenced after the Immediate and Next Sprint priorities are complete.

| Item | Priority | Owner |
|------|----------|-------|
| Multi-day / session progression (Day 2, persistent capital) | High | Niran + Maya |
| Notification / alert toast system | High | Priya + Maya |
| Staff management (named roles, visible NPC staff sprites) | High | Niran + Lena + Maya |
| Upgrade system (purchasable between days) | Medium | Niran + Maya |
| Day/night cycle (sky tint, visual rhythm) | Medium | Maya + Lena |
| Weather effects on arrivals | Medium | Niran + Lena |
| Queue psychology (arrival rejection probability, visual rejected customer) | Medium | Niran + Maya |
| Supply chain / ingredient management | Medium | Niran + Maya |
| Customer review / reputation system | Medium | Niran + Dao |
| Group type differentiation (business, family, couples) | Medium | Niran |
| Achievement system | Medium | Dao + Maya |
| Named save/load UX improvements | Medium | Dao + Priya |
| Seat utilization chart | Medium | Dao |
| Customer satisfaction trend chart | Medium | Dao |
| Hourly traffic heatmap | Medium | Dao |
| Queue length over time chart | Medium | Dao |
| Contextual tooltip popovers (custom, not browser title) | Medium | Priya |
| Live P&L breakdown panel | Medium | Priya + Dao |
| Reset confirmation (two-step or confirm dialog) | Low | Maya |
| Keyboard shortcuts (Space, 1/2/3/4, R, G/A/V) | Low | Maya |
| Custom Tailwind token migration (buffet.gold, buffet.amber) | Low | Priya |
| Font stack (JetBrains Mono for number displays) | Low | Priya |
| Competition / rival restaurants | Low | Niran |
| Health / hygiene system | Low | Niran |
| Seasonal pricing multipliers | Low | Niran |
| Special event days (Songkran, Valentine's) | Low | Niran |
| Scenario challenge presets | Low | Priya + Niran |

---

## Ordering Rationale

**Rule 1 — Defects before features.** The duplicate heading, dead code, tooltip placeholder text, contrast failure, and layout shift are defects — not missing features. They ship with every build until fixed. The cost to fix each is under 2 hours. The cost of leaving them is Ivan's 3/10 polish score on every future review. They go first.

**Rule 2 — Stakes before depth.** Ivan's overall score is 4/10. His diagnosis is clear: no win condition, no audio, no plain-language controls. A player who leaves after 5 minutes never sees the group seating behavior or the financial model. The three items that retain a player long enough to discover the game's hidden strengths (win condition, audio, onboarding) have higher leverage than any feature addition.

**Rule 3 — Emotional layer before feature layer.** The roadmap has 34 items. None of them will matter if the game doesn't feel alive to a player. Audio, idle canvas state, and the day progress bar create the emotional atmosphere that makes players want to see more. These are infrastructure for player engagement, not cosmetic additions.

**Rule 4 — Product owner's explicit direction.** The product owner confirmed visual-first priority on 2026-05-13 (ADR-003). Sprint priorities 1–6 are all consistent with that direction. The multi-day progression and staff management systems are impactful but are correctly sequenced after the player-retention foundation is in place.

**Rule 5 — Dependency order.** Win/lose condition requires Niran to add a sim-engine hook before Maya can build the resolution screen. Audio requires Lena to source the Kenney.nl packs before Maya integrates them. Plain-language labels are Priya-only and can be parallelized with the audio and canvas work.
