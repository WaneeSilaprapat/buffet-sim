import { useEffect, useState } from "react";
import { bus } from "@buffet/shared";
import type { SimConfig, SimSnapshot } from "@buffet/shared";
import { bridge } from "../game/bridge.js";
import { MetricsBar } from "./MetricsBar.js";

const SPEEDS = [1, 2, 5, 10] as const;
type Speed = (typeof SPEEDS)[number];

// ─── Pre-sim setup modal ────────────────────────────────────────────────────
interface SetupModalProps {
  config: SimConfig;
  speed: Speed;
  onConfirm: () => void;
  onCancel: () => void;
}

function SetupModal({ config, speed, onConfirm, onCancel }: SetupModalProps) {
  const estCustomers = config.customersPerDay;
  const ticketPrice  = Math.round(config.ticketPrice);
  const foodCostPct  = config.ticketPrice > 0
    ? Math.round((config.foodCostPerCustomer / config.ticketPrice) * 100)
    : 32;
  const variableMargin = config.ticketPrice > 0
    ? Math.round(
        ((config.ticketPrice
          - config.foodCostPerCustomer
          - config.wasteCostPerCustomer
          - config.utilitiesPerCustomer) /
          config.ticketPrice) * 100
      )
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-gray-900 border border-gray-700 rounded-xl shadow-2xl w-80 p-6 text-white">
        <h2 className="text-base font-bold text-amber-300 mb-1">Ready to simulate?</h2>
        <p className="text-xs text-gray-500 mb-4">Review your setup before starting.</p>

        <dl className="space-y-2 mb-5 text-sm">
          <div className="flex justify-between">
            <dt className="text-gray-400">Ticket Price</dt>
            <dd className="font-mono text-white">฿{ticketPrice.toLocaleString()}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-400">Customers / Day</dt>
            <dd className="font-mono text-white">{estCustomers}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-400">Food Cost</dt>
            <dd className={`font-mono ${foodCostPct > 45 ? "text-red-400" : foodCostPct > 35 ? "text-yellow-400" : "text-green-400"}`}>
              {foodCostPct}%
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-400">Variable Margin</dt>
            <dd className={`font-mono ${variableMargin > 20 ? "text-green-400" : variableMargin > 0 ? "text-yellow-400" : "text-red-400"}`}>
              {variableMargin}%
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-400">Sim Speed</dt>
            <dd className="font-mono text-amber-300">{speed}×</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-400">Seed</dt>
            <dd className="font-mono text-gray-300">{config.seed}</dd>
          </div>
        </dl>

        <div className="flex gap-3">
          <button
            onClick={onConfirm}
            className="flex-1 py-2 rounded-lg bg-green-700 hover:bg-green-600 text-sm font-medium transition-colors"
          >
            Start Simulation
          </button>
          <button
            onClick={onCancel}
            className="flex-1 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-sm font-medium transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Day progress bar + in-game clock ────────────────────────────────────────
function ticksToTime(tick: number, ticksPerDay: number): string {
  // Restaurant open 10 AM – 10 PM (12 game-hours per day)
  const minutesElapsed = Math.floor((tick / ticksPerDay) * 720); // 720 real minutes
  const h = 10 + Math.floor(minutesElapsed / 60);
  const m = minutesElapsed % 60;
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return `${h12}:${String(m).padStart(2, "0")} ${ampm}`;
}

function DayProgress({ ticksPerDay, dayNumber }: { ticksPerDay: number; dayNumber: number }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const handler = (s: SimSnapshot) => setTick(s.tick);
    bus.on("snapshot:update", handler);
    return () => bus.off("snapshot:update", handler);
  }, []);

  const pct = Math.min(100, Math.round((tick / ticksPerDay) * 100));
  const timeLabel = tick === 0 ? "10:00 AM" : ticksToTime(tick, ticksPerDay);

  return (
    <div className="flex flex-col gap-0.5 min-w-[112px]">
      <div className="flex items-center justify-between gap-1">
        <span className="text-xs font-semibold text-amber-400">Day {dayNumber}</span>
        <span className="font-mono text-gray-400 text-xs">{timeLabel}</span>
        <span className="text-xs text-gray-600">{pct}%</span>
      </div>
      <div className="w-full h-1.5 bg-gray-700 rounded-full overflow-hidden">
        <div
          className="h-full bg-amber-500 transition-all duration-200"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ─── TopBar ─────────────────────────────────────────────────────────────────
interface TopBarProps {
  config: SimConfig;
  running: boolean;
  dayNumber: number;
  onRunningChange: (r: boolean) => void;
}

export function TopBar({ config, running, dayNumber, onRunningChange }: TopBarProps) {
  const [speed, setSpeed]         = useState<Speed>(1);
  const [showModal, setShowModal] = useState(false);

  const handleSpeedSelect = (s: Speed) => {
    setSpeed(s);
    bus.emit("sim:speed", s);
  };

  const handleStartClick = () => {
    if (!running) {
      setShowModal(true);
    }
  };

  const handleModalConfirm = () => {
    bridge.start(config);
    bus.emit("sim:speed", speed);
    onRunningChange(true);
    setShowModal(false);
  };

  const handleStop = () => {
    bus.emit("sim:stop", undefined);
    onRunningChange(false);
  };

  const handleReset = () => {
    bus.emit("sim:reset", undefined);
    onRunningChange(false);
  };

  return (
    <>
      {showModal && (
        <SetupModal
          config={config}
          speed={speed}
          onConfirm={handleModalConfirm}
          onCancel={() => setShowModal(false)}
        />
      )}

      <div className="flex-none flex items-center gap-3 px-3 py-2 bg-gray-900 border-b border-gray-800 flex-wrap">
        {/* Brand + day progress */}
        <div className="flex-none flex flex-col mr-1 gap-0.5">
          <span className="text-xs font-bold text-amber-300 leading-tight">Buffet Sim 101</span>
          <DayProgress ticksPerDay={config.ticksPerDay} dayNumber={dayNumber} />
        </div>

        <div className="w-px h-6 bg-gray-700 flex-none" />

        {/* Metrics (takes remaining space) */}
        <div className="flex-1 min-w-0">
          <MetricsBar compact />
        </div>

        <div className="w-px h-6 bg-gray-700 flex-none" />

        {/* Speed selector */}
        <div className="flex-none flex items-center gap-1">
          <span className="text-xs text-gray-500 mr-1">Speed</span>
          {SPEEDS.map((s) => (
            <button
              key={s}
              onClick={() => handleSpeedSelect(s)}
              className={`text-xs px-2 py-1 rounded font-mono font-medium transition-colors ${
                speed === s
                  ? "bg-amber-500 text-gray-900"
                  : "bg-gray-700 text-gray-300 hover:bg-gray-600"
              }`}
            >
              {s}×
            </button>
          ))}
        </div>

        <div className="w-px h-6 bg-gray-700 flex-none" />

        {/* Sim controls */}
        <div className="flex-none flex gap-1.5">
          <button
            onClick={handleStartClick}
            disabled={running}
            className="text-xs px-3 py-1.5 rounded font-medium bg-green-800 hover:bg-green-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            ▶ Start
          </button>
          <button
            onClick={handleStop}
            disabled={!running}
            className="text-xs px-3 py-1.5 rounded font-medium bg-yellow-800 hover:bg-yellow-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            ⏸ Pause
          </button>
          <button
            onClick={handleReset}
            className="text-xs px-3 py-1.5 rounded font-medium bg-gray-700 hover:bg-gray-600 transition-colors"
          >
            ↺ Reset
          </button>
        </div>
      </div>
    </>
  );
}
