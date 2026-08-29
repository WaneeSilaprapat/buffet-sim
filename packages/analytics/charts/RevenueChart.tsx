import {
  ComposedChart, Line, Area, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine,
} from "recharts";
import type { ChartPoint } from "../pnl.js";

interface Props {
  data: ChartPoint[];
  compareData?: ChartPoint[] | undefined;
}

export function RevenueChart({ data, compareData }: Props) {
  return (
    <div className="bg-gray-800 rounded-lg p-3">
      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
        Revenue vs Costs (฿)
      </h3>
      <ResponsiveContainer width="100%" height={180}>
        <ComposedChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis dataKey="tick" tick={{ fontSize: 9, fill: "#9ca3af" }} tickLine={false} />
          <YAxis
            tick={{ fontSize: 9, fill: "#9ca3af" }}
            tickLine={false}
            tickFormatter={(v) => `฿${(v / 1000).toFixed(0)}k`}
          />
          <Tooltip
            contentStyle={{ background: "#1f2937", border: "1px solid #374151", borderRadius: 6, fontSize: 11 }}
            labelStyle={{ color: "#e5e7eb" }}
            formatter={(v: number, name: string) => [`฿${v.toLocaleString()}`, name]}
          />
          <Legend wrapperStyle={{ fontSize: 10 }} />

          {/* Gross profit area (positive = green, negative = red) */}
          <Area
            type="monotone" dataKey="grossProfit" name="Gross Profit"
            fill="#166534" stroke="#22c55e" fillOpacity={0.3} strokeWidth={1.5}
          />
          <Line
            type="monotone" dataKey="revenue" name="Revenue"
            stroke="#fbbf24" strokeWidth={2} dot={false}
          />
          <Line
            type="monotone" dataKey="totalCosts" name="Total Costs"
            stroke="#f87171" strokeWidth={1.5} dot={false} strokeDasharray="4 2"
          />

          {/* Compare run */}
          {compareData && (
            <Line
              data={compareData} type="monotone" dataKey="revenue" name="Rev (B)"
              stroke="#a78bfa" strokeWidth={1.5} dot={false} strokeDasharray="2 2"
            />
          )}
          <ReferenceLine y={0} stroke="#6b7280" strokeDasharray="2 2" />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
