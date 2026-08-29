import { bus } from "@buffet/shared";
import type {
  SimConfig,
  WorkerInboundMessage,
  WorkerOutboundMessage,
} from "@buffet/shared";

// Bridges the Web Worker ↔ EventBus. Instantiate once in PhaserGame.
// Never communicate with the worker from React components directly.
export class GameBridge {
  private worker: Worker;
  private _running = false;

  get running(): boolean {
    return this._running;
  }

  constructor() {
    this.worker = new Worker(
      new URL("../../../sim-engine/worker.ts", import.meta.url),
      { type: "module" }
    );

    this.worker.onmessage = (e: MessageEvent<WorkerOutboundMessage>) => {
      const msg = e.data;
      if (msg.type === "snapshot") {
        bus.emit("snapshot:update", msg.snapshot);
      } else if (msg.type === "error") {
        console.error("[SimWorker]", msg.message);
      } else if (msg.type === "stopped") {
        this._running = false;
      }
    };

    this.worker.onerror = (e) => {
      console.error("[SimWorker error]", e.message);
    };

    // Wire EventBus → worker
    bus.on("sim:stop", () => {
      this.send({ type: "stop" });
      this._running = false;
    });
    bus.on("sim:reset", () => {
      this.send({ type: "reset" });
      this._running = false;
    });
    bus.on("config:update", (config) => {
      if (this._running) {
        this.send({ type: "updateConfig", config });
      }
    });
    bus.on("sim:speed", (multiplier) => {
      this.send({ type: "setSpeed", multiplier });
    });
  }

  start(config: SimConfig): void {
    this.send({ type: "start", config });
    this._running = true;
    bus.emit("sim:start", { seed: config.seed });
  }

  destroy(): void {
    this.worker.terminate();
  }

  private send(msg: WorkerInboundMessage): void {
    this.worker.postMessage(msg);
  }
}
