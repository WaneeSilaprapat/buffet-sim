# Phase 1 — Complete

**Date:** 2026-05-12  
**Status:** DONE. Gate passed.

## What was built

| File | Purpose |
|------|---------|
| `package.json` | Root workspace: test/typecheck/dev/build scripts |
| `pnpm-workspace.yaml` | Workspace: packages/* + esbuild allowed |
| `tsconfig.json` | Browser TS config (ES2022, bundler, strict) |
| `tsconfig.node.json` | Node TS config (backend, tests) + @types/node |
| `vitest.config.ts` | Test runner — resolves @buffet/shared alias |
| `CLAUDE.md` | Master prompt: 7 architecture rules, banned patterns |
| `packages/shared/types.ts` | Frozen contract: SimSnapshot, CustomerAgent, FoodLane, FinancialSnapshot, SimConfig, WorkerInboundMessage, WorkerOutboundMessage |
| `packages/shared/schemas.ts` | Zod validators + validateSnapshot() / validateConfig() |
| `packages/shared/prng.ts` | Mulberry32 PRNG — createPRNG(seed) factory |
| `packages/shared/distributions.ts` | Poisson, Normal (Box-Muller), LogNormal, Pareto, weightedChoice, peakMultiplier, tickToHour |
| `packages/shared/eventbus.ts` | mitt singleton, BusEvents typed |
| `packages/shared/presets.ts` | 5 presets: small_cafe(฿249/80), large_buffet(฿399/280), family_chain(฿299/200), luxury_dining(฿1299/60), fast_casual(฿199/420) |
| `packages/shared/index.ts` | Re-exports all of above |

## Gate results
- `pnpm typecheck` ✓ 0 errors
- `pnpm test` ✓ 41/41 tests (3 files)

## Gotchas learned
- pnpm required `allowBuilds: esbuild: true` in pnpm-workspace.yaml or install fails
- vitest.config.ts needs `@types/node` in tsconfig.node.json for `path` and `__dirname`
- presets.ts: TS2783 "property specified more than once" — fix: separate required fields from overrides, spread defaults first then overrides
- SimSnapshot `marginPct` rounded to 1 decimal: `Math.round(x * 1000) / 10`
- Distributions in worker must use createPRNG — never Math.random()
