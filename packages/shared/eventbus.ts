import mitt, { type Emitter } from "mitt";
import type { SimSnapshot, SimConfig } from "./types.js";

export type BusEvents = {
  "config:update": SimConfig;
  "snapshot:update": SimSnapshot;
  "sim:start": { seed: number };
  "sim:stop": void;
  "sim:reset": void;
  "sim:speed": number;
  "advisor:query": { question: string };
  "advisor:response": { answer: string; isStreaming: boolean };
  "preset:load": { presetId: string };
  "export:csv": void;
  "export:excel": void;
  "export:obsidian": void;
  "ivan:rating": { stars: number }; // emitted when Ivan finishes his visit
};

// Singleton EventBus. Import this instance everywhere — never create a new one.
export const bus: Emitter<BusEvents> = mitt<BusEvents>();
