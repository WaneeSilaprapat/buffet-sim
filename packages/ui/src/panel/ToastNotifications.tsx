import { useEffect, useRef, useState } from "react";
import { bus } from "@buffet/shared";
import type { SimSnapshot } from "@buffet/shared";

interface Toast {
  id: number;
  message: string;
  type: "warning" | "error" | "success";
}

const TOAST_TTL = 5_000;   // ms before auto-dismiss
const COOLDOWN  = 60;       // ticks between same-category warnings

let _nextId = 0;

export function ToastNotifications() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const queueWarnTick  = useRef(-COOLDOWN);
  const laneWarnTick   = useRef(-COOLDOWN);
  const marginWarnTick = useRef(-COOLDOWN * 2);

  useEffect(() => {
    const add = (message: string, type: Toast["type"]) => {
      const id = _nextId++;
      setToasts((prev) => [...prev.slice(-4), { id, message, type }]);
      setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), TOAST_TTL);
    };

    const handler = (s: SimSnapshot) => {
      if (s.stats.currentQueueLength > 15 && s.tick - queueWarnTick.current > COOLDOWN) {
        queueWarnTick.current = s.tick;
        add(`⚠ Queue at ${s.stats.currentQueueLength} — customers are leaving`, "warning");
      }

      const emptyLanes = s.foodLanes.filter((l) => l.stock === 0);
      if (emptyLanes.length > 0 && s.tick - laneWarnTick.current > COOLDOWN) {
        laneWarnTick.current = s.tick;
        const names = emptyLanes.map((l) => l.name).join(", ");
        add(`🔴 Food lane empty: ${names}`, "error");
      }

      if (s.financial.marginPct < 0 && s.tick > 60 && s.tick - marginWarnTick.current > COOLDOWN * 2) {
        marginWarnTick.current = s.tick;
        add(`📉 Margin ${s.financial.marginPct.toFixed(1)}% — operating at a loss`, "error");
      }

      if (s.financial.marginPct > 25 && s.tick > 360 && s.tick - marginWarnTick.current > COOLDOWN * 3) {
        marginWarnTick.current = s.tick;
        add(`✅ Margin ${s.financial.marginPct.toFixed(1)}% — excellent run so far!`, "success");
      }
    };

    bus.on("snapshot:update", handler);
    return () => bus.off("snapshot:update", handler);
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-16 right-3 z-40 flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`text-xs px-3 py-2 rounded-lg shadow-lg font-medium max-w-xs animate-fade-in ${
            t.type === "error"
              ? "bg-red-950/95 text-red-200 border border-red-800"
              : t.type === "warning"
              ? "bg-yellow-950/95 text-yellow-200 border border-yellow-800"
              : "bg-green-950/95 text-green-200 border border-green-800"
          }`}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
