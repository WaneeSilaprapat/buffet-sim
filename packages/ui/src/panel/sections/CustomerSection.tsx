import { Slider } from "../Slider.js";
import type { SimConfig } from "@buffet/shared";

interface Props {
  config: SimConfig;
  onChange: (patch: Partial<SimConfig>) => void;
}

// Converts dwell-time ticks to a readable "~X min" annotation
function ticksToMin(ticks: number): string {
  return `~${Math.round(ticks * 0.5)} min`;
}

export function CustomerSection({ config, onChange }: Props) {
  return (
    <section className="mb-4">
      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
        Customers
      </h3>
      <Slider
        label="Customers per Day"
        value={config.customersPerDay}
        min={20}
        max={500}
        step={10}
        tooltip="Expected number of customers visiting in a full day"
        onChange={(v) =>
          onChange({ customersPerDay: v, arrivalLambda: v / config.ticksPerDay })
        }
      />
      <Slider
        label="Lunch & Dinner Rush"
        value={config.peakHourMultiplier}
        min={1.0}
        max={2.5}
        step={0.1}
        tooltip="How much busier it gets at lunch (12–13) and dinner (19–20). Thai casual: ~1.8×, CBD fast food: ~2.4×"
        format={(v) => `${v.toFixed(1)}×`}
        onChange={(v) => onChange({ peakHourMultiplier: v })}
      />
      <Slider
        label="Solo Diners"
        value={Math.round(config.soloRatio * 100)}
        min={10}
        max={60}
        step={5}
        unit="%"
        tooltip="Percentage of customers who arrive alone. Office districts: ~50%, family restaurants: ~10%"
        onChange={(v) => onChange({ soloRatio: v / 100 })}
      />
      <Slider
        label="Average Group Size"
        value={config.avgGroupSize}
        min={2}
        max={8}
        step={1}
        unit=" people"
        tooltip="How many people come together in a typical group (groups of 5+ will merge two tables)"
        onChange={(v) => onChange({ avgGroupSize: v })}
      />
      <Slider
        label="How Long Customers Stay"
        value={config.avgDwellTimeTicks}
        min={10}
        max={120}
        step={5}
        unit={` ticks (${ticksToMin(config.avgDwellTimeTicks)})`}
        tooltip="Typical dwell time. Fast casual: 25 ticks (~12 min). Premium buffet: 80 ticks (~40 min)"
        onChange={(v) => onChange({ avgDwellTimeTicks: v })}
      />
    </section>
  );
}
