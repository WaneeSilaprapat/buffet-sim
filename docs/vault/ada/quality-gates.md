# Buffet Sim — Quality Gate Records
**Maintained by:** Ada (Project Manager)
**Last updated:** 2026-05-13

Advanced Review Panel scoring. Formula: `Final = (Ivan × 0.40) + (Priya × 0.30) + (Aran × 0.30)`

---

## Cluster 1: Visual Environment — 2026-05-13
*(Tilemap, chairs, decorations, outdoor waiting zone)*

| Reviewer | Score | Rationale |
|----------|-------|-----------|
| Ivan (40%) | 6/10 | The indoor tile work is "decent" and the outdoor pavement adds authentic Thai restaurant context. Ivan notes the amber + dark palette is "intentional" and not generic. Deductions: the canvas is completely empty on load, which destroys the first impression; the unpolished "(?) " tooltip indicators are visible rough edges; the visual character sprites are "generic, less expressive" compared to Stardew Valley. Potential is acknowledged — execution is incomplete. Ivan realism score 6/10 is the strongest single signal for this cluster. |
| Priya (30%) | 7/10 | Three-layer depth system (bg-gray-950 / bg-gray-900 / bg-gray-800) is correctly implemented and creates visual hierarchy. Amber/gray theme is consistent. Issues: custom Tailwind tokens (buffet.gold, buffet.amber, buffet.green, buffet.red) are defined but never used — all color goes through default Tailwind scales, creating a maintainability gap. No font stack in tailwind.config.cjs — system fonts reduce immersion. Active tab border technique ("border-b-0") is unreliable across screen sizes. Overall layout architecture is sound; token hygiene needs work. |
| Aran (30%) | 8/10 | 109 tests pass. Typecheck clean. Map expansion (28×20), 4-seat chair slot system, and outdoor zone were all implemented without breaking the SimSnapshot contract or EventBus boundaries. Dynamic furniture rebuild (config:update listener) functions correctly. No crashes reported. Minor deduction for pixel-agents character assets saved to disk but not confirmed integrated into the live scene — integration test not yet verified. |
| **Final** | **6.8/10** | **NEEDS IMPROVEMENT** |

**Decision:** This cluster falls below the 7.0 gate. It does not fail because of structural problems — the architecture is sound and the tests pass. It fails because the visual environment is not communicating to the player. A 6/10 from Ivan on an environment that should be the first thing a player emotionally responds to is a gate failure.

### What works well
- Outdoor waiting zone is culturally authentic and grounded in real Thai restaurant behavior.
- The three-layer background depth system creates correct visual hierarchy.
- Amber color palette is a deliberate, distinctive choice that reads as warm and late-night Bangkok.
- Chair slot system (N/S/E/W) gives the indoor space a believable seating arrangement.

### Weaknesses remaining
- Canvas is dark and empty on load. There is no idle-state restaurant to look at before pressing Play. A player's first view of this game is a black rectangle.
- Custom Tailwind color tokens (buffet.gold, buffet.amber) are defined but unused — all code uses default Tailwind amber-* scales. This is dead configuration and a future inconsistency risk.
- Character sprites are generic. Ivan explicitly compared them unfavorably to Stardew Valley's expressiveness. Lena needs to differentiate the characters.
- No font stack defined. System fonts break the game-UI feel.
- Pixel-agents character asset integration is unconfirmed.

### Roadmap to 9/10
1. **Maya:** Add an idle-state restaurant scene on canvas before Play is pressed. Tables, chairs, ambient decorations visible. No customers yet — just the restaurant waiting. This alone removes the dead-black first impression.
2. **Lena:** Differentiate character sprites. Add at least one distinguishing visual element per customer type (hat, bag, different body type). This closes the gap with Stardew Valley's expressiveness.
3. **Priya:** Migrate all color references from `text-amber-300` to `text-buffet-amber` and declare the font stack in tailwind.config.cjs. Add `JetBrains Mono` for number displays.
4. **Maya:** Confirm pixel-agents character assets are integrated and rendering correctly. Write a scene integration test.
5. **Priya:** Fix active tab border to `border-b-2 border-amber-400` underline pattern.

---

## Cluster 2: Customer Behavior — 2026-05-13
*(Group seating, leave-together rule, directional eating animations)*

