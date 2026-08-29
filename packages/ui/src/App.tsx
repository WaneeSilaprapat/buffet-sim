import { useEffect, useRef, useState } from "react";
import { bus, PRESETS } from "@buffet/shared";
import type { SimConfig, SimSnapshot } from "@buffet/shared";
import { PhaserGame } from "./game/PhaserGame.js";
import { LeftPanel, RightPanel } from "./panel/ControlPanel.js";
import { TopBar } from "./panel/TopBar.js";
import { AdvisorPanel } from "./panel/AdvisorPanel.js";
import { Dashboard } from "../../analytics/charts/Dashboard.js";
import { DayResolutionModal } from "./panel/DayResolutionModal.js";
import { ToastNotifications } from "./panel/ToastNotifications.js";
import { bridge } from "./game/bridge.js";

type Tab = "game" | "analytics" | "advisor";

const TAB_LABELS: Record<Tab, string> = {
  game:      "🎮 Game",
  analytics: "📊 Analytics",
  advisor:   "🤖 Advisor",
};

function getDefaultConfig(): SimConfig {
  const { displayName: _d, description: _desc, ...config } = PRESETS["large_buffet"]!;
  return config;
}

// Reputation multiplier based on previous day's performance
function reputationFromSnap(snap: SimSnapshot): number {
  const { avgSatisfaction, totalCustomersLost } = snap.stats;
  if (avgSatisfaction >= 80 && totalCustomersLost === 0) return 1.20;
  if (avgSatisfaction >= 70) return 1.10;
  if (avgSatisfaction >= 60) return 1.05;
  if (avgSatisfaction >= 40) return 0.95;
  return 0.85;
}

function applyReputation(base: SimConfig, rep: number): SimConfig {
  const nextCustomers = Math.max(10, Math.round(base.customersPerDay * rep));
  return {
    ...base,
    customersPerDay: nextCustomers,
    arrivalLambda:   nextCustomers / base.ticksPerDay,
  };
}

export function App() {
  const [tab, setTab]       = useState<Tab>("game");
  const [running, setRunning] = useState(false);

  // Multi-day state
  const [dayNumber,       setDayNumber]       = useState(1);
  const [baseConfig,      setBaseConfig]       = useState<SimConfig>(getDefaultConfig);
  const [config,          setConfig]           = useState<SimConfig>(getDefaultConfig);
  const [cumulativeProfit, setCumulativeProfit] = useState(0);
  const [completedSnap,   setCompletedSnap]   = useState<SimSnapshot | null>(null);
  const [ivanStars,       setIvanStars]        = useState<number | null>(null);

  const dayEndFired = useRef(false);

  // Listen for Ivan's exit rating
  useEffect(() => {
    const handler = ({ stars }: { stars: number }) => setIvanStars(stars);
    bus.on("ivan:rating", handler);
    return () => bus.off("ivan:rating", handler);
  }, []);

  // Detect end of day → freeze sim, show modal
  useEffect(() => {
    if (!running) return;
    dayEndFired.current = false;
    const handler = (s: SimSnapshot) => {
      if (s.tick >= config.ticksPerDay && !dayEndFired.current) {
        dayEndFired.current = true;
        bus.emit("sim:stop", undefined);
        setRunning(false);
        setCompletedSnap(s);
      }
    };
    bus.on("snapshot:update", handler);
    return () => bus.off("snapshot:update", handler);
  }, [running, config.ticksPerDay]);

  const updateConfig = (patch: Partial<SimConfig>) => {
    const next = { ...config, ...patch };
    setConfig(next);
    setBaseConfig(next); // manual edit resets the base
    bus.emit("config:update", next);
  };

  const handlePresetLoad = (presetConfig: SimConfig) => {
    setConfig(presetConfig);
    setBaseConfig(presetConfig);
    setRunning(false);
  };

  // ── Day resolution actions ─────────────────────────────────────────────────

  // Continue to next day: apply reputation, keep cumulative profit
  const handleNextDay = (snap: SimSnapshot) => {
    const rep        = reputationFromSnap(snap);
    const nextConfig = applyReputation(baseConfig, rep);
    const profit     = Math.round(snap.financial.grossProfit);

    setCumulativeProfit(p => p + profit);
    setDayNumber(d => d + 1);
    setConfig(nextConfig);
    setCompletedSnap(null);
    setIvanStars(null);

    // Reset the worker with the new config
    bus.emit("sim:reset", undefined);
    // Brief timeout so the worker resets before we start again
    setTimeout(() => {
      bridge.start(nextConfig);
      bus.emit("sim:speed", 1);
      setRunning(true);
    }, 120);
  };

  // Try again from Day 1 (full reset)
  const handleRetry = () => {
    setDayNumber(1);
    setCumulativeProfit(0);
    setConfig(baseConfig);
    setCompletedSnap(null);
    setIvanStars(null);
    bus.emit("sim:reset", undefined);
    setRunning(false);
  };

  return (
    <div className="flex flex-col h-screen bg-gray-900 overflow-hidden">
      {completedSnap && (
        <DayResolutionModal
          snap={completedSnap}
          config={config}
          dayNumber={dayNumber}
          cumulativeProfit={cumulativeProfit}
          ivanStars={ivanStars}
          onNextDay={handleNextDay}
          onRetry={handleRetry}
        />
      )}
      <ToastNotifications />

      {/* ── Tab bar ── */}
      <div className="flex-none flex border-b border-gray-800 bg-gray-900 px-3 pt-2 gap-1">
        {(Object.keys(TAB_LABELS) as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-1.5 text-xs font-medium rounded-t transition-colors ${
              tab === t
                ? "bg-gray-800 text-amber-300 border border-b-0 border-gray-700"
                : "text-gray-500 hover:text-gray-300"
            }`}
          >
            {TAB_LABELS[t]}
          </button>
        ))}
      </div>

      {/* ── Tab content ── */}
      <div className="flex-1 overflow-hidden">

        {/* Game tab */}
        <div className={`flex flex-col h-full ${tab === "game" ? "" : "hidden"}`}>

          <TopBar
            config={config}
            running={running}
            dayNumber={dayNumber}
            onRunningChange={setRunning}
          />

          <div className="flex flex-1 min-h-0">

            <div className="flex-none w-64 border-r border-gray-800 overflow-hidden">
              <LeftPanel
                config={config}
                onConfigChange={updateConfig}
                onPresetLoad={handlePresetLoad}
              />
            </div>

            <div className="flex-1 flex items-center justify-center bg-gray-950 min-w-0 overflow-hidden">
              <PhaserGame running={running} />
            </div>

            <div className="flex-none w-64 border-l border-gray-800 overflow-hidden">
              <RightPanel
                config={config}
                onConfigChange={updateConfig}
              />
            </div>

          </div>
        </div>

        <div className={`h-full overflow-hidden ${tab === "analytics" ? "" : "hidden"}`}>
          <Dashboard config={config} />
        </div>

        <div className="h-full overflow-hidden" style={{ display: tab === "advisor" ? undefined : "none" }}>
          <AdvisorPanel config={config} />
        </div>

      </div>
    </div>
  );
}
