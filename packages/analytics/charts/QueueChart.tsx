import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine, Cell,
} from "recharts";
import type { ChartPoint } from "../pnl.js";

interface Props { data: ChartPoint[] }

export function QueueChart({ data }: Props) {
  // Thin the data for bar chart (every 10th point)
  const thinned = data.filter((_, i) => i % Math.max(1, Math.floor(data.length / 60)) === 0);

  return (
    <div className="bg-gray-800 rounded-lg p-3">
      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
        Queue Length
      </h3>
      <ResponsiveContainer width="100%" height={150}>
        <BarChart data={thinned} margin={{ top: 4, right: 8, bottom: 0, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
          <XAxis dataKey="tick" tick={{ fontSize: 9, fill: "#9ca3af" }} tickLine={false} />
          <YAxis tick={{ fontSize: 9, fill: "#9ca3af" }} tickLine={false} allowDecimals={false} />
          <Tooltip
            contentStyle={{ background: "#1f2937", border: "1px solid #374151", borderRadius: 6, fontSize: 11 }}
            labelStyle={{ color: "#e5e7eb" }}
            formatter={(v: number) => [v, "Queue"]}
          />
          <ReferenceLine y={10} stroke="#f59e0b" strokeDasharray="3 2"
            label={{ value: "danger", fill: "#f59e0b", fontSize: 9, position: "insideTopRight" }} />
          <Bar dataKey="queueLength" maxBarSize={12}>
            {thinned.map((entry, i) => (
              <Cell key={i} fill={entry.queueLength >= 10 ? "#ef4444" : entry.queueLength >= 5 ? "#f59e0b" : "#60a5fa"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <div className="text-xs text-gray-600 mt-1 text-right">
        Red ≥ 10 · Amber ≥ 5
      </div>
    </div>
  );
}
