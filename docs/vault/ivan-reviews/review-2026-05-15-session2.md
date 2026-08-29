# Ivan's Review — 2026-05-15 (Session 2)

> Reviewing after: table slide animation, waiter NPC patrol system, grouped queue positioning, combined-table seating (2 merged = 6 seats), staff cost config.

---

## First Impression (0–10 seconds)

I open the game, press Start, and within ten seconds something happens that has never happened before in this project: I see a waiter walking across the restaurant floor. Just casually moving from the food counter toward a table, then drifting back. I watch it for a moment and forget I was supposed to be checking the queue. That single walking sprite — tinted slightly warm gold to distinguish staff from customers — does more for the feeling of "this is a real restaurant" than anything else I have seen in this project so far.

Then a group of six people arrives. I watch them move to the outdoor queue, and for the first time the queue looks like an actual queue: the six of them stand close together in a cluster, and there is a visible gap before the next group. Then when they get seated, the two tables they need actually **slide toward each other**. I can see the movement. I hear nothing — still completely silent — but I see the tables move, bump together, and the group fills in around both. That is the moment I have been waiting for. The restaurant feels physical. Things move. Stuff happens. Tables are not decorations anymore.

---

## What I Like

**The table slide animation.** I am not going to undersell this. Watching two tables physically pull toward each other when a large family sits down is the most satisfying visual event this game has produced. It is not a rectangle appearing between them. The tables actually move. They stop close together, and the group fills the chairs around the merged configuration. When the group leaves and the tables drift back apart, it is a small moment of visual punctuation — the restaurant resetting, ready for the next group. This is exactly what the game needed. Authentic, physical, visible.

**Waiters walking around.** Before today the canvas showed customers and nothing else. The restaurant looked abandoned from the staff side. Now there are people in there doing things — or at least visibly moving between areas as though doing things. The warm gold tint on the waiter sprites makes them visually distinct from customers at a glance. At 3× speed, watching the waiters cross-cross the floor while customers eat is genuinely charming. The restaurant feels staffed and alive.

**Grouped queue positioning.** Couples stand side by side. A family of four clusters together. There is a gap before the next group. This is such a natural, human thing and I am embarrassed it took this long to implement — but now that it is done, the outdoor waiting area looks like an actual queue outside a Thai buffet. I have seen queues exactly like this outside MK restaurants. The gap between groups is small but it communicates everything. I can read the queue at a glance: "two couples, one family of four, one solo."

**Staff cost configuration.** The Simulation panel now has "Waiters" and "Chefs" with hourly wages. ฿60/hr for a waiter, ฿75/hr for a chef — these are real Bangkok numbers (maybe slightly low but in the right range). Setting 4 waiters and 3 chefs and watching the margin in the top bar drop in real time is the first time the staffing decision has felt like an actual business decision. Before, "baseStaff" was a single meaningless slider. Now I can think: "do I hire 3 waiters or 4? Can I afford the extra ฿720/day?"

**The combined-table seating model.** 1 table = 4 seats. 2 merged = 6. 3 merged = 8. I can feel this logic at work when I watch large groups get seated. A family of six cannot fit on one table — but two tables slid together give them exactly the six sides they need. A party of eight gets three tables. This matches real Thai buffet behavior exactly. In Thai group dining culture, tables being pushed together for large families is one of the defining visual signatures of the experience. This game now models that correctly.

---

## What Bothers Me

**The waiters have no purpose.** They walk. They walk back. They walk to another table. They have no relationship to anything happening in the simulation. A waiter never approaches a table when a customer sits down. A waiter never goes to the food counter when a food lane runs empty. A waiter never visibly clears a table after a group leaves. Right now the waiter sprites are decorative movement — atmosphere, not behavior. That is better than nothing, but it creates a cognitive dissonance: I can see a food lane flashing red (empty!) while a waiter walks right past it without stopping. That makes the waiter feel like a ghost, not a staff member.

**The waiters spawn near the top of the screen and never go outside.** The outdoor waiting area — where customers queue on benches — has no staff presence at all. In a real Thai buffet, someone stands at the entrance to manage the queue, hand out menus, or call tables. The outdoor area is the most visible part of the restaurant from a customer's perspective and it is completely staffless. Even one waiter occasionally walking to the entrance would feel right.

