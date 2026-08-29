import { PRESETS, PRESET_IDS } from "@buffet/shared";
import type { SimConfig } from "@buffet/shared";

interface PresetLoaderProps {
  onLoad: (config: SimConfig) => void;
}

export function PresetLoader({ onLoad }: PresetLoaderProps) {
  return (
    <div className="mb-4">
      <label className="block text-xs text-gray-400 mb-1">Load preset</label>
      <select
        className="w-full bg-gray-700 text-white text-sm rounded px-2 py-1.5 border border-gray-600 focus:outline-none focus:border-amber-400"
        defaultValue=""
        onChange={(e) => {
          const id = e.target.value;
          if (!id) return;
          const preset = PRESETS[id];
          if (!preset) return;
          const { displayName: _dn, description: _desc, ...config } = preset;
          onLoad(config);
        }}
      >
        <option value="" disabled>
          Select preset…
        </option>
        {PRESET_IDS.map((id) => {
          const preset = PRESETS[id]!;
          return (
            <option key={id} value={id}>
              {preset.displayName} — ฿{preset.ticketPrice}/person,{" "}
              {preset.customersPerDay} customers/day
            </option>
          );
        })}
      </select>
      {PRESET_IDS.map((id) => {
        const preset = PRESETS[id]!;
        return (
          <p key={id} className="hidden text-xs text-gray-500">
            {preset.description}
          </p>
        );
      })}
    </div>
  );
}
