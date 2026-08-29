import { useEffect, useRef, useState } from "react";
import { bus } from "@buffet/shared";
import type { SimSnapshot, SimConfig } from "@buffet/shared";
import { snapToChartPoint, trimHistory, calcPnL } from "../pnl.js";
import { saveRun, listRuns, deleteRun } from "../store.js";
import { exportCSV, exportObsidianMD, exportXLSX, exportSelectedCSV, copyRunsSummary } from "../export.js";
import type { ChartPoint, PnLSummary } from "../pnl.js";
import type { SavedRun } from "../store.js";
import { RevenueChart } from "./RevenueChart.js";
import { MarginChart } from "./MarginChart.js";
import { QueueChart } from "./QueueChart.js";
import { SatisfactionChart } from "./SatisfactionChart.js";
import { LaneChart } from "./LaneChart.js";

interface Props {
  config: SimConfig;
}

const MARGIN_COLOR: Record<string, string> = {
  excellent: "text-green-400",
  good:      "text-lime-400",
  tight:     "text-yellow-400",
  loss:      "text-red-400",
};

function PnLCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-gray-800 rounded p-2 text-center">
      <div className="text-xs text-gray-400 mb-0.5">{label}</div>
      <div className="text-sm font-mono font-bold text-white">{value}</div>
      {sub && <div className="text-xs text-gray-500 mt-0.5">{sub}</div>}
    </div>
  );
}

