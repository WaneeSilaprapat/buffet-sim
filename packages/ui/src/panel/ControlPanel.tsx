import { useState } from "react";
import type { SimConfig } from "@buffet/shared";
import { PresetLoader } from "./PresetLoader.js";
import { CustomerSection } from "./sections/CustomerSection.js";
import { FinanceSection } from "./sections/FinanceSection.js";
import { FoodSection } from "./sections/FoodSection.js";
import { SimSection } from "./sections/SimSection.js";

interface PanelProps {
  config: SimConfig;
  onConfigChange: (patch: Partial<SimConfig>) => void;
  onPresetLoad: (config: SimConfig) => void;
}

// ─── Left Panel: Finance + Presets ──────────────────────────────────────────
export function LeftPanel({ config, onConfigChange, onPresetLoad }: PanelProps) {
  return (
    <div className="flex flex-col h-full p-3 text-white overflow-y-auto">
      <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 flex-none">
        Financials
      </h2>
      <FinanceSection config={config} onChange={onConfigChange} />

      <hr className="border-gray-700 mb-3" />

      <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 flex-none">
        Presets
      </h2>
      <PresetLoader onLoad={onPresetLoad} />
    </div>
  );
}

// ─── Right Panel: Customer + Food + Sim ─────────────────────────────────────
interface RightPanelProps {
  config: SimConfig;
  onConfigChange: (patch: Partial<SimConfig>) => void;
}

export function RightPanel({ config, onConfigChange }: RightPanelProps) {
  const [seed, setSeed] = useState(config.seed);
  return (
    <div className="flex flex-col h-full p-3 text-white overflow-y-auto">
      <CustomerSection config={config} onChange={onConfigChange} />
      <hr className="border-gray-700 mb-3" />
      <FoodSection config={config} onChange={onConfigChange} />
      <hr className="border-gray-700 mb-3" />
      <SimSection
        config={config}
        seed={seed}
        onSeedChange={setSeed}
        onChange={onConfigChange}
      />
    </div>
  );
}