**Still no audio.** Third review. Third time. The table slide animation begs for a sound — chairs scraping on tile, a soft wooden thud as the tables come together. The waiter walking begs for footstep audio or ambient chatter. The food lane going empty begs for a kitchen bell or a worried "kling" sound. The silence is now more painful than it was before, because the visual work has gotten good enough that the absence of audio is the most obviously missing thing. I am no longer noticing visual gaps. I am noticing sound gaps.

**The waiter count slider goes up to 20.** At 20 waiters, the canvas becomes crowded with golden sprites all walking in different random directions. It looks like a fire drill, not a restaurant. A realistic cap for the visible canvas is 6–8 waiters. Beyond that, performance aside, the visual chaos undermines the atmosphere. Add a note: "recommended: 2–6 for typical restaurants."

**Groups in the queue can still overflow messily.** If there are 8 or 9 groups all queuing at once, the group positioning algorithm wraps them back to the start of the row. The overflow behavior creates two "rows" of groups stacked on top of each other in the outdoor area. It is not terrible but it is noticeable. A second clear queue lane (row 21 properly used as overflow) would handle this better.

**The staff configuration section is buried inside "Simulation."** I open the right panel looking for staff management and I see "Customers" and "Food & Service." The Simulation section at the bottom has Seed, Seating Capacity, Table Count, and then... suddenly Waiters and Chefs. This is a categorization problem. Staff belongs in a section called "Staff" or at least "Costs & Staff" — not inside a section labeled "Simulation." A first-time player would never look for "how many waiters do I have" under a section called "Simulation."

**No goal shown anywhere still.** I said this last time. The daily target — "Survive with margin > 15%" — is still not displayed anywhere on screen before or during the run. I now have a resolution modal that tells me if I won or lost. But during the run, I don't know what I'm aiming for. A single line in the TopBar — "Goal: margin > 15%" — would give every number in the metrics bar meaning.

---

## What's Missing That I Expected

**Waiters interacting with tables.** When a group finishes and leaves, the table should look "dirty" (a subtle visual change) and a waiter should walk over, briefly pause, and the table returns to "clean." This 3-second animation loop is the visual heartbeat of a restaurant. Every restaurant game does this. Buffet Sim now has waiters. The next step is having them do something.

**A "hire/fire" mechanic between days.** Since staff now has a daily cost, I expected a "Day complete — you have ฿8,400 profit — hire another waiter for ฿720/day?" decision in the resolution modal. The data is there. The cost model is there. The only missing piece is the prompt. Multi-day progression needs this moment.

**Sound.** Still not here. I have accepted it at this point but it remains the single biggest gap.

---

## Comparison to Real Games

**Diner Dash / Overcooked:** In both of these games, staff movement is purposeful. Every animation serves a function — carrying food, clearing plates, taking orders. Buffet Sim's waiters are now decorative. That is a meaningful step backward from the standard those games set, even though Buffet Sim is a different type of game. The difference: when a waiter walks past a crying customer in Diner Dash, you feel guilt. When a waiter walks past a red food lane in Buffet Sim, you feel nothing — because the waiter has no relationship to the food lane.

**Stardew Valley:** The moment I saw the tables slide together I thought of Stardew Valley's furniture placement animations — the little wiggle when you place a piece of furniture, the satisfying way everything snaps into place. The table slide has that same quality of "this world is physical, things have weight." Stardew's secret is that every object in the world responds to your actions. Buffet Sim's tables now respond to the simulation. That is real progress toward that feeling.

**Cook, Serve, Delicious:** This game uses visual busyness to communicate chaos — when the restaurant is slammed, the screen feels overwhelming, and you feel that in your body. Buffet Sim is starting to approach this. With 4 waiters walking, 20 customers eating, and a merged-table group filling the back of the room, the canvas is genuinely busy. It communicates "this is a functioning, active restaurant" in a way it could not one session ago.

---

## Ratings