| Reviewer | Score | Rationale |
|----------|-------|-----------|
| Ivan (40%) | 7/10 | Ivan specifically calls out group table merges as "the coolest thing in the game" and "the single most charming and authentic moment." Directional eating ("customers face the table while eating") is noted as a "tiny detail, massive impact" and "the kind of thing that separates a screensaver from a simulation." Outdoor queuing on benches is "authentic." Deductions: the table merge bridge animation has no sound (chairs scraping would amplify the effect), and the bridge could be more visually prominent. Ivan also notes that group dynamics are partially implemented — groups don't yet differentiate behavior by type (business groups, families, couples). |
| Priya (30%) | 6/10 | The behavior systems work but are not well communicated to the player. The player cannot easily see that a "group" arrived — there is no group arrival notification or visual callout. The merge bridge appears, but a first-time player may not understand what it represents. No tooltip or annotation explains the group seating system. The leave-together rule (groups exit simultaneously) is invisible from the UI — the player sees customers leaving but cannot tell they are coordinating. Behavior fidelity is high; behavior legibility to the player is low. |
| Aran (30%) | 8/10 | 27 group-specific tests pass. Two bugs were found during development and fixed before this review (ADR-005 documents the resolution). The leave-together rule, adjacent table pairing, and atomic seating all function correctly under the test suite. Edge cases (group arriving when no adjacent tables free, group larger than pair capacity) are handled. No regressions introduced. Deduction: group behavior integration with the Phaser canvas has no dedicated E2E test — only unit-level coverage. |
| **Final** | **7.1/10** | **ACCEPTED** |

**Decision:** This cluster passes the gate. The simulation-layer implementation is excellent, and Ivan's genuine emotional response to the table merge bridge is the highest compliment this codebase has received. The acceptance is conditional on the weaknesses below being addressed in the next sprint.

### What works well
- Visual table merge bridge is the game's standout feature. Ivan's "hidden gem" designation is accurate — it is the moment where the game becomes more than a technical demo.
- Directional eating animations communicate that customers are people, not tokens. Realism score benefit is significant.
- Leave-together rule and atomic seating are mathematically correct and properly tested.
- Outdoor bench queuing is culturally accurate and visually grounded.

### Weaknesses remaining
- Behavior legibility is low. A player watching the simulation cannot easily understand that a group arrived, that they are waiting together, or that they will leave together. The simulation knows — the player does not.
- Group type differentiation is not yet implemented. Business groups, families, and couples behave identically in the current engine. Roadmap marks this as 🟡 Important.
- The merge bridge is visually static. There is no appear animation, no sound effect, no reinforcement that something special just happened.
- No E2E test covering the full Phaser rendering of group behavior.

### Roadmap to 9/10
1. **Maya + Niran:** Add a "Group arrived" visual signal — a subtle bubble or callout above the group as they enter. This costs almost nothing and makes the group system visible.
2. **Maya:** Add a brief appear animation to the merge bridge (scale from 0 to full width over 150ms) and hook it to an audio event (see Cluster 3 — audio is gating all emotional scores).
3. **Niran:** Implement group type differentiation: business groups (longer dwell, higher spend), families with children (shorter dwell, lower satisfaction threshold), couples (longer dwell, noise-sensitive).
4. **Aran:** Add E2E playwright test covering group arrival → table merge → bridge visible → leave-together → bridge disappears.

---

## Cluster 3: UI/UX Layout — 2026-05-13
*(3-column layout, TopBar, speed control, pre-sim modal)*

