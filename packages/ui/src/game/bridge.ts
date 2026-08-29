// Singleton bridge — import this everywhere instead of constructing GameBridge.
// Module-level singleton means exactly one Worker is created per page load.
import { GameBridge } from "./GameBridge.js";

export const bridge = new GameBridge();
