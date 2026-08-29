import { useEffect, useRef } from "react";
import Phaser from "phaser";
import { BuffetScene, CANVAS_W, CANVAS_H } from "./scenes/BuffetScene.js";

export function PhaserGame({ running }: { running: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    gameRef.current = new Phaser.Game({
      type: Phaser.AUTO,
      width: CANVAS_W,
      height: CANVAS_H,
      parent: containerRef.current,
      backgroundColor: "#1a1a2e",
      scene: [BuffetScene],
      banner: false,
    });

    return () => {
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, []);

  return (
    <div className="relative flex-none">
      <div ref={containerRef} />
      {!running && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="bg-black/60 backdrop-blur-sm text-amber-300 text-sm font-medium px-5 py-3 rounded-xl border border-amber-900/50">
            ▶ Press Start to begin Day 1
          </div>
        </div>
      )}
      {/* Legend overlay */}
      <div className="absolute bottom-2 right-2 flex gap-3 text-xs bg-black/70 px-2 py-1 rounded pointer-events-none">
        <span className="text-gray-300 opacity-65">Queuing</span>
        <span className="text-gray-100">Seated</span>
        <span className="text-gray-400 opacity-40">Leaving</span>
      </div>
    </div>
  );
}
