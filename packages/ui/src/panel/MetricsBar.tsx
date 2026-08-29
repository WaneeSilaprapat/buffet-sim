import { useEffect, useState } from "react";
import { bus } from "@buffet/shared";
import type { SimSnapshot } from "@buffet/shared";

interface MetricCardProps {
  label: string;
  value: string;
  positive?: boolean | null; // null = neutral
}

function MetricCard({ label, value, positive }: MetricCardProps) {
  const color =
    positive === null || positive === undefined
      ? "text-white"
      : positive
      ? "text-green-400"
      : "text-red-400";
  return (
    <div className="bg-gray-800 rounded p-2 text-center">
      <div className={`text-lg font-mono font-bold ${color}`}>{value}</div>
      <div className="text-xs text-gray-400 mt-0.5">{label}</div>
    </div>
  );
}

// Compact inline chip for the top bar
interface MetricChipProps {
  label: string;
  value: string;
  positive?: boolean | null;
}

function MetricChip({ label, value, positive }: MetricChipProps) {
  const color =
    positive === null || positive === undefined
      ? "text-white"
      : positive
      ? "text-green-400"
      : "text-red-400";
  return (
    <div className="flex flex-col items-center px-2">
      <span className={`text-sm font-mono font-bold ${color} leading-tight`}>{value}</span>
      <span className="text-xs text-gray-500 leading-tight">{label}</span>
    </div>
  );
}

interface MetricsBarProps {
  /** Compact mode: renders as an inline horizontal row of chips (for TopBar). */
  compact?: boolean;
}

export function MetricsBar({ compact = false }: MetricsBarProps) {
  const [snap, setSnap] = useState<SimSnapshot | null>(null);

  useEffect(() => {
    const handler = (s: SimSnapshot) => setSnap(s);
    bus.on("snapshot:update", handler);
    return () => bus.off("snapshot:update", handler);
  }, []);

  if (!snap) {
    return compact ? (
      <span className="text-xs text-gray-600 italic">— Start simulation to see live metrics —</span>
    ) : (
      <div className="text-center text-gray-500 py-4 text-sm">
        Starting simulation…
      </div>
    );
  }

  const { financial: fin, stats } = snap;
  const isProfit = fin.grossProfit >= 0;

  if (compact) {
    return (
      <div className="flex items-center gap-1 flex-wrap">
        <MetricChip label="Revenue" value={`฿${fin.revenue.toLocaleString()}`} positive={null} />
        <div className="w-px h-5 bg-gray-700" />
        <MetricChip label="Margin" value={`${fin.marginPct.toFixed(1)}%`} positive={isProfit} />
        <div className="w-px h-5 bg-gray-700" />
        <MetricChip label="Served" value={String(fin.customersServed)} positive={null} />
        <div className="w-px h-5 bg-gray-700" />
        <MetricChip label="Queue" value={String(stats.currentQueueLength)} positive={stats.currentQueueLength < 10} />
        <div className="w-px h-5 bg-gray-700" />
        <MetricChip label="Satisfaction" value={`${stats.avgSatisfaction.toFixed(0)}`} positive={stats.avgSatisfaction >= 60} />
        <div className="w-px h-5 bg-gray-700" />
        <MetricChip label="Lost" value={String(stats.totalCustomersLost)} positive={stats.totalCustomersLost === 0} />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-2 mb-4">
      <MetricCard
        label="Revenue"
        value={`฿${fin.revenue.toLocaleString()}`}
        positive={null}
      />
      <MetricCard
        label="Margin"
        value={`${fin.marginPct.toFixed(1)}%`}
        positive={isProfit}
      />
      <MetricCard
        label="Served"
        value={String(fin.customersServed)}
        positive={null}
      />
      <MetricCard
        label="Queue"
        value={String(stats.currentQueueLength)}
        positive={stats.currentQueueLength < 10}
      />
      <MetricCard
        label="Satisfaction"
        value={`${stats.avgSatisfaction.toFixed(0)}`}
        positive={stats.avgSatisfaction >= 60}
      />
      <MetricCard
        label="Lost"
        value={String(stats.totalCustomersLost)}
        positive={stats.totalCustomersLost === 0}
      />
    </div>
  );
}
