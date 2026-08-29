# Phase 3 — UI Plan

**Date:** 2026-05-13  
**Goal:** Phaser 3 canvas + React control panel + EventBus wiring. Gate: player sees customers walking, slider changes ticket price live.

## Canvas layout (640×512, 32px tiles, 20×16 grid)

```
Row 0:    top wall
Row 1:    food lane indicators (cols 2-6)
Row 2:    floor corridor
Row 3:    tables (cols 2,5,8,11,14)
Row 4:    floor
Row 5:    tables
Row 6:    floor
Row 7:    tables
Row 8:    floor
Row 9:    tables
Row 10:   floor corridor
Row 11-13: (buffer/extra seating if needed)
Row 14:   entrance (cols 9-11)
Row 15:   bottom wall
```

Tables use renderer-independent positions: 5 cols (x=2,5,8,11,14), 4 rows (y=3,5,7,9). Sim engine customer.tableId → renderer maps via `t_{idx}` → `idx % 5` col, `floor(idx/5) % 4` row.

## New files (19)

```
packages/ui/
├── package.json
├── index.html
├── vite.config.ts
├── tailwind.config.ts
├── postcss.config.ts
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css
    ├── game/
    │   ├── PhaserGame.tsx       # React wrapper creates Phaser.Game
    │   ├── GameBridge.ts        # Worker ↔ EventBus bridge
    │   └── scenes/
    │       └── BuffetScene.ts   # tilemap + customer sprites
    └── panel/
        ├── ControlPanel.tsx
        ├── Slider.tsx
        ├── MetricsBar.tsx
        ├── PresetLoader.tsx
        └── sections/
            ├── CustomerSection.tsx
            ├── FinanceSection.tsx
            ├── FoodSection.tsx
            └── SimSection.tsx
```

## Key decisions

- Phaser and React share state ONLY via EventBus (mitt singleton from @buffet/shared)
- Static tilemap drawn once in create() via Graphics → not redrawn each frame
- Food lane indicator Rectangles: color updated each snapshot (green/amber/red)
- Customer sprites: Phaser.GameObjects.Arc (circles), lerped toward target position
- Customer colors: bronze=white, silver=#B0BEC5, gold=#FFD700, vip=#CE93D8
- Worker imported via: `new URL('../../../sim-engine/worker.ts', import.meta.url)`
- Auto-start with large_buffet preset on app load
- Canvas: 640×512 (20×16 tiles × 32px)
- Panel: scrollable flex column on the right

## Dependencies

phaser@^3.88.0, react@^18, react-dom@^18, @types/react@^18, @types/react-dom@^18,
vite@^5, @vitejs/plugin-react@^4, tailwindcss@^3, autoprefixer@^10, postcss@^8