| Dimension | Score (1–10) | Comment |
|-----------|-------------|---------|
| Beauty | 6 | Waiters add life to the canvas. Table slide animation is visually elegant. Still no audio, still no custom font, still placeholder art. But the overall scene is noticeably richer than last session. |
| Immersion | 7 | **Biggest improvement this session.** Tables sliding together + grouped queue + waiters patrolling = the restaurant finally feels like a place where things happen. Capped at 7 until there is audio. |
| Readability | 5 | Metrics are readable. Staff section is misplaced (buried in Simulation). Still no goal displayed during run. |
| Usability | 5 | Staff config works but is hard to find. Waiter count with no max guidance (up to 20 = chaos). No goal visible on screen. |
| Emotional feel | 7 | Watching tables slide together when a family sits down genuinely moved me. The waiters patrolling add warmth. Toast notifications add tension. This is the highest this score has been. |
| Realism | 8 | Grouped queue is authentic. Combined-table seating is accurate. Waiters walking around is real. This is now the strongest dimension. The only missing piece is purposeful waiter behavior. |
| Comfort/Pacing | 6 | Day progress bar helps. Table animations add rhythm. Still feels slightly mechanical without audio. |
| Polish | 6 | Table slide is polished. Queue grouping is polished. Staff section placement is not polished. Waiter overflow at count 20 is not polished. Resolution modal still lacks "what to fix" hint. |
| Desire to return | 7 | I want to set up a restaurant with 4 waiters, a large group seating configuration, and watch the tables merge and separate all day. There is something genuinely satisfying about this now. I want to see if I can hit "Excellent Day!" |
| **Overall** | **6.3** | The gap between "simulation tool" and "game worth playing" is closing. This session added the single most visually impressive moment in the project's history (table slide animation), fixed a long-standing realism gap (grouped queue), and gave the restaurant its first staff presence. The bones are no longer just good — the flesh is starting to appear. Audio remains the only critical blocker to a genuine emotional experience. |

---

## Top 3 Most Urgent Improvements

1. **Give waiters a job.** The patrol system exists. Add one behavior: when a food lane goes empty (already tracked in `snap.foodLanes`), the nearest waiter should walk toward the food counter. When a table empties (group departs), the nearest waiter should walk to that table briefly. These two behaviors — already derivable from the snapshot — would make the waiter system feel functional, not decorative. The walking animation is already there. The targets already exist. This is a routing problem, not a rendering problem.

2. **Add ambient audio.** Fourth time asking. I am not adding new arguments. It is still the highest single-session ROI change available. One looping background track. Free from Kenney.nl. The table slide animation deserves a sound. The waiter footsteps deserve a sound. The restaurant deserves a heartbeat.

3. **Move Staff out of Simulation.** Rename the right panel sections: "Customers" → "Customers", "Food & Service" → "Food & Service", "Simulation" → split into two: "Staff" (waiterCount, chefCount, wages) and "Advanced" (Seed, Table Count, Seating Capacity). Staff is a first-class game concept now — it has costs, visual presence, and strategic value. It should not be buried at the bottom of a section called "Simulation."

---

## Hidden Gem

**The table unmerge animation.** When a group finishes eating and leaves, the two tables slowly drift back apart. Most players will never consciously notice this. But they will feel it — the restaurant "breathing," resetting, making space for the next group. It is the visual equivalent of a server wiping down a table and resetting the chairs. Nobody in a restaurant simulation has done this animation well. This one is quiet and correct and it makes the scene feel like a living space rather than a static backdrop. Do not remove it. Eventually pair it with a chair-scraping sound effect and it will be perfect.

---

## Routing Notes

- Waiter purposeful behavior → Niran (sim-engine: emit events when food lane empties or table clears) + Maya (scene: route nearest waiter to event location)
- Staff section placement → Maya (restructure right panel sections, split Simulation into Staff + Advanced)
- Audio → Lena (Kenney.nl audio assets) + Maya (Phaser audio integration)
- Goal display during run → Maya (add "Goal: margin > 15%" line to TopBar or SetupModal)
- Waiter count cap / UX → Maya (tooltip update on slider, recommended range note)
