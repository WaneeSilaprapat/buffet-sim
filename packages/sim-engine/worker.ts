/// <reference lib="webworker" />
import type { WorkerInboundMessage, WorkerOutboundMessage } from "@buffet/shared";
import { validateSnapshot } from "@buffet/shared";
import { createWorld, resetWorld } from "./world.js";
import { runTick, buildSnapshot } from "./simulation.js";
import type { SimWorld } from "./world.js";

let world: SimWorld | null = null;
let intervalId: ReturnType<typeof setInterval> | null = null;

// Base tick interval in milliseconds at 1× speed.
// 250 ms/tick = 4 ticks per real second.
// At ticksPerDay=720 this gives ~3 min per simulated day, letting customers
// trickle in visibly rather than flooding in all at once.
const BASE_INTERVAL = 250;

// Current speed multiplier (1 | 2 | 5 | 10).
let speedMultiplier = 1;

function startSim(config: import("@buffet/shared").SimConfig): void {
  stopSim();
  world = createWorld(config);
  scheduleInterval();
}

function scheduleInterval(): void {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }

  const intervalMs = BASE_INTERVAL / speedMultiplier;

  intervalId = setInterval(() => {
    if (!world) return;

    runTick(world);
    const snapshot = buildSnapshot(world);

    // Validate every tick — catches contract violations immediately.
    try {
      validateSnapshot(snapshot);
    } catch (err) {
      const out: WorkerOutboundMessage = {
        type: "error",
        message: `Snapshot validation failed at tick ${world.tick}: ${String(err)}`,
      };
      postMessage(out);
      stopSim();
      return;
    }

    const out: WorkerOutboundMessage = { type: "snapshot", snapshot };
    postMessage(out);
  }, intervalMs);
}

function stopSim(): void {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
  const out: WorkerOutboundMessage = { type: "stopped" };
  postMessage(out);
}

self.onmessage = (event: MessageEvent<WorkerInboundMessage>) => {
  const msg = event.data;
  switch (msg.type) {
    case "start":
      startSim(msg.config);
      break;
    case "stop":
      stopSim();
      break;
    case "reset":
      if (world) {
        stopSim();
        resetWorld(world);
      }
      break;
    case "updateConfig":
      if (world) {
        world.config = { ...world.config, ...msg.config };
      }
      break;
    case "setSpeed": {
      // UI emits bus.emit("sim:speed", multiplier) which the host relays here.
      // Valid multipliers: 1 | 2 | 5 | 10
      // 1×  → 250 ms/tick
      // 2×  → 125 ms/tick
      // 5×  →  50 ms/tick
      // 10× →  25 ms/tick
      const mult = Math.max(1, msg.multiplier);
      speedMultiplier = mult;
      if (intervalId !== null) {
        // Sim is running — restart at new rate without losing world state.
        scheduleInterval();
      }
      break;
    }
  }
};
