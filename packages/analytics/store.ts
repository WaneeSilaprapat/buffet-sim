import { get, set, del, keys } from "idb-keyval";
import type { SimSnapshot, SimConfig } from "@buffet/shared";
import type { ChartPoint } from "./pnl.js";

export interface SavedRun {
  id: string;
  name: string;
  seed: number;
  savedAt: number; // Unix ms
  config: SimConfig;
  history: ChartPoint[];  // down-sampled chart data
  finalSnap: SimSnapshot; // last snapshot for summary display
}

const DB_PREFIX = "buffet-run-";
const MAX_RUNS = 20;

function runKey(id: string): string {
  return `${DB_PREFIX}${id}`;
}

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export async function saveRun(
  name: string,
  config: SimConfig,
  history: ChartPoint[],
  finalSnap: SimSnapshot
): Promise<SavedRun> {
  const run: SavedRun = {
    id: makeId(),
    name: name.trim() || `Run ${new Date().toLocaleTimeString()}`,
    seed: config.seed,
    savedAt: Date.now(),
    config,
    history,
    finalSnap,
  };
  await set(runKey(run.id), run);
  await pruneOldRuns();
  return run;
}

export async function listRuns(): Promise<SavedRun[]> {
  const allKeys = await keys<string>();
  const runKeys = allKeys.filter((k) => String(k).startsWith(DB_PREFIX));
  const runs = await Promise.all(runKeys.map((k) => get<SavedRun>(k)));
  return (runs.filter(Boolean) as SavedRun[]).sort((a, b) => b.savedAt - a.savedAt);
}

export async function loadRun(id: string): Promise<SavedRun | undefined> {
  return get<SavedRun>(runKey(id));
}

export async function deleteRun(id: string): Promise<void> {
  await del(runKey(id));
}

async function pruneOldRuns(): Promise<void> {
  const runs = await listRuns();
  if (runs.length <= MAX_RUNS) return;
  const toDelete = runs.slice(MAX_RUNS);
  await Promise.all(toDelete.map((r) => del(runKey(r.id))));
}
