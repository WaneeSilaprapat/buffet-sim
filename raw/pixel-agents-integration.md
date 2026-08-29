# Pixel Agents Visual Design Integration

**Date:** 2026-05-13

## What Pixel Agents uses

| Aspect | Spec |
|--------|------|
| Sprite sheet | 112×96 px per character |
| Frame size | 16×32 px (7 cols × 3 rows) |
| Row 0 (frames 0-6) | Facing DOWN: walk1, walk2, walk3, eat1, eat2, read1, read2 |
| Row 1 (frames 7-13) | Facing UP |
| Row 2 (frames 14-20) | Facing RIGHT (left = flipX) |
| Asset source | Metro City by JIK-A-4 on itch.io (CCO free) + pixel-agents GitHub has 6 pre-colored chars |
| Display scale | 2× (16px → 32px on screen) |
| Sprite anchor | bottom-center (0.5, 1.0) — matches Pokémon style |
| Depth sorting | `y + TILE_SIZE/2 + 0.5` per sprite (Pixel Agents formula) |
| Shadow | Ellipse under each sprite, depth = sprite_depth - 0.5 |

## Animation FSM states

| State | Animation key |
|-------|--------------|
| Walking horizontally | walk_right (flip for left) |
| Walking up | walk_up |
| Walking down / arriving | walk_down |
| Eating / seated | eat (frames 3-4) |
| Idle | idle_down / idle_up / idle_right |
| Leaving | walk_down at reduced alpha |

## Asset download steps

1. **Character sprites** (MIT license from pixel-agents repo):
   - URL: `https://github.com/pablodelucca/pixel-agents/tree/main/webview-ui/public/assets/characters`
   - Download: char1.png, char2.png, char3.png, char4.png
   - Place at: `packages/ui/public/assets/characters/`

2. **Floor/wall tiles** (CCO, Metro City pack):
   - URL: `https://jik-a-4.itch.io/metro`
   - Place floor.png and walls.png at: `packages/ui/public/assets/tiles/`

3. **Tier → sprite mapping** (in BuffetScene.ts):
   - bronze → char1.png
   - silver → char2.png
   - gold → char3.png
   - vip → char4.png

## Graceful fallback

If assets are not downloaded yet, BuffetScene auto-falls back to colored circles:
- bronze = white, silver = #B0BEC5, gold = #FFD700, vip = #CE93D8
- Game runs normally without any asset files

## Tilemap visual style (Metro City inspired)

- Floors: warm checkerboard beige (#d4c5a9 / #c9b99a)
- Walls: dark blue-gray (#2d3748) with lighter top edge (#4a5568)
- Tables: brown (#7c4b2a) with highlight + visible legs
- Food stations: dark slate (#555e6e) background
- Entrance: blue (#3b82f6) with door frame