export function Dashboard({ config }: Props) {
  const [history,     setHistory]     = useState<ChartPoint[]>([]);
  const [latestSnap,  setLatestSnap]  = useState<SimSnapshot | null>(null);
  const [pnl,         setPnL]         = useState<PnLSummary | null>(null);
  const [savedRuns,   setSavedRuns]   = useState<SavedRun[]>([]);
  const [compareRun,  setCompareRun]  = useState<SavedRun | null>(null);
  const [saveName,    setSaveName]    = useState("");
  const [saving,      setSaving]      = useState(false);
  const [selected,    setSelected]    = useState<Set<string>>(new Set());
  const [copyDone,    setCopyDone]    = useState(false);
  const historyRef = useRef<ChartPoint[]>([]);

  // Subscribe to live snapshots
  useEffect(() => {
    const handler = (snap: SimSnapshot) => {
      const pt = snapToChartPoint(snap);
      historyRef.current = trimHistory([...historyRef.current, pt]);
      setHistory([...historyRef.current]);
      setLatestSnap(snap);
      setPnL(calcPnL(snap, config));
    };
    bus.on("snapshot:update", handler);
    return () => bus.off("snapshot:update", handler);
  }, [config]);

  // Load saved runs list on mount
  useEffect(() => {
    listRuns().then(setSavedRuns).catch(console.error);
  }, []);

  const handleSave = async () => {
    if (!latestSnap || historyRef.current.length === 0) return;
    setSaving(true);
    try {
      const run = await saveRun(saveName, config, historyRef.current, latestSnap);
      const runs = await listRuns();
      setSavedRuns(runs);
      setSaveName("");
      console.log("[Analytics] Saved run:", run.id);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteRun(id);
    setSavedRuns(await listRuns());
    if (compareRun?.id === id) setCompareRun(null);
    setSelected((prev) => { const next = new Set(prev); next.delete(id); return next; });
  };

  const handleExport = (run: SavedRun, format: "csv" | "md" | "xlsx") => {
    if (format === "csv")  exportCSV(run);
    if (format === "md")   exportObsidianMD(run);
    if (format === "xlsx") exportXLSX(run);
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const allSelected = savedRuns.length > 0 && savedRuns.every((r) => selected.has(r.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(savedRuns.map((r) => r.id)));
    }
  };

  const selectedRuns = savedRuns.filter((r) => selected.has(r.id));

  const handleBulkDelete = async () => {
    for (const id of selected) await deleteRun(id);
    const runs = await listRuns();
    setSavedRuns(runs);
    if (compareRun && selected.has(compareRun.id)) setCompareRun(null);
    setSelected(new Set());
  };

  const handleBulkExport = () => exportSelectedCSV(selectedRuns);

  const handleBulkCopy = async () => {
    await copyRunsSummary(selectedRuns);
    setCopyDone(true);
    setTimeout(() => setCopyDone(false), 2000);
  };

  return (
    <div className="flex flex-col h-full bg-gray-900 text-white overflow-y-auto p-3 space-y-3">

      {/* ── P&L Summary cards ── */}
      {pnl && (
        <section>
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
            P&amp;L Summary
          </h2>
          <div className="grid grid-cols-4 gap-2 mb-2">
            <PnLCard label="Revenue"      value={`฿${pnl.revenue.toLocaleString()}`} />
            <PnLCard label="Total Costs"  value={`฿${pnl.totalCosts.toLocaleString()}`} />
            <PnLCard label="Gross Profit" value={`฿${pnl.grossProfit.toLocaleString()}`}
              sub={pnl.grossProfit >= 0 ? "profit" : "loss"} />
            <PnLCard label="Margin"
              value={<span className={MARGIN_COLOR[pnl.marginCategory] ?? "text-white"}>
                {pnl.marginPct.toFixed(1)}%
              </span> as unknown as string}
              sub={pnl.marginCategory}
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <PnLCard label="Served"        value={String(pnl.customersServed)} />
            <PnLCard label="Break-Even"    value={String(pnl.breakEvenCustomers)}
              sub={pnl.surplusCustomers >= 0 ? `+${pnl.surplusCustomers} surplus` : `${pnl.surplusCustomers} short`} />
            <PnLCard label="Projected Day" value={`฿${pnl.projectedDailyRevenue.toLocaleString()}`}
              sub={`${pnl.projectedDailyMarginPct.toFixed(1)}% margin`} />
          </div>
        </section>
      )}

      {/* ── Charts ── */}
      <RevenueChart      data={history} compareData={compareRun?.history} />
      <MarginChart       data={history} compareData={compareRun?.history} />
      <div className="grid grid-cols-2 gap-3">
        <QueueChart        data={history} />
        <SatisfactionChart data={history} compareData={compareRun?.history} />
      </div>
      <LaneChart snap={latestSnap} />

      {/* ── Save run ── */}
      <section className="bg-gray-800 rounded-lg p-3">
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
          Save This Run
        </h2>
        <div className="flex gap-2">
          <input
            type="text"
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
            placeholder="Run name (optional)"
            className="flex-1 bg-gray-700 text-sm text-white rounded px-2 py-1.5 border border-gray-600 focus:outline-none focus:border-amber-400"
          />
          <button
            onClick={handleSave}
            disabled={saving || !latestSnap}
            className="text-xs px-3 py-1.5 rounded bg-amber-700 hover:bg-amber-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </section>

      {/* ── Saved runs ── */}
      {savedRuns.length > 0 && (
        <section className="bg-gray-800 rounded-lg p-3">

          {/* Header row */}
          <div className="flex items-center gap-2 mb-2">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={toggleSelectAll}
              className="w-3.5 h-3.5 accent-amber-400 cursor-pointer flex-none"
              title="Select all"
            />
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider flex-1">
              Saved Runs ({savedRuns.length})
              {compareRun && (
                <button className="ml-2 text-purple-400 hover:text-purple-300 normal-case font-normal" onClick={() => setCompareRun(null)}>
                  × clear compare
                </button>
              )}
            </h2>
          </div>

          {/* Bulk action bar — visible when anything is selected */}
          {selected.size > 0 && (
            <div className="flex items-center gap-2 mb-2 px-2 py-1.5 bg-amber-900/30 border border-amber-700/50 rounded-lg">
              <span className="text-xs text-amber-300 font-medium flex-1">
                {selected.size} row{selected.size > 1 ? "s" : ""} selected
              </span>
              <button
                onClick={handleBulkExport}
                className="text-xs px-2.5 py-1 rounded bg-blue-800 hover:bg-blue-700 text-blue-200 transition-colors"
              >
                Export CSV ({selected.size})
              </button>
              <button
                onClick={handleBulkCopy}
                className={`text-xs px-2.5 py-1 rounded transition-colors ${
                  copyDone
                    ? "bg-green-800 text-green-200"
                    : "bg-gray-700 hover:bg-gray-600 text-gray-200"
                }`}
              >
                {copyDone ? "Copied!" : `Copy (${selected.size})`}
              </button>
              <button
                onClick={handleBulkDelete}
                className="text-xs px-2.5 py-1 rounded bg-red-900 hover:bg-red-800 text-red-300 transition-colors"
              >
                Delete ({selected.size})
              </button>
            </div>
          )}

          {/* Run list */}
          <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
            {savedRuns.map((run) => {
              const fin = run.finalSnap.financial;
              const isCompare  = compareRun?.id === run.id;
              const isSelected = selected.has(run.id);
              return (
                <div key={run.id}
                  className={`rounded p-2 border text-xs transition-colors ${
                    isSelected
                      ? "border-amber-600/60 bg-amber-900/15"
                      : isCompare
                      ? "border-purple-500 bg-purple-900/20"
                      : "border-gray-700 bg-gray-900"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {/* Checkbox */}
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelect(run.id)}
                      className="mt-0.5 w-3.5 h-3.5 accent-amber-400 cursor-pointer flex-none"
                    />

                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center">
                        <span className="font-medium text-gray-200 truncate">{run.name}</span>
                        <span className="text-gray-500 ml-2 flex-none">{new Date(run.savedAt).toLocaleTimeString()}</span>
                      </div>
                      <div className="text-gray-400 mt-0.5">
                        ฿{fin.revenue.toLocaleString()} · {fin.marginPct.toFixed(1)}% · {fin.customersServed} served
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        <button
                          onClick={() => setCompareRun(isCompare ? null : run)}
                          className={`px-2 py-0.5 rounded ${isCompare ? "bg-purple-700 hover:bg-purple-600" : "bg-gray-700 hover:bg-gray-600"}`}
                        >
                          {isCompare ? "Comparing" : "Compare"}
                        </button>
                        <button onClick={() => handleExport(run, "csv")}
                          className="px-2 py-0.5 rounded bg-gray-700 hover:bg-gray-600">CSV</button>
                        <button onClick={() => handleExport(run, "md")}
                          className="px-2 py-0.5 rounded bg-gray-700 hover:bg-gray-600">MD</button>
                        <button onClick={() => handleExport(run, "xlsx")}
                          className="px-2 py-0.5 rounded bg-gray-700 hover:bg-gray-600">Excel</button>
                        <button onClick={() => handleDelete(run.id)}
                          className="ml-auto px-2 py-0.5 rounded bg-red-900 hover:bg-red-800 text-red-300">
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
