# 🍽️ Buffet Sim

> A pixel-art buffet management game — that is secretly a **discrete-event simulation** of a restaurant.
> Poisson arrivals → seating & queues → LogNormal dwell times → Pareto spend → a 3-bucket P&L, all driven by a **seeded PRNG** so every run is reproducible.

<p align="left">
  <img src="https://img.shields.io/badge/status-working%20prototype-yellow">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white">
  <img src="https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white">
  <img src="https://img.shields.io/badge/Phaser%203-000?logo=phaser">
  <img src="https://img.shields.io/badge/React%2018-61DAFB?logo=react&logoColor=black">
  <img src="https://img.shields.io/badge/tests-82%20passing-brightgreen">
</p>

<!-- 🎮 TODO: add a screenshot or short screen recording of the buffet running + the P&L panel here -->

## What it is

On the surface it's a top-down pixel restaurant: customers walk in, queue, sit, eat, and leave. Underneath, it's the operations-research model I actually wanted to build — a **discrete-event simulation** where every customer is an entity moving through a queue, and the numbers on screen come from real stochastic distributions, not hand-waving.

I'm an industrial engineer, so this is the kind of system I was trained to reason about: **arrivals, capacity, waiting lines, and cost per unit served.** The game is just the friendly face on a queueing model.

## ✨ Features

- 🎲 **Stochastic customer flow** — arrivals are `Poisson(λ)` scaled by a peak-hour curve (lunch 12–13, dinner 19–20)
- ⏱️ **Realistic dwell times** — how long each customer stays is `LogNormal`, so most leave around the median and a few linger far longer (right-skewed, like real life)
- 💸 **Heavy-tailed spend** — spend multiplier is `Pareto(α=1.5)`, capped at 3.0× — most customers spend near the ticket price, a rare few spend a lot
- 📊 **3-bucket P&L** — Fixed / Variable / Semi-variable costs → gross profit and margin %, recomputed every tick
- 🎯 **Break-even + loyalty tiers** — bronze → silver → gold → VIP by visit count, each with its own spend multiplier
- 🔁 **Seeded & reproducible** — same seed + same config → identical run, every time (no `Math.random()` anywhere)
- 🤖 **AI advisor** — a Claude-backed advisor that reads the simulation state and suggests operational changes

## 🏗️ How the simulation loop works

The simulation engine is the **single source of truth**. Graphics, charts, and the AI advisor are all downstream consumers — they read a snapshot, they never decide reality. Each tick runs six systems in a fixed order:

```mermaid
flowchart LR
    A[Poisson arrivals<br/>× peak-hour curve] --> B[Seating / queue<br/>leave if wait too long]
    B --> C[Eating<br/>LogNormal dwell time]
    C --> D[Food lanes<br/>restock]
    D --> E[Revenue<br/>Pareto spend × loyalty + upsell]
    E --> F[Loyalty<br/>visit history, tier upgrades]
    F --> G[SimSnapshot<br/>3-bucket P&L, stats]
    G -.->|read-only| H[Pixel renderer]
    G -.->|read-only| I[Charts / dashboard]
    G -.->|read-only| J[AI advisor]
```

A few engineering choices I care about:

- **The sim runs in a Web Worker only** — never on the main thread — so the UI stays smooth while the model churns.
- **One frozen data contract (`SimSnapshot`)** flows out of the worker, validated by **Zod** at the message boundary. A malformed snapshot throws immediately instead of quietly corrupting a chart.
- **The P&L is validated against a manual spreadsheet.** The Phase 2 gate is literally "1000-tick run, margin matches the spreadsheet" — so I know the code and my hand calculations agree. [VERIFY: confirm the spreadsheet is still in sync with the current cost formulas]

## 🧮 The industrial-engineering angle

This is the project where my degree shows up directly:

- **Queueing theory** — arrivals vs. seating capacity vs. abandonment (customers leaving when the wait is too long) is a classic waiting-line problem.
- **Stochastic modeling** — Poisson for counts, LogNormal for durations, Pareto for heavy-tailed spend. Each distribution was chosen because it matches the *shape* of the real phenomenon, not just for variety.
- **Capacity & cost analysis** — the 3-bucket P&L (fixed / variable / semi-variable) and the break-even customer count are standard cost-accounting / OR tools.
- **Reproducibility** — a seeded PRNG means I can rerun the exact same scenario to test a policy change, the way you'd hold a random seed fixed in a proper simulation study.

## 🧰 Tech stack

`TypeScript (strict)` · `Vite` · `Phaser 3` · `React 18` · `Web Worker` · `Zod` ·
`pnpm workspaces` · `Vitest (82 tests)` · `Hono` (Claude proxy backend) · `NestJS` (agent API) · `Claude API`

Monorepo layout: `shared` (types, PRNG, distributions) → `sim-engine` (the model) → `ui` (Phaser + React) → `analytics` + `backend` (P&L, charts, AI advisor).

## 💭 What I learned building this

> I'm an industrial engineer, not a CS grad — I build with AI and I write down how. Honest notes:

- **"Make the simulation the source of truth" was the decision that saved me.** Early on it's tempting to let the on-screen sprites *be* the state. That way lies chaos. Forcing everything through one immutable `SimSnapshot` — worker computes, everyone else only reads — is the same discipline as having one authoritative data pipeline at work instead of five teams with five versions of the truth.
- **Choosing the distribution is the real modeling work.** Anyone can call a random function. Deciding that dwell time is LogNormal (not uniform) and spend is Pareto (not normal) is where the industrial-engineering judgment lives — and it's what makes the numbers behave like a real restaurant.
- **Banning `Math.random()` forced reproducibility.** Once every random draw goes through `createPRNG(seed)`, I can rerun a scenario exactly and actually trust that a change caused a difference. That's the difference between a toy and a simulation you can reason about.
- **Validating against a spreadsheet kept me honest.** It's easy to trust code that runs without errors. Making the margin match a number I calculated by hand is what turned "it runs" into "it's correct."
- **Constraints are how I direct AI.** I split the build into strict lanes — types, engine, UI, analytics — and kept each change inside one lane. Same habit I use on data work: scope tightly, verify, then move on.

## 🚦 Status

Working prototype. The **simulation engine, P&L, distributions, and tests (82 passing) are complete** — the model is the strong part. The **game/visual layer is still being built up** into something genuinely fun to watch and play. [VERIFY: describe current playable state before sharing — the engine is further along than the on-screen experience]

## Run locally

```bash
pnpm install
echo 'ANTHROPIC_API_KEY=sk-ant-...' > .env   # only needed for the AI advisor

pnpm --filter @buffet/ui dev        # game UI → http://localhost:5173
pnpm --filter @buffet/backend dev   # Claude advisor proxy → :3001  (optional)
pnpm test                           # 82 tests
```

The `.env` key is used **only by the backend proxy** and never reaches the browser — that's an enforced rule in the codebase.

---

<sub>Built by Wanee Silaprapat · Bangkok · a buffet game that's secretly a queueing simulation 🍜</sub>
