import { Slider } from "../Slider.js";
import type { SimConfig } from "@buffet/shared";

interface Props {
  config: SimConfig;
  seed: number;
  onSeedChange: (seed: number) => void;
  onChange: (patch: Partial<SimConfig>) => void;
}

export function SimSection({ config, seed, onSeedChange, onChange }: Props) {
  return (
    <section className="mb-4">
      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
        Simulation
      </h3>
      <div className="mb-4">
        <label className="block text-sm text-gray-300 mb-1">
          Seed
          <span className="ml-1 text-gray-500 text-xs">(same seed = same run)</span>
        </label>
        <div className="flex gap-2">
          <input
            type="number"
            value={seed}
            onChange={(e) => onSeedChange(Number(e.target.value))}
            className="flex-1 bg-gray-700 text-white font-mono text-sm rounded px-2 py-1 border border-gray-600 focus:outline-none focus:border-amber-400"
          />
          <button
            onClick={() => onSeedChange(Math.floor(Math.random() * 99999))}
            className="text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 px-2 py-1 rounded border border-gray-600"
          >
            Random
          </button>
        </div>
      </div>
      <Slider
        label="Seating Capacity"
        value={config.maxSeats}
        min={20}
        max={300}
        step={10}
        unit=" seats"
        tooltip="Maximum number of customers that can be seated at once"
        onChange={(v) => onChange({ maxSeats: v })}
      />
      <Slider
        label="Table Count"
        value={config.tableCount}
        min={5}
        max={60}
        step={1}
        unit=" tables"
        tooltip="Number of tables (1 table = 4 seats, 2 merged = 6, 3 merged = 8)"
        onChange={(v) => onChange({ tableCount: v })}
      />

      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 mt-4">
        Staff
      </h3>
      <p className="text-xs text-gray-600 mb-3">
        Daily wage = (waiters × hourly + chefs × hourly) × 12 hrs
      </p>
      <Slider
        label="Waiters"
        value={config.waiterCount}
        min={0}
        max={20}
        step={1}
        unit=" staff"
        tooltip="Floor waiters who serve tables and clear plates"
        onChange={(v) => onChange({ waiterCount: v })}
      />
      <Slider
        label="Waiter Hourly Wage"
        value={config.waiterHourlyCost}
        min={30}
        max={150}
        step={5}
        unit=" ฿/hr"
        tooltip="Typical Bangkok waiter wage: ฿40–70/hr"
        onChange={(v) => onChange({ waiterHourlyCost: v })}
      />
      <Slider
        label="Chefs / Cooks"
        value={config.chefCount}
        min={0}
        max={20}
        step={1}
        unit=" staff"
        tooltip="Kitchen staff who prepare and restock food lanes"
        onChange={(v) => onChange({ chefCount: v })}
      />
      <Slider
        label="Chef Hourly Wage"
        value={config.chefHourlyCost}
        min={40}
        max={200}
        step={5}
        unit=" ฿/hr"
        tooltip="Typical Bangkok chef wage: ฿60–120/hr"
        onChange={(v) => onChange({ chefHourlyCost: v })}
      />
    </section>
  );
}
