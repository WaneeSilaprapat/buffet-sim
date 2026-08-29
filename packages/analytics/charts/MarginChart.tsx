import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceArea, ReferenceLine,
} from "recharts";
import type { ChartPoint } from "../pnl.js";

interface Props {
  data: ChartPoint[];
  compareData?: ChartPoint[] | undefined;
}

export function MarginChart({ data, compareData }: Props) {
  return (
    <div className="bg-gray-800 rounded-lg p-3">
      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
        Margin %
      </h3>
      <ResponsiveContainer width="100%" height={160}>
        <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis dataKey="tick" tick={{ fontSize: 9, fill: "#9ca3af" }} tickLine={false} />
          <YAxis
            domain={[-20, 60]} tick={{ fontSize: 9, fill: "#9ca3af" }} tickLine={false}
            tickFormatter={(v) => `${v}%`}
          />
          <Tooltip
            contentStyle={{ background: "#1f2937", border: "1px solid #374151", borderRadius: 6, fontSize: 11 }}
            labelStyle={{ color: "#e5e7eb" }}
            formatter={(v: number) => [`${v.toFixed(1)}%`, "Margin"]}
          />

          {/* Target zone: 28–35% (industry standard) */}
          <ReferenceArea y1={28} y2={35} fill="#166534" fillOpacity={0.15} />
          <ReferenceLine y={0}  stroke="#ef4444" strokeDasharray="3 3" label={{ value: "0%", fill: "#ef4444", fontSize: 9 }} />
          <ReferenceLine y={28} stroke="#22c55e" strokeDasharray="2 2" />
          <ReferenceLine y={35} stroke="#22c55e" strokeDasharray="2 2" />

          <Line
            type="monotone" dataKey="marginPct" name="Margin %"
            stroke="#34d399" strokeWidth={2} dot={false}
          />
          {compareData && (
            <Line
              data={compareData} type="monotone" dataKey="marginPct" name="Margin % (B)"
              stroke="#a78bfa" strokeWidth={1.5} dot={false} strokeDasharray="3 2"
            />
          )}
        </LineChart>
      </ResponsiveContainer>
      <div className="text-xs text-gray-600 mt-1 text-right">
        Green zone = industry target 28–35%
      </div>
    </div>
  );
}
