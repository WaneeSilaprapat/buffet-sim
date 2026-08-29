import { Slider } from "../Slider.js";
import type { SimConfig } from "@buffet/shared";

interface Props {
  config: SimConfig;
  onChange: (patch: Partial<SimConfig>) => void;
}

export function FoodSection({ config, onChange }: Props) {
  return (
    <section className="mb-4">
      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
        Food & Service
      </h3>
      <Slider
        label="How Fast Customers Get Impatient"
        value={config.satisfactionDecayPerQueueTick}
        min={0.1}
        max={2.0}
        step={0.1}
        unit="/tick"
        tooltip="Satisfaction lost per tick while waiting for a table. Luxury guests: 1.2. Budget casual: 0.5"
        format={(v) => v.toFixed(1)}
        onChange={(v) => onChange({ satisfactionDecayPerQueueTick: v })}
      />
      <Slider
        label="Joy from Visiting Food Counter"
        value={config.satisfactionGainPerFoodVisit}
        min={0}
        max={10}
        step={0.5}
        unit=" pts"
        tooltip="Satisfaction gained each time a customer visits a food lane and finds food"
        format={(v) => v.toFixed(1)}
        onChange={(v) => onChange({ satisfactionGainPerFoodVisit: v })}
      />
      <Slider
        label="Frustration from Empty Lane"
        value={config.satisfactionLossOnEmptyLane}
        min={0}
        max={20}
        step={1}
        unit=" pts"
        tooltip="Satisfaction lost when a customer walks to a food counter and finds it empty"
        onChange={(v) => onChange({ satisfactionLossOnEmptyLane: v })}
      />
      <Slider
        label="Food Waste per Customer"
        value={config.wasteCostPerCustomer}
        min={0}
        max={100}
        step={5}
        unit=" ฿"
        tooltip="Cost of food taken but not fully eaten, per customer. Thai buffet average: ฿15–40"
        onChange={(v) => onChange({ wasteCostPerCustomer: v })}
      />
    </section>
  );
}