| Reviewer | Score | Rationale |
|----------|-------|-----------|
| Ivan (40%) | 3.5/10 | Ivan's readability score is 4/10 and usability score is 3/10 — this cluster drives both. The three-tab navigation is praised ("no manual needed"). The Setup Modal is called "genuinely good" — a pre-flight checklist moment that respects player decisions. Speed controls amber highlight is "clean." But the aggregate impression is damaging: "baseStaff", "upsellProb", "45 ticks", double "Financials" heading, raw "(?) " tooltip text, dark canvas on load with no prompt, no goal visible, no context for speed multipliers. Ivan's word: "a settings menu from a developer tool." Usability at 3/10 is a clear gate failure signal on this cluster. |
| Priya (30%) | 4/10 | Audit findings are extensive and specific. Critical problems: dead code (legacy ControlPanel export duplicates LeftPanel + RightPanel logic, nothing imports it); duplicate "Financials" heading (ControlPanel.tsx renders it, FinanceSection.tsx renders it again — visible bug to any player); "ticks" unit with no conversion throughout CustomerSection, FoodSection, and tooltips; MetricsBar compact mode returns null with no placeholder (TopBar silently collapses, layout shifts on sim start); custom Tailwind tokens defined but unused; contrast concern on text-gray-500 against bg-gray-900 (~3.5:1 vs. WCAG 4.5:1 requirement); tooltip indicator is raw "(?) " text characters. What works well (slider consistency, section header typography, margin traffic-light, SetupModal, MetricChip hierarchy) prevents a lower score. |
| Aran (30%) | 8/10 | Typecheck is clean. No crashes in the 3-column layout, TopBar, speed controls, or modal. EventBus wiring is correct. Speed multiplier passes through Web Worker without breaking SimSnapshot validation. The layout renders at target canvas dimensions (CANVAS_H 704px post-outdoor expansion). Deductions: dead code (legacy ControlPanel export) is a technical debt issue even if not a crash risk; null return in MetricsBar compact mode causes layout shift that is a functional regression for new users. |
| **Final** | **4.8/10** | **NEEDS IMPROVEMENT** |

**Decision:** This cluster fails the quality gate by a significant margin. A 4.8/10 is not a close call — this is the weakest cluster in the project. The underlying layout architecture is sound (Aran's 8/10 reflects that the code doesn't crash), but the player-facing quality of the UI is in genuine distress. Ivan's 3.5/10 combined with Priya's detailed audit of dead code, a11y failures, layout shifts, and developer-language labels make this the highest priority rework target in the project.

### What works well
- Three-tab navigation (Game / Analytics / Advisor) with emoji is unambiguous and requires no manual.
- Setup Modal (pre-flight checklist) is a genuine UX win that respects the player.
- Speed control amber highlight correctly shows active state.
- Slider component (label + live value + tooltip + min/max) is a solid, consistent pattern.
- Section header typography (text-xs uppercase tracking-wider) creates correct information hierarchy.
- Inline margin traffic-light (green/yellow/red backgrounds) gives immediate feedback without mental math.

### Weaknesses remaining
- **Double "Financials" heading:** ControlPanel.tsx and FinanceSection.tsx both render a Financials heading. Visible to every player on first load. Looks like a bug because it is one.
- **Dead ControlPanel export:** Lines 70–133 in ControlPanel.tsx duplicate LeftPanel + RightPanel logic. Nothing imports it. Active maintenance risk.
- **"ticks" everywhere without conversion:** CustomerSection, FoodSection, tooltips all show "45 ticks" with no real-world equivalent. Breaks realism and makes sliders uninterpretable.
- **No canvas idle state or prompt:** Canvas is dark on load with no "Press Play to start" message. Player has no prompt to act.
- **Technical slider labels:** "upsellProb", "baseStaff", "Satisfaction Decay (Queue)", "Peak Hour Multiplier" — these are config file keys, not game controls.
- **MetricsBar null return:** Causes visible layout shift when simulation starts. Needs placeholder.
- **Contrast failure:** text-gray-500 on bg-gray-900 is ~3.5:1. WCAG AA requires 4.5:1. Affects accessibility.
- **Raw "(?) " tooltip indicators:** Three literal characters. Unfinished appearance.
- **No speed context label:** "1× 2× 5× 10×" — speed of what? No label, no icon.
- **Reset with no confirmation:** Adjacent to Pause; one mis-click destroys a run with no warning.

### Roadmap to 9/10
1. **Priya + Maya (immediate):** Remove the duplicate Financials heading. Remove the dead ControlPanel export. These are one-line fixes with zero risk.
2. **Priya (immediate):** Replace "(?) " with a styled tooltip icon. Bump text-gray-500 to text-gray-400 throughout TopBar.
3. **Maya:** Add canvas idle state — restaurant visible with tables and chairs before Play is pressed; overlay text "Press Start to open your restaurant."
4. **Priya:** Add "ticks (≈ min)" dual-unit display to all dwell time references.
5. **Priya:** Add MetricsBar placeholder strip: "— Start simulation to see live metrics —" when snap === null.
6. **Priya:** Rename all technical slider labels to plain language per Ivan's examples.
7. **Maya:** Add Reset confirmation (two-step or confirm dialog).
8. **Priya:** Add "(sim speed)" label left of the speed buttons; group speed buttons adjacent to playback controls.
