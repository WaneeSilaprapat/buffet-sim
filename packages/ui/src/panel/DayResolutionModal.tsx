import type { SimSnapshot, SimConfig } from "@buffet/shared";

interface Props {
  snap:             SimSnapshot;
  config:           SimConfig;
  dayNumber:        number;
  cumulativeProfit: number;
  ivanStars:        number | null;
  onNextDay:        (snap: SimSnapshot) => void;
  onRetry:          () => void;
}

function verdict(marginPct: number): { label: string; color: string; sub: string } {
  if (marginPct > 25) return { label: "Excellent Day!",         color: "text-green-300", sub: "Strong margins — the restaurant is thriving." };
  if (marginPct > 15) return { label: "Profitable Day",         color: "text-green-400", sub: "Solid result. Keep pushing." };
  if (marginPct > 0)  return { label: "Survived — Barely",      color: "text-yellow-400", sub: "In the green, but thin. Fix costs or volume." };
  return               { label: "Bankrupt",                      color: "text-red-400",    sub: "You lost money today. Rethink the strategy." };
}

function repLabel(rep: number): { text: string; color: string } {
  if (rep >= 1.15) return { text: `+${Math.round((rep - 1) * 100)}% customers tomorrow — word got out!`, color: "text-green-400" };
  if (rep >= 1.05) return { text: `+${Math.round((rep - 1) * 100)}% customers tomorrow — decent reputation.`, color: "text-green-300" };
  if (rep >= 0.98) return { text: "Customers stay about the same tomorrow.", color: "text-gray-400" };
  return { text: `${Math.round((rep - 1) * 100)}% fewer customers tomorrow — word gets around.`, color: "text-red-400" };
}

function computeRep(snap: SimSnapshot): number {
  const { avgSatisfaction, totalCustomersLost } = snap.stats;
  if (avgSatisfaction >= 80 && totalCustomersLost === 0) return 1.20;
  if (avgSatisfaction >= 70) return 1.10;
  if (avgSatisfaction >= 60) return 1.05;
  if (avgSatisfaction >= 40) return 0.95;
  return 0.85;
}

const IVAN_QUOTES: Record<number, string> = {
  5: "Outstanding. Ada was everywhere, tables were perfect, food never ran out.",
  4: "Really enjoyable. A few rough edges but I'll be back.",
  3: "Decent visit. Queue was manageable but food ran low near the end.",
  2: "Stretched service — empty trays and a long wait made it frustrating.",
  1: "Disappointing. Long waits, empty food lanes. I almost walked out.",
};

const IVAN_HINT: Record<number, string> = {
  5: "Keep it up — maybe expand seating for Day " ,
  4: "Small tweaks will push you to excellent.",
  3: "Cut queue length or increase food restock rate.",
  2: "Fix food lane capacity and seating first.",
  1: "Your costs or seating are broken — fix before next day.",
};

export function DayResolutionModal({ snap, config, dayNumber, cumulativeProfit, ivanStars, onNextDay, onRetry }: Props) {
  void config;
  const fin    = snap.financial;
  const rep    = computeRep(snap);
  const rl     = repLabel(rep);
  const profit = Math.round(fin.grossProfit);
  const won    = fin.grossProfit > 0;
  const { label, color, sub } = verdict(fin.marginPct);
  const newCumulative = cumulativeProfit + profit;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-gray-900 border border-gray-700 rounded-xl shadow-2xl w-[440px] p-6 text-white">

        {/* Header */}
        <div className="flex items-baseline justify-between mb-1">
          <div className={`text-xl font-bold ${color}`}>
            {won ? "✅" : "❌"} Day {dayNumber} — {label}
          </div>
          {dayNumber > 1 && (
            <span className="text-xs text-gray-500 font-mono">
              {dayNumber - 1} days complete
            </span>
          )}
        </div>
        <p className="text-xs text-gray-400 mb-4">{sub}</p>

        {/* P&L */}
        <dl className="space-y-1.5 mb-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-gray-400">Revenue</dt>
            <dd className="font-mono text-white">฿{Math.round(fin.revenue).toLocaleString()}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-400">Total Costs</dt>
            <dd className="font-mono text-gray-300">฿{Math.round(fin.totalCosts).toLocaleString()}</dd>
          </div>
          <div className="flex justify-between border-t border-gray-700 pt-1.5">
            <dt className="text-gray-400">Today's Profit</dt>
            <dd className={`font-mono font-bold ${won ? "text-green-400" : "text-red-400"}`}>
              ฿{profit.toLocaleString()}
            </dd>
          </div>
          {dayNumber > 1 && (
            <div className="flex justify-between">
              <dt className="text-gray-500 text-xs">Running Total</dt>
              <dd className={`font-mono text-xs ${newCumulative >= 0 ? "text-green-400" : "text-red-400"}`}>
                ฿{newCumulative.toLocaleString()}
              </dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-gray-400">Margin</dt>
            <dd className={`font-mono ${fin.marginPct > 15 ? "text-green-400" : fin.marginPct > 0 ? "text-yellow-400" : "text-red-400"}`}>
              {fin.marginPct.toFixed(1)}%
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-400">Served / Lost</dt>
            <dd className="font-mono text-white">
              {fin.customersServed}
              <span className={snap.stats.totalCustomersLost > 0 ? " text-red-400" : " text-green-400"}>
                {" "}/ {snap.stats.totalCustomersLost}
              </span>
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-400">Avg Satisfaction</dt>
            <dd className={`font-mono ${snap.stats.avgSatisfaction >= 60 ? "text-green-400" : "text-yellow-400"}`}>
              {snap.stats.avgSatisfaction.toFixed(0)}/100
            </dd>
          </div>
        </dl>

        {/* Reputation / tomorrow forecast */}
        <div className="bg-gray-800/60 rounded-lg px-3 py-2 mb-4">
          <p className="text-xs text-gray-500 mb-0.5">Tomorrow's forecast</p>
          <p className={`text-xs font-medium ${rl.color}`}>{rl.text}</p>
        </div>

        {/* Ivan's review */}
        {ivanStars !== null && (
          <div className="border-t border-gray-700 pt-3 mb-4">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Ivan's Visit</span>
              <span className="text-amber-400 text-sm">{"⭐".repeat(ivanStars)}{"☆".repeat(5 - ivanStars)}</span>
              <span className="text-xs text-gray-500">{ivanStars}/5</span>
            </div>
            <p className="text-xs text-gray-300 italic mb-1">"{IVAN_QUOTES[ivanStars]}"</p>
            <p className="text-xs text-amber-500">→ {IVAN_HINT[ivanStars]}{ivanStars === 5 ? String(dayNumber + 1) : ""}</p>
          </div>
        )}
        {ivanStars === null && (
          <p className="text-xs text-gray-600 italic mb-4">Ivan didn't visit today — he may appear at midday next run.</p>
        )}

        {/* Action buttons */}
        <div className="flex gap-3">
          <button
            onClick={() => onNextDay(snap)}
            className="flex-1 py-2 rounded-lg bg-green-800 hover:bg-green-700 text-sm font-medium transition-colors"
          >
            Day {dayNumber + 1} →
          </button>
          <button
            onClick={onRetry}
            className="flex-1 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-sm font-medium transition-colors"
          >
            ↺ Start Over
          </button>
        </div>

      </div>
    </div>
  );
}
