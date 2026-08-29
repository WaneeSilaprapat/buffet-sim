import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell, LabelList,
} from "recharts";
import type { SimSnapshot } from "@buffet/shared";

interface Props { snap: SimSnapshot | null }

export function LaneChart({ snap }: Props) {
  if (!snap) {
    return (
      <div className="bg-gray-800 rounded-lg p-3 flex items-center justify-center h-[160px]">
        <span className="text-gray-600 text-sm">Waiting for data…</span>
      </div>
    );
  }

  const data = snap.foodLanes.map((lane) => ({
    name: lane.name.replace(" ", "\n"),
    stockPct: lane.maxCapacity > 0 ? Math.round((lane.stock / lane.maxCapacity) * 100) : 0,
    visitCount: lane.visitCount,
    emptyPct: lane.maxCapacity > 0
      ? Math.round((lane.emptyCount / Math.max(1, snap.tick)) * 100)
      : 0,
  }));

  return (
    <div className="bg-gray-800 rounded-lg p-3">
      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
        Food Lane Status
      </h3>
      <ResponsiveContainer width="100%" height={150}>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" horizontal={false} />
          <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 9, fill: "#9ca3af" }}
            tickLine={false} tickFormatter={(v) => `${v}%`} />
          <YAxis type="category" dataKey="name" tick={{ fontSize: 9, fill: "#9ca3af" }}
            tickLine={false} width={56} />
          <Tooltip
            contentStyle={{ background: "#1f2937", border: "1px solid #374151", borderRadius: 6, fontSize: 11 }}
            formatter={(v: number, name: string) => [name === "stockPct" ? `${v}%` : v, name === "stockPct" ? "Stock" : "Visits"]}
          />
          <Bar dataKey="stockPct" name="stockPct" maxBarSize={16} radius={[0, 3, 3, 0]}>
            {data.map((entry, i) => (
              <Cell key={i}
                fill={entry.stockPct > 40 ? "#4ade80" : entry.stockPct > 10 ? "#fbbf24" : "#f87171"}
              />
            ))}
            <LabelList dataKey="stockPct" position="right"
              style={{ fontSize: 9, fill: "#d1d5db" }}
              formatter={(v: number) => `${v}%`}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
