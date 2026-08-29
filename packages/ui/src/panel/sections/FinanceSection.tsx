import { Slider } from "../Slider.js";
import type { SimConfig } from "@buffet/shared";

interface Props {
  config: SimConfig;
  onChange: (patch: Partial<SimConfig>) => void;
}

export function FinanceSection({ config, onChange }: Props) {
  const foodCostPct =
    config.ticketPrice > 0
      ? Math.round((config.foodCostPerCustomer / config.ticketPrice) * 100)
      : 32;

  const margin =
    config.ticketPrice > 0
      ? Math.round(
          ((config.ticketPrice -
            config.foodCostPerCustomer -
            config.wasteCostPerCustomer -
            config.utilitiesPerCustomer) /
            config.ticketPrice) *
            100
        )
      : 0;

  return (
    <section className="mb-4">
      {/* Quick margin indicator */}
      <div
        className={`text-xs rounded px-2 py-1 mb-3 font-mono ${
          margin > 20
            ? "bg-green-900/50 text-green-300"
            : margin > 0
            ? "bg-yellow-900/50 text-yellow-300"
            : "bg-red-900/50 text-red-300"
        }`}
      >
        Est. variable margin: {margin}%{" "}
        {margin > 20 ? "✓" : margin > 0 ? "⚠" : "✗ unprofitable"}
      </div>

      <Slider
        label="Ticket Price"
        value={config.ticketPrice}
        min={99}
        max={3000}
        step={50}
        unit=" ฿"
        tooltip="Price each customer pays at the door (฿199–3,000)"
        onChange={(v) =>
          onChange({
            ticketPrice: v,
            foodCostPerCustomer: v * (foodCostPct / 100),
          })
        }
      />
      <Slider
        label="Food Cost %"
        value={foodCostPct}
        min={20}
        max={60}
        step={1}
        unit="%"
        tooltip="Raw food cost as % of ticket (target: 28–35%, danger: >45%)"
        onChange={(v) =>
          onChange({ foodCostPerCustomer: config.ticketPrice * (v / 100) })
        }
      />
      <Slider
        label="Monthly Rent"
        value={Math.round(config.rent * 30)}
        min={30_000}
        max={500_000}
        step={10_000}
        unit=" ฿"
        tooltip="Monthly rent in THB (Bangkok shophouse: ฿45k–90k, CBD: ฿150k+)"
        format={(v) => v.toLocaleString()}
        onChange={(v) => onChange({ rent: v / 30 })}
      />
      <Slider
        label="Base Staff Cost"
        value={Math.round(config.baseStaff * 30)}
        min={30_000}
        max={300_000}
        step={10_000}
        unit=" ฿"
        tooltip="Monthly payroll for minimum staff at zero customers"
        format={(v) => v.toLocaleString()}
        onChange={(v) => onChange({ baseStaff: v / 30 })}
      />
      <Slider
        label="Upsell Chance"
        value={Math.round(config.upsellProb * 100)}
        min={0}
        max={50}
        step={1}
        unit="%"
        tooltip="Chance a customer buys an add-on (premium drink, dessert package). Target: 15–30%"
        onChange={(v) => onChange({ upsellProb: v / 100 })}
      />
      <Slider
        label="Upsell Price"
        value={config.upsellValue}
        min={0}
        max={500}
        step={25}
        unit=" ฿"
        tooltip="Revenue from each successful upsell. Typical: ฿80 (drink), ฿200 (seafood add-on)"
        onChange={(v) => onChange({ upsellValue: v })}
      />
    </section>
  );
}
