import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceArea, ReferenceLine,
} from "recharts";
import type { ChartPoint } from "../pnl.js";

interface Props {
  data: ChartPoint[];
  compareData?: ChartPoint[] | undefined;
}

export function SatisfactionChart({ data, compareData }: Props) {
  return (
    <div className="bg-gray-800 rounded-lg p-3">
      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
        Avg Customer Satisfaction
      </h3>
      <ResponsiveContainer width="100%" height={150}>
        <AreaChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 8 }}>
          <defs>
            <linearGradient id="satGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#34d399" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#34d399" stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis dataKey="tick" tick={{ fontSize: 9, fill: "#9ca3af" }} tickLine={false} />
          <YAxis
            domain={[0, 100]} tick={{ fontSize: 9, fill: "#9ca3af" }} tickLine={false}
          />
          <Tooltip
            contentStyle={{ background: "#1f2937", border: "1px solid #374151", borderRadius: 6, fontSize: 11 }}
            labelStyle={{ color: "#e5e7eb" }}
            formatter={(v: number) => [`${v.toFixed(1)}`, "Satisfaction"]}
          />

          {/* Danger zone < 30 */}
          <ReferenceArea y1={0} y2={30} fill="#7f1d1d" fillOpacity={0.2} />
          <ReferenceLine y={30} stroke="#ef4444" strokeDasharray="3 2"
            label={{ value: "leave threshold", fill: "#ef4444", fontSize: 9 }} />
          <ReferenceLine y={80} stroke="#34d399" strokeDasharray="2 2" />

          <Area
            type="monotone" dataKey="satisfaction" name="Satisfaction"
            stroke="#34d399" fill="url(#satGrad)" strokeWidth={2} dot={false}
          />
          {compareData && (
            <Area
              data={compareData} type="monotone" dataKey="satisfaction" name="Sat (B)"
              stroke="#a78bfa" fill="none" strokeWidth={1.5} dot={false} strokeDasharray="3 2"
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
