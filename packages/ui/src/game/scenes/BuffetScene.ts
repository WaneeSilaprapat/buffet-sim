import Phaser from "phaser";
import { bus } from "@buffet/shared";
import type { SimSnapshot, LoyaltyTier, SimConfig } from "@buffet/shared";

// ─── Canvas / tile constants ──────────────────────────────────────────────────
export const TILE = 32;          // display size (px) — tiles are 16px scaled 2×
export const MAP_W = 28;
export const MAP_H = 22;
export const CANVAS_W = MAP_W * TILE;  // 896
export const CANVAS_H = MAP_H * TILE;  // 704

// ─── Pixel Agents sprite sheet spec ──────────────────────────────────────────
// Sheet: 112 × 96 px  →  7 cols × 3 rows, each frame 16 × 32 px
// Row 0 (frames  0– 6) = face DOWN  : walk1 walk2 walk3 eat1 eat2 read1 read2
// Row 1 (frames  7–13) = face UP
// Row 2 (frames 14–20) = face RIGHT (left = flipX)
const SPRITE_FRAME_W = 16;
const SPRITE_FRAME_H = 32;

const ANIM = {
  walk_down:  { start:  0, end:  2 },
  eat_down:   { start:  3, end:  4 },
  idle_down:  { frames: [1]  as number[] },
  walk_up:    { start:  7, end:  9 },
  idle_up:    { frames: [8]  as number[] },
  walk_right: { start: 14, end: 16 },
  idle_right: { frames: [15] as number[] },
  eat_up:     { start: 10, end: 11 },
  eat_right:  { start: 17, end: 18 },
};

// Sprite selection is deterministic by customer id hash (see spawnCustomer).
// All 6 chars are used; loyalty tier distinction is shown via alpha only.

// ─── Table renderer grid (5 cols × 4 rows) ───────────────────────────────────
const TABLE_COLS      = 5;
const TABLE_MAX_ROWS  = 4;
const TABLE_COL_START = 3;   // was 2
const TABLE_COL_STEP  = 4;   // was 3 — now chairs fit without overlap
const TABLE_ROW_START = 4;   // was 3
const TABLE_ROW_STEP  = 4;   // was 3

function tablePixelCenter(tableId: string): { x: number; y: number } {
  const idx = parseInt(tableId.replace("t_", ""), 10);
  const c = idx % TABLE_COLS;
  const r = Math.floor(idx / TABLE_COLS) % TABLE_MAX_ROWS;
  return {
    x: (TABLE_COL_START + c * TABLE_COL_STEP) * TILE + TILE / 2,
    y: (TABLE_ROW_START + r * TABLE_ROW_STEP) * TILE + TILE / 2,
  };
}

// ─── Map tile types ───────────────────────────────────────────────────────────
const T = { WALL: 0, FLOOR: 1, TABLE: 2, FOOD: 3, ENTRANCE: 4, WALL_TOP: 5, OUTDOOR: 6 } as const;
type TileType = (typeof T)[keyof typeof T];

const TILE_TEXTURE: Record<TileType, string> = {
  [T.WALL]:     "tile_wall",
  [T.FLOOR]:    "tile_floor",
  [T.TABLE]:    "tile_table",
  [T.FOOD]:     "tile_food",
  [T.ENTRANCE]: "tile_entrance",
  [T.WALL_TOP]: "tile_wall_top",
  [T.OUTDOOR]:  "tile_outdoor_floor",
};

function buildMap(): TileType[][] {
  const map: TileType[][] = Array.from({ length: MAP_H }, () =>
    Array(MAP_W).fill(T.FLOOR)
  );
  // Top wall (row 0)
  for (let c = 0; c < MAP_W; c++) map[0]![c] = T.WALL;
  // Left/right walls for rows 0–19 (interior)
  for (let r = 0; r < 20; r++) { map[r]![0] = T.WALL; map[r]![MAP_W - 1] = T.WALL; }
  // Inner top wall — full row 1
  for (let c = 0; c < MAP_W; c++) map[1]![c] = T.WALL_TOP;
  // Food counters row 1, cols 3–9 (7 lanes)
  for (let c = 3; c <= 9; c++) map[1]![c] = T.FOOD;
  // Tables at renderer grid positions
  for (let ci = 0; ci < TABLE_COLS; ci++) {
    for (let ri = 0; ri < TABLE_MAX_ROWS; ri++) {
      const col = TABLE_COL_START + ci * TABLE_COL_STEP;
      const row = TABLE_ROW_START + ri * TABLE_ROW_STEP;
      if (row < 19 && col < MAP_W - 1) map[row]![col] = T.TABLE;
    }
  }
  // Inner south wall (row 19) — WALL everywhere except cols 12-15 (entrance opening)
  for (let c = 0; c < MAP_W; c++) map[19]![c] = T.WALL;
  for (let c = 12; c <= 15; c++) map[19]![c] = T.ENTRANCE;
  // Outdoor pavement (rows 20-21)
  for (let r = 20; r < MAP_H; r++) {
    for (let c = 0; c < MAP_W; c++) map[r]![c] = T.OUTDOOR;
  }
  return map;
}

// ─── Customer runtime data ────────────────────────────────────────────────────
interface CustomerData {
  sprite:      Phaser.GameObjects.Sprite | null;
  circle:      Phaser.GameObjects.Arc    | null;
  shadow:      Phaser.GameObjects.Ellipse | null;
  targetX:     number;
  targetY:     number;
  lastAnimKey: string;
  flipX:       boolean;
  seatDir:     "up" | "down" | "right" | "right_flip" | null; // null = not seated
}

// ─── Waiter NPC runtime data ──────────────────────────────────────────────────
type PatrolZone = "tables" | "kitchen" | "manager";

interface WaiterData {
  sprite:      Phaser.GameObjects.Sprite | null;
  circle:      Phaser.GameObjects.Arc    | null;
  shadow:      Phaser.GameObjects.Ellipse;
  nameLabel:   Phaser.GameObjects.Text | null; // follows the sprite
  targetX:     number;
  targetY:     number;
  restTimer:   number;
  lastAnimKey: string;
  flipX:       boolean;
  zone:        PatrolZone;
}

// Ivan's visit phases (pre-scripted, driven by sim tick)
type IvanPhase = "waiting" | "entering" | "food" | "table" | "leaving" | "gone";

export class BuffetScene extends Phaser.Scene {
  private customers   = new Map<string, CustomerData>();
  private foodRects:  Phaser.GameObjects.Rectangle[] = [];
  private latestSnap: SimSnapshot | null = null;
  private spritesReady = false;
  private tilesReady   = false;

  // ─── Dynamic furniture layer ────────────────────────────────────────────────
  private furnitureLayer: Phaser.GameObjects.GameObject[] = [];
  private renderedTableCount = -1;

  // ─── Animatable table objects (keyed by tableId) ───────────────────────────
  private tableObjects = new Map<string, {
    img: Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle;
    origX: number;
    origY: number;
  }>();
  private activeMerges      = new Map<string, string[]>();     // groupId → tableIds
  private mergeTableImages  = new Map<string, Phaser.GameObjects.Image>(); // groupId → big table image

  // ─── Staff NPCs (waiters + chefs) ───────────────────────────────────────────
  private waiters: WaiterData[] = [];
  private waiterPatrolTargets: Array<{ x: number; y: number }> = [];
  private kitchenPatrolTargets: Array<{ x: number; y: number }> = [];
  private renderedWaiterCount = -1;
  private renderedChefCount   = -1;

  // ─── Ada — permanent manager NPC ────────────────────────────────────────────
  private adaNPC: WaiterData | null = null;

  // ─── Ivan — mystery visitor NPC ──────────────────────────────────────────────
  private ivanNPC: WaiterData | null = null;
  private ivanPhase: IvanPhase = "waiting";
  private ivanStars = 3;          // computed from live stats during his visit
  private ivanSpawnTick = 260;    // ~midday (720 tick day → ~10:00 + 6h = ~4 PM)
  private ticksPerDay   = 720;    // updated from configHandler

  // ─── Group-aware queue positions ────────────────────────────────────────────
  private queuePositions = new Map<string, { x: number; y: number }>();

  private readonly configHandler = (cfg: SimConfig) => {
    if (cfg.ticksPerDay !== undefined) this.ticksPerDay = cfg.ticksPerDay;
    if (cfg.tableCount !== undefined && cfg.tableCount !== this.renderedTableCount) {
      this.rebuildFurniture(cfg.tableCount);
      this.rebuildTableObjects(cfg.tableCount);
    }
    if (cfg.waiterCount !== undefined && cfg.waiterCount !== this.renderedWaiterCount) {
      this.rebuildWaiters(cfg.waiterCount);
    }
    if (cfg.chefCount !== undefined && cfg.chefCount !== this.renderedChefCount) {
      this.rebuildChefs(cfg.chefCount);
    }
  };

  private readonly snapHandler = (s: SimSnapshot) => { this.latestSnap = s; };

  constructor() { super({ key: "BuffetScene" }); }

  // ─── preload ────────────────────────────────────────────────────────────────
  preload(): void {
    // Customer spritesheets (char_0 … char_5)
    const charKeys: string[] = ["char_0", "char_1", "char_2", "char_3", "char_4", "char_5"];
    charKeys.forEach((key) => {
      this.load.spritesheet(key, `/assets/characters/${key}.png`, {
        frameWidth:  SPRITE_FRAME_W,
        frameHeight: SPRITE_FRAME_H,
      });
    });
    // Generic staff fallbacks (char_pa0 … char_pa5)
    ["char_pa0","char_pa1","char_pa2","char_pa3","char_pa4","char_pa5"].forEach((key) => {
      this.load.spritesheet(key, `/assets/characters/${key}.png`, { frameWidth: SPRITE_FRAME_W, frameHeight: SPRITE_FRAME_H });
    });
    // Named characters (all normalised to 112×96 = 7 cols × 3 rows, 16×32 per frame)
    ["waitress", "chef", "ada", "leon"].forEach((key) => {
      this.load.spritesheet(key, `/assets/characters/${key}.png`, { frameWidth: SPRITE_FRAME_W, frameHeight: SPRITE_FRAME_H });
    });

    // Metro City–style interior tile PNGs (generated by gen-tiles.mjs)
    this.load.image("tile_table_6",   "/assets/tiles/tile_table_6.png");  // merged 6-seat table
    this.load.image("tile_bigtable",  "/assets/tiles/tile_bigtable.png"); // Ivan's outdoor review table
    this.load.image("tile_floor",    "/assets/tiles/floor.png");
    this.load.image("tile_wall",     "/assets/tiles/walls.png");
    this.load.image("tile_table",    "/assets/tiles/table.png");
    this.load.image("tile_food",     "/assets/tiles/food_counter.png");
    this.load.image("tile_entrance", "/assets/tiles/entrance.png");

    // New decoration tiles
    this.load.image("tile_chair",    "/assets/tiles/chair.png");
    this.load.image("tile_plant",    "/assets/tiles/plant.png");
    this.load.image("tile_lamp",     "/assets/tiles/lamp.png");
    this.load.image("tile_wall_top", "/assets/tiles/wall_top.png");
    this.load.image("tile_bench",    "/assets/tiles/bench.png");

    // Outdoor tiles
    this.load.image("tile_outdoor_floor", "/assets/tiles/outdoor_floor.png");
    this.load.image("tile_sofa",          "/assets/tiles/sofa.png");

    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: { key: string }) => {
      console.warn(`[BuffetScene] Asset not found: ${file.key} — using fallback`);
    });
  }

  // ─── create ─────────────────────────────────────────────────────────────────
  create(): void {
    this.spritesReady = this.textures.exists("char_0");
    this.tilesReady   = this.textures.exists("tile_floor");

    this.drawTilemap();
    this.renderedTableCount = 20;
    this.createTableObjects(20);
    this.drawFurniture(20);
    this.createFoodLaneIndicators();
    this.buildWaiterPatrolTargets();
    if (this.spritesReady) this.registerAnimations();
    this.spawnAdaNPC();

    bus.on("snapshot:update", this.snapHandler);
    bus.on("config:update", this.configHandler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      bus.off("snapshot:update", this.snapHandler);
      bus.off("config:update", this.configHandler);
      for (const d of this.customers.values()) this.freeCustomer(d);
      this.customers.clear();
      for (const w of this.waiters) this.freeWaiter(w);
      this.waiters = [];
      if (this.adaNPC) { this.freeWaiter(this.adaNPC); this.adaNPC = null; }
      if (this.ivanNPC) { this.freeWaiter(this.ivanNPC); this.ivanNPC = null; }
      this.ivanPhase = "waiting";
    });
  }

  // ─── Animations (Pixel Agents sprite format) ─────────────────────────────
  private registerAnimations(): void {
    const FPS = 6;
    const allKeys = [
      "char_0","char_1","char_2","char_3","char_4","char_5",
      "char_pa0","char_pa1","char_pa2","char_pa3","char_pa4","char_pa5",
      "waitress","chef","ada","leon",
    ];
    for (const key of allKeys) {
      if (!this.textures.exists(key)) continue;
      const p = (n: string) => `${key}_${n}`;
      this.anims.create({ key: p("walk_down"),  frames: this.anims.generateFrameNumbers(key, ANIM.walk_down),  frameRate: FPS, repeat: -1 });
      this.anims.create({ key: p("walk_up"),    frames: this.anims.generateFrameNumbers(key, ANIM.walk_up),    frameRate: FPS, repeat: -1 });
      this.anims.create({ key: p("walk_right"), frames: this.anims.generateFrameNumbers(key, ANIM.walk_right), frameRate: FPS, repeat: -1 });
      this.anims.create({ key: p("eat"),        frames: this.anims.generateFrameNumbers(key, ANIM.eat_down),   frameRate: 4,   repeat: -1 });
      this.anims.create({ key: p("eat_up"),     frames: this.anims.generateFrameNumbers(key, ANIM.eat_up),     frameRate: 4,   repeat: -1 });
      this.anims.create({ key: p("eat_right"),  frames: this.anims.generateFrameNumbers(key, ANIM.eat_right),  frameRate: 4,   repeat: -1 });
      this.anims.create({ key: p("idle_down"),  frames: this.anims.generateFrameNumbers(key, ANIM.idle_down),  frameRate: 1,   repeat:  0 });
      this.anims.create({ key: p("idle_up"),    frames: this.anims.generateFrameNumbers(key, ANIM.idle_up),    frameRate: 1,   repeat:  0 });
      this.anims.create({ key: p("idle_right"), frames: this.anims.generateFrameNumbers(key, ANIM.idle_right), frameRate: 1,   repeat:  0 });
    }
  }

  // ─── Animatable table objects ────────────────────────────────────────────────
  private createTableObjects(tableCount = 20): void {
    const scale = TILE / 16;
    for (let ri = 0; ri < TABLE_MAX_ROWS; ri++) {
      for (let ci = 0; ci < TABLE_COLS; ci++) {
        const idx = ri * TABLE_COLS + ci;
        if (idx >= tableCount) break;
        const col = TABLE_COL_START + ci * TABLE_COL_STEP;
        const row = TABLE_ROW_START + ri * TABLE_ROW_STEP;
        if (row >= 19 || col >= MAP_W - 1) continue;
        const px = col * TILE + TILE / 2;
        const py = row * TILE + TILE / 2;
        const tableId = `t_${idx}`;
        const img: Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle =
          this.tilesReady && this.textures.exists("tile_table")
            ? this.add.image(px, py, "tile_table").setScale(scale).setDepth(1)
            : this.add.rectangle(px, py, TILE - 4, TILE - 4, 0x7c4b2a).setDepth(1);
        this.tableObjects.set(tableId, { img, origX: px, origY: py });
      }
    }
  }

  private rebuildTableObjects(tableCount: number): void {
    for (const { img } of this.tableObjects.values()) img.destroy();
    this.tableObjects.clear();
    this.activeMerges.clear();
    for (const img of this.mergeTableImages.values()) img.destroy();
    this.mergeTableImages.clear();
    this.createTableObjects(tableCount);
  }

  // ─── Table merge / unmerge animation ────────────────────────────────────────
  private animateMerge(groupId: string, tableIds: string[]): void {
    if (tableIds.length < 2) return;

    const sorted = [...tableIds].sort((a, b) => tablePixelCenter(a).x - tablePixelCenter(b).x);

    // Collect horizontally adjacent pairs in the same visual row
    let validMerge = false;
    for (let i = 0; i < sorted.length - 1; i++) {
      const idA = sorted[i]!;
      const idB = sorted[i + 1]!;
      const objA = this.tableObjects.get(idA);
      const objB = this.tableObjects.get(idB);
      if (!objA || !objB) continue;
      const posA = tablePixelCenter(idA);
      const posB = tablePixelCenter(idB);
      if (Math.abs(posA.y - posB.y) > TILE * 2) continue;
      validMerge = true;
      const shift = Math.floor((posB.x - posA.x) * 0.42);
      const isLast = i === sorted.length - 2;
      this.tweens.add({ targets: objA.img, x: objA.origX + shift, duration: 550, ease: "Back.easeOut" });
      if (isLast) {
        this.tweens.add({
          targets: objB.img, x: objB.origX - shift, duration: 550, ease: "Back.easeOut",
          onComplete: () => this.showMergedTableImage(groupId, sorted),
        });
      } else {
        this.tweens.add({ targets: objB.img, x: objB.origX - shift, duration: 550, ease: "Back.easeOut" });
      }
    }
    void validMerge;
  }

  private showMergedTableImage(groupId: string, sortedIds: string[]): void {
    if (!this.textures.exists("tile_table_6")) return;
    if (this.mergeTableImages.has(groupId)) return; // already shown

    const leftPos  = tablePixelCenter(sortedIds[0]!);
    const rightPos = tablePixelCenter(sortedIds[sortedIds.length - 1]!);

    // Skip if not same visual row
    if (Math.abs(leftPos.y - rightPos.y) > TILE * 2) return;

    // Hide the individual table tiles so they don't show behind the merged image
    for (const id of sortedIds) {
      this.tableObjects.get(id)?.img.setVisible(false);
    }

    const centerX     = (leftPos.x + rightPos.x) / 2;
    const centerY     = leftPos.y;
    // Target display width: span of table positions + 1 tile padding each side
    const targetW     = (rightPos.x - leftPos.x) + TILE * 2.5;
    // tile_table_6.png is 320×72 px — scale uniformly to targetW
    const scale       = targetW / 320;

    const img = this.add.image(centerX, centerY, "tile_table_6")
      .setScale(scale)
      .setDepth(1.6)
      .setAlpha(0)
      .setOrigin(0.5, 0.5);

    // Fade in so it doesn't pop
    this.tweens.add({ targets: img, alpha: 1, duration: 250 });
    this.mergeTableImages.set(groupId, img);
  }

  private animateUnmerge(groupId: string, tableIds: string[]): void {
    // Remove the merged table image first
    const mergedImg = this.mergeTableImages.get(groupId);
    if (mergedImg) {
      this.tweens.add({
        targets: mergedImg, alpha: 0, duration: 200,
        onComplete: () => { mergedImg.destroy(); },
      });
      this.mergeTableImages.delete(groupId);
    }
    // Restore individual table visibility, then slide back
    for (const id of tableIds) {
      const obj = this.tableObjects.get(id);
      if (!obj) continue;
      obj.img.setVisible(true);
      this.tweens.add({ targets: obj.img, x: obj.origX, y: obj.origY, duration: 380, ease: "Power1.easeIn" });
    }
  }

  // ─── Staff NPC patrol system ─────────────────────────────────────────────────
  private buildWaiterPatrolTargets(): void {
    this.waiterPatrolTargets = [];
    for (let ri = 0; ri < TABLE_MAX_ROWS; ri++) {
      for (let ci = 0; ci < TABLE_COLS; ci++) {
        this.waiterPatrolTargets.push(tablePixelCenter(`t_${ri * TABLE_COLS + ci}`));
      }
    }
    this.kitchenPatrolTargets = [];
    for (let c = 3; c <= 9; c++) {
      this.kitchenPatrolTargets.push({ x: c * TILE + TILE / 2, y: TILE + TILE / 2 });
      this.kitchenPatrolTargets.push({ x: c * TILE + TILE / 2, y: 2 * TILE + TILE / 2 });
    }
  }

  private spawnStaffNPC(
    spriteKey: string,
    zone: PatrolZone,
    spawnX: number,
    spawnY: number,
    tint = 0xffffff,
    timerOffset = 0,
    labelText: string | null = null,
    labelColor = "#ffd700",
  ): WaiterData {
    const shadow = this.add.ellipse(spawnX, spawnY + 13, 16, 6, 0x000000, 0.22);
    let sprite: Phaser.GameObjects.Sprite | null = null;
    let circle: Phaser.GameObjects.Arc | null = null;
    if (this.spritesReady && this.textures.exists(spriteKey)) {
      sprite = this.add.sprite(spawnX, spawnY, spriteKey, 1)
        .setScale(2).setOrigin(0.5, 1.0).setTint(tint);
      sprite.anims.play(`${spriteKey}_idle_down`, true);
    } else {
      circle = this.add.arc(spawnX, spawnY, 7, 0, 360, false, tint);
    }
    const nameLabel = labelText
      ? this.add.text(spawnX - 10, spawnY - 42, labelText, {
          fontSize: "8px", color: labelColor, fontFamily: "monospace", fontStyle: "bold",
        }).setDepth(60)
      : null;
    const idleKey = `${spriteKey}_idle_down`;
    return { sprite, circle, shadow, nameLabel, targetX: spawnX, targetY: spawnY, restTimer: 80 + timerOffset, lastAnimKey: idleKey, flipX: false, zone };
  }

  private pickPatrolTarget(zone: PatrolZone): { x: number; y: number } {
    const pool = zone === "kitchen"
      ? this.kitchenPatrolTargets
      : this.waiterPatrolTargets;
    if (pool.length === 0) return { x: CANVAS_W / 2, y: CANVAS_H / 2 };
    return pool[Math.floor(Math.random() * pool.length)]!;
  }

  // Floor waiters use the Waitress sprite
  private rebuildWaiters(count: number): void {
    for (const w of this.waiters.filter(w => w.zone === "tables")) this.freeWaiter(w);
    this.waiters = this.waiters.filter(w => w.zone !== "tables");
    this.renderedWaiterCount = count;
    const FALLBACK = ["char_pa0","char_pa1","char_pa2","char_pa3"] as const;
    for (let i = 0; i < count; i++) {
      const key = this.textures.exists("waitress") ? "waitress" : FALLBACK[i % FALLBACK.length]!;
      const spawnX = (3 + i * 3) * TILE + TILE / 2;
      const spawnY = 18 * TILE + TILE / 2;
      this.waiters.push(this.spawnStaffNPC(key, "tables", spawnX, spawnY, 0xffffff, i * 35));
    }
  }

  // Kitchen chefs use the Chef sprite, patrol food counters only
  private rebuildChefs(count: number): void {
    for (const w of this.waiters.filter(w => w.zone === "kitchen")) this.freeWaiter(w);
    this.waiters = this.waiters.filter(w => w.zone !== "kitchen");
    this.renderedChefCount = count;
    const FALLBACK = ["char_pa4","char_pa5"] as const;
    for (let i = 0; i < count; i++) {
      const key = this.textures.exists("chef") ? "chef" : FALLBACK[i % FALLBACK.length]!;
      const spawnX = (4 + i * 2) * TILE + TILE / 2;
      const spawnY = TILE + TILE / 2;
      this.waiters.push(this.spawnStaffNPC(key, "kitchen", spawnX, spawnY, 0xffffff, i * 20));
    }
  }

  // Ada — permanent manager NPC, always visible
  private spawnAdaNPC(): void {
    if (this.adaNPC) { this.freeWaiter(this.adaNPC); this.adaNPC = null; }
    const key = this.textures.exists("ada") ? "ada" : "char_pa0";
    const spawnX = 13 * TILE + TILE / 2;
    const spawnY = 18 * TILE + TILE / 2;
    // Ada always has a name label that follows her
    this.adaNPC = this.spawnStaffNPC(key, "manager", spawnX, spawnY, 0xffffff, 0, "Ada ⭐", "#ffd700");
  }

  // ─── Ada reactive: responds to empty food lanes, directs nearest chef ────────
  private adaReactToSnap(snap: SimSnapshot): void {
    if (!this.adaNPC) return;
    const emptyLane = snap.foodLanes.find(l => l.stock === 0);
    if (!emptyLane) return;

    const laneIdx = snap.foodLanes.indexOf(emptyLane);
    const laneX = (3 + laneIdx) * TILE + TILE / 2;
    const laneY = 2 * TILE + TILE / 2;

    // Only reroute if Ada isn't already heading to this lane area
    if (Math.abs(this.adaNPC.targetX - laneX) > TILE * 2) {
      this.adaNPC.targetX = laneX;
      this.adaNPC.targetY = laneY + TILE; // just below the counter
      this.adaNPC.restTimer = 110;

      // Direct nearest kitchen-zone chef to the same lane
      const adaX = this.adaNPC.sprite?.x ?? this.adaNPC.circle?.x ?? laneX;
      const adaY = this.adaNPC.sprite?.y ?? this.adaNPC.circle?.y ?? laneY;
      void adaX; void adaY;
      const nearestChef = [...this.waiters]
        .filter(w => w.zone === "kitchen")
        .sort((a, b) => {
          const ax = a.sprite?.x ?? a.circle?.x ?? 0;
          const ay = a.sprite?.y ?? a.circle?.y ?? 0;
          const bx = b.sprite?.x ?? b.circle?.x ?? 0;
          const by = b.sprite?.y ?? b.circle?.y ?? 0;
          return Math.hypot(laneX - ax, laneY - ay) - Math.hypot(laneX - bx, laneY - by);
        })[0];
      if (nearestChef) {
        nearestChef.targetX = laneX;
        nearestChef.targetY = laneY;
        nearestChef.restTimer = 140;
      }
    }
  }

  // ─── Ivan mystery visitor NPC ─────────────────────────────────────────────────
  private getIvanWaypoint(phase: IvanPhase): { x: number; y: number } {
    switch (phase) {
      case "entering": return { x: 13 * TILE + TILE / 2, y: 19 * TILE + TILE / 2 };
      case "food":     return { x: 6  * TILE + TILE / 2, y: 3  * TILE + TILE / 2 };
      case "table":    return { x: 21 * TILE + TILE / 2, y: 20 * TILE + TILE / 2 + 8 }; // Ivan's own outdoor table
      case "leaving":  return { x: 13 * TILE + TILE / 2, y: 22 * TILE };
      default:         return { x: 13 * TILE + TILE / 2, y: 22 * TILE };
    }
  }

  private updateIvanNPC(snap: SimSnapshot): void {
    const { tick } = snap;
    const leaveAt = this.ticksPerDay - 100;

    // Phase transitions
    if (this.ivanPhase === "waiting" && tick >= this.ivanSpawnTick) {
      // Spawn Ivan at the entrance
      const key = this.textures.exists("char_1") ? "char_1" : "char_0";
      const wp = this.getIvanWaypoint("entering");
      // Spawn off-screen (outdoor) then walk in
      this.ivanNPC = this.spawnStaffNPC(key, "manager", 13 * TILE + TILE / 2, 21 * TILE, 0xffee88, 0, "Ivan 🔍", "#ffffff");
      if (this.ivanNPC.sprite) this.ivanNPC.sprite.setDepth(200);
      this.ivanNPC.targetX = wp.x;
      this.ivanNPC.targetY = wp.y;
      this.ivanPhase = "entering";
    }

    if (!this.ivanNPC) return;

    const ivanX = this.ivanNPC.sprite?.x ?? this.ivanNPC.circle?.x ?? 0;
    const ivanY = this.ivanNPC.sprite?.y ?? this.ivanNPC.circle?.y ?? 0;
    const atTarget = Math.abs(ivanX - this.ivanNPC.targetX) < 5 && Math.abs(ivanY - this.ivanNPC.targetY) < 5;

    if (this.ivanPhase === "entering" && atTarget) {
      const wp = this.getIvanWaypoint("food");
      this.ivanNPC.targetX = wp.x; this.ivanNPC.targetY = wp.y;
      if (this.ivanNPC.nameLabel) this.ivanNPC.nameLabel.setText("Ivan 😋");
      this.ivanPhase = "food";
    }

    if (this.ivanPhase === "food" && atTarget) {
      const wp = this.getIvanWaypoint("table");
      this.ivanNPC.targetX = wp.x; this.ivanNPC.targetY = wp.y;
      if (this.ivanNPC.nameLabel) this.ivanNPC.nameLabel.setText("Ivan 📝");
      this.ivanPhase = "table";
    }

    if (tick >= leaveAt && (this.ivanPhase === "table" || this.ivanPhase === "food")) {
      // Compute Ivan's star rating from live stats before he leaves
      this.ivanStars = this.computeIvanStars(snap);
      const starsStr = "⭐".repeat(this.ivanStars);
      if (this.ivanNPC.nameLabel) this.ivanNPC.nameLabel.setText(`Ivan ${starsStr}`);
      const wp = this.getIvanWaypoint("leaving");
      this.ivanNPC.targetX = wp.x; this.ivanNPC.targetY = wp.y;
      this.ivanPhase = "leaving";
    }

    if (this.ivanPhase === "leaving" && ivanY > 21 * TILE) {
      bus.emit("ivan:rating", { stars: this.ivanStars });
      this.freeWaiter(this.ivanNPC);
      this.ivanNPC = null;
      this.ivanPhase = "gone";
    }
  }

  private computeIvanStars(snap: SimSnapshot): number {
    let stars = 5;
    const { stats, financial } = snap;
    if (stats.avgSatisfaction < 40)     stars -= 2;
    else if (stats.avgSatisfaction < 60) stars -= 1;
    if (stats.peakQueueLength > 20)      stars -= 1;
    if (stats.totalCustomersLost > 15)   stars -= 1;
    if (financial.marginPct < 0)         stars = Math.min(stars, 2);
    return Math.max(1, Math.min(5, stars));
  }

  private moveNPC(w: WaiterData): void {
    const curX = w.sprite?.x ?? w.circle?.x ?? 0;
    const curY = w.sprite?.y ?? w.circle?.y ?? 0;
    const dx = w.targetX - curX;
    const dy = w.targetY - curY;
    const atTarget = Math.abs(dx) < 3 && Math.abs(dy) < 3;

    if (atTarget) {
      w.restTimer--;
      if (w.restTimer <= 0) {
        const t = this.pickPatrolTarget(w.zone);
        w.targetX = t.x;
        w.targetY = t.y;
        w.restTimer = 80 + Math.floor(Math.random() * 130);
      }
      if (w.sprite) {
        const idleKey = `${w.sprite.texture.key}_idle_down`;
        if (w.lastAnimKey !== idleKey) { w.sprite.anims.play(idleKey, true); w.lastAnimKey = idleKey; }
      }
    } else {
      const SPEED = 0.055;
      if (w.sprite) {
        w.sprite.x += dx * SPEED;
        w.sprite.y += dy * SPEED;
        w.shadow.x = w.sprite.x;
        w.shadow.y = w.sprite.y + 13;
        w.sprite.setDepth(10 + w.sprite.y);
        w.shadow.setDepth(9 + w.sprite.y);
        const key = w.sprite.texture.key;
        let animKey: string; let flipX = false;
        if (Math.abs(dx) >= Math.abs(dy)) { animKey = `${key}_walk_right`; flipX = dx < 0; }
        else { animKey = dy < 0 ? `${key}_walk_up` : `${key}_walk_down`; }
        if (animKey !== w.lastAnimKey || flipX !== w.flipX) {
          w.sprite.setFlipX(flipX); w.sprite.anims.play(animKey, true);
          w.lastAnimKey = animKey; w.flipX = flipX;
        }
      } else if (w.circle) {
        w.circle.x += dx * SPEED;
        w.circle.y += dy * SPEED;
        w.shadow.x = w.circle.x; w.shadow.y = w.circle.y + 6;
      }
    }
    // Keep name label above the sprite
    if (w.nameLabel) {
      const nx = (w.sprite?.x ?? w.circle?.x ?? w.targetX) - 10;
      const ny = (w.sprite?.y ?? w.circle?.y ?? w.targetY) - 44;
      w.nameLabel.setPosition(nx, ny);
    }
  }

  private tickWaiters(): void {
    for (const w of this.waiters) this.moveNPC(w);
    if (this.adaNPC)  this.moveNPC(this.adaNPC);
    if (this.ivanNPC) this.moveNPC(this.ivanNPC);
  }

  private freeWaiter(w: WaiterData): void {
    w.sprite?.destroy(); w.circle?.destroy(); w.shadow?.destroy(); w.nameLabel?.destroy();
  }

  // ─── Tilemap using generated PNG tiles ──────────────────────────────────────
  private drawTilemap(): void {
    const map = buildMap();
    const scale = TILE / 16; // 16px tiles → 32px display

    for (let r = 0; r < MAP_H; r++) {
      for (let c = 0; c < MAP_W; c++) {
        const tile = map[r]![c]!;
        const px = c * TILE + TILE / 2;
        const py = r * TILE + TILE / 2;

        // TABLE tiles are drawn separately as animatable objects — skip here
        if (tile === T.TABLE) continue;

        if (this.tilesReady) {
          const texKey = TILE_TEXTURE[tile];
          if (this.textures.exists(texKey)) {
            this.add.image(px, py, texKey).setScale(scale).setDepth(0);
          } else {
            this.drawFallbackTile(c, r, tile);
          }
        } else {
          this.drawFallbackTile(c, r, tile);
        }
      }
    }

    // Overlay labels
    this.add.text(3 * TILE + 3, TILE + 6, "▲ FOOD", {
      fontSize: "7px", color: "#204030", fontFamily: "monospace", fontStyle: "bold",
    }).setDepth(2);
    this.add.text(13 * TILE + 4, 19 * TILE + 10, "ENTER", {
      fontSize: "8px", color: "#1a3a6e", fontFamily: "monospace",
    }).setDepth(2);
    this.add.text(10 * TILE, 20 * TILE + 4, "◀ OUTDOOR WAITING AREA ▶", {
      fontSize: "6px", color: "#7a9090", fontFamily: "monospace",
    }).setDepth(2);
  }

  private drawFallbackTile(c: number, r: number, tile: TileType): void {
    const colors: Record<TileType, number> = {
      [T.WALL]:     0x2d3748,
      [T.FLOOR]:    0xd4c5a9,
      [T.TABLE]:    0x7c4b2a,
      [T.FOOD]:     0x48b898,
      [T.ENTRANCE]: 0x4888d8,
      [T.WALL_TOP]: 0x3a4a5e,
      [T.OUTDOOR]:  0x8a9a9e,
    };
    const g = this.add.graphics().setDepth(0);
    g.fillStyle(colors[tile] ?? 0x888888, 1);
    g.fillRect(c * TILE + 1, r * TILE + 1, TILE - 2, TILE - 2);
  }

  // ─── Furniture: chairs, plants, lamps, wall decorations ─────────────────────
  private drawFurniture(tableCount = 20): void {
    const scale = TILE / 16;
    const add = <T extends Phaser.GameObjects.GameObject>(obj: T): T => {
      this.furnitureLayer.push(obj);
      return obj;
    };

    const chairOffsets = [
      { dx: 0,     dy: -TILE },  // North
      { dx: 0,     dy:  TILE },  // South
      { dx: -TILE, dy: 0    },   // West
      { dx:  TILE, dy: 0    },   // East
    ];

    // Chairs around every table (respect tableCount)
    let drawnTables = 0;
    for (let ci = 0; ci < TABLE_COLS; ci++) {
      for (let ri = 0; ri < TABLE_MAX_ROWS; ri++) {
        if (drawnTables >= tableCount) break;
        drawnTables++;
        const col = TABLE_COL_START + ci * TABLE_COL_STEP;
        const row = TABLE_ROW_START + ri * TABLE_ROW_STEP;
        if (row >= 19 || col >= MAP_W - 1) continue;
        const cx = col * TILE + TILE / 2;
        const cy = row * TILE + TILE / 2;

        for (const o of chairOffsets) {
          if (this.tilesReady && this.textures.exists("tile_chair")) {
            add(this.add.image(cx + o.dx, cy + o.dy, "tile_chair")
              .setScale(scale).setDepth(1));
          } else {
            // Fallback: small brown square
            const g = add(this.add.graphics().setDepth(1));
            g.fillStyle(0x6b3f1c, 1);
            g.fillRect(cx + o.dx - 5, cy + o.dy - 5, 10, 10);
          }
        }
      }
      if (drawnTables >= tableCount) break;
    }

    // Decorative plants — near food counter corners and entrance corners
    const plantPositions: Array<{ col: number; row: number }> = [
      { col: 1,         row: 2 },
      { col: MAP_W - 2, row: 2 },
      { col: 1,         row: MAP_H - 3 },
      { col: MAP_W - 2, row: MAP_H - 3 },
    ];
    // Middle decoration strip along row 2 — every 6th column
    for (let c = 7; c < MAP_W - 2; c += 6) {
      plantPositions.push({ col: c, row: 2 });
    }

    for (const { col, row } of plantPositions) {
      const px = col * TILE + TILE / 2;
      const py = row * TILE + TILE / 2;
      if (this.tilesReady && this.textures.exists("tile_plant")) {
        add(this.add.image(px, py, "tile_plant").setScale(scale).setDepth(1));
      } else {
        const g = add(this.add.graphics().setDepth(1));
        g.fillStyle(0x2d6a2d, 1);
        g.fillRect(px - 6, py - 6, 12, 12);
      }
    }

    // Lamps along north inner wall (row 2) at selected columns
    const lampCols = [2, MAP_W - 3, Math.floor(MAP_W / 2)];
    for (const col of lampCols) {
      const px = col * TILE + TILE / 2;
      const py = 2 * TILE + TILE / 2;
      if (this.tilesReady && this.textures.exists("tile_lamp")) {
        add(this.add.image(px, py, "tile_lamp").setScale(scale).setDepth(1));
      } else {
        const g = add(this.add.graphics().setDepth(1));
        g.fillStyle(0xf5d060, 1);
        g.fillCircle(px, py, 6);
      }
    }

    // Wall decorations — programmatic (no tile needed)

    // Clock on north wall
    add(this.add.rectangle(7 * TILE + TILE / 2, TILE + TILE / 2, 14, 14, 0xd4c0a0).setDepth(2));
    add(this.add.rectangle(7 * TILE + TILE / 2, TILE + TILE / 2, 10, 10, 0x2d2d3e).setDepth(2));
    add(this.add.text(7 * TILE + 4, TILE + 7, "◷", { fontSize: "9px", color: "#f0d080", fontFamily: "monospace" }).setDepth(3));

    // Picture frame
    add(this.add.rectangle(15 * TILE + TILE / 2, TILE + TILE / 2, 20, 14, 0x8b5e3c).setDepth(2));
    add(this.add.rectangle(15 * TILE + TILE / 2, TILE + TILE / 2, 16, 10, 0x4a7c5e).setDepth(2));

    // Restaurant name plaque near entrance
    add(this.add.text(Math.floor(MAP_W / 2) * TILE - 30, (MAP_H - 3) * TILE, "BUFFET SIM 101", {
      fontSize: "8px", color: "#f0d080", fontFamily: "monospace", fontStyle: "bold",
    }).setDepth(2));

    // Waiting bench area — outdoor (row 20)
    const BENCH_COLS = [8, 10, 12, 16, 18];
    for (const benchCol of BENCH_COLS) {
      const bx = benchCol * TILE + TILE / 2;
      const by = 20 * TILE + TILE / 2;
      if (this.tilesReady && this.textures.exists("tile_bench")) {
        add(this.add.image(bx, by, "tile_bench").setScale(scale).setDepth(1));
      } else {
        // fallback: small tan rectangle
        const g = add(this.add.graphics().setDepth(1));
        g.fillStyle(0xa07850, 1);
        g.fillRect(bx - 10, by - 5, 20, 10);
      }
    }

    // Waiting area label
    add(this.add.text(9 * TILE, 20 * TILE - 4, "WAITING AREA", {
      fontSize: "6px", color: "#c8a96e", fontFamily: "monospace", fontStyle: "bold",
    }).setDepth(2));

    // Ivan's outdoor review table — right side of outdoor area
    if (this.tilesReady && this.textures.exists("tile_bigtable")) {
      // tile_bigtable is 192×42 px; display at 2× scale = 192×42 visual pixels ≈ 6×1.3 tiles
      add(this.add.image(21 * TILE + TILE / 2, 20 * TILE + TILE / 2 - 2, "tile_bigtable")
        .setScale(1).setDepth(1));
      add(this.add.text(19 * TILE + 4, 20 * TILE - 6, "Ivan's table", {
        fontSize: "6px", color: "#aaaaff", fontFamily: "monospace",
      }).setDepth(2));
    }
  }

  // ─── Rebuild furniture when table count changes ───────────────────────────
  private rebuildFurniture(tableCount: number): void {
    for (const obj of this.furnitureLayer) obj.destroy();
    this.furnitureLayer = [];
    this.renderedTableCount = tableCount;
    this.drawFurniture(tableCount);
  }

  // ─── Food lane indicator rectangles (colored by stock level) ────────────────
  private createFoodLaneIndicators(): void {
    // Will be rebuilt on first snapshot — just initialize empty
    this.foodRects = [];
  }

  // ─── update ──────────────────────────────────────────────────────────────────
  override update(): void {
    if (this.latestSnap) {
      this.renderSnapshot(this.latestSnap);
      this.latestSnap = null;
    }
    this.tickWaiters();

    // Lerp every customer toward its target + animate
    for (const data of this.customers.values()) {
      const curX = data.sprite?.x ?? data.circle?.x ?? 0;
      const curY = data.sprite?.y ?? data.circle?.y ?? 0;
      const dx = data.targetX - curX;
      const dy = data.targetY - curY;
      const moving = Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5;

      if (data.sprite) {
        data.sprite.x += dx * 0.08;
        data.sprite.y += dy * 0.08;
        if (data.shadow) { data.shadow.x = data.sprite.x; data.shadow.y = data.sprite.y + 13; }
        // Y-based depth sort (Pixel Agents formula)
        const depth = 10 + data.sprite.y + TILE / 2 + 0.5;
        data.sprite.setDepth(depth);
        if (data.shadow) data.shadow.setDepth(depth - 0.5);
        this.updateAnim(data, dx, dy, moving);
      } else if (data.circle) {
        data.circle.x += dx * 0.10;
        data.circle.y += dy * 0.10;
        if (data.shadow) { data.shadow.x = data.circle.x; data.shadow.y = data.circle.y + 6; }
        const depth = 10 + data.circle.y;
        data.circle.setDepth(depth);
        if (data.shadow) data.shadow.setDepth(depth - 0.5);
      }
    }
  }

  // ─── Snapshot rendering ────────────────────────────────────────────────────
  private renderSnapshot(snap: SimSnapshot): void {
    // Recompute grouped queue positions before updating targets
    this.recomputeQueuePositions(snap);
    // Ada reacts to kitchen emergencies
    this.adaReactToSnap(snap);
    // Ivan advances through his visit
    this.updateIvanNPC(snap);

    // Lazily build food lane rects if count changed
    if (this.foodRects.length !== snap.foodLanes.length) {
      for (const rect of this.foodRects) rect.destroy();
      this.foodRects = snap.foodLanes.map((_, i) => {
        const rect = this.add
          .rectangle((3 + i) * TILE + TILE / 2, TILE + TILE / 2, TILE - 6, TILE - 6, 0x4caf50)
          .setDepth(3);
        this.add.text((3 + i) * TILE + 10, TILE + 9, String(i + 1), {
          fontSize: "8px", color: "#0a2010", fontFamily: "monospace", fontStyle: "bold",
        }).setDepth(4);
        return rect;
      });
    }

    // Food lane colors
    snap.foodLanes.forEach((lane, i) => {
      const rect = this.foodRects[i]; if (!rect) return;
      const ratio = lane.maxCapacity > 0 ? lane.stock / lane.maxCapacity : 0;
      rect.setFillStyle(ratio > 0.4 ? 0x4caf50 : ratio > 0.1 ? 0xffc107 : 0xf44336);
    });

    // Remove departed customers
    const activeIds = new Set(snap.customers.map((c) => c.id));
    for (const [id, data] of this.customers) {
      if (!activeIds.has(id)) { this.freeCustomer(data); this.customers.delete(id); }
    }

    // Upsert
    for (const customer of snap.customers) {
      const target = this.targetFor(customer);
      let data = this.customers.get(customer.id);
      if (!data) {
        data = this.spawnCustomer(customer, target);
        this.customers.set(customer.id, data);
      } else {
        data.targetX = target.x;
        data.targetY = target.y;
      }

      // Set seatDir for seated/eating customers
      if ((customer.state === "seated" || customer.state === "eating") && customer.tableId) {
        const h = hashCode(customer.id);
        const slotIdx = h % 4;
        const SEAT_DIRS = ["down", "up", "right", "right_flip"] as const;
        data.seatDir = SEAT_DIRS[slotIdx] ?? null;
      } else {
        data.seatDir = null;
      }

      const alpha = customer.state === "leaving" ? 0.38 : customer.state === "queuing" ? 0.65 : 1.0;
      data.sprite?.setAlpha(alpha);
      data.circle?.setAlpha(alpha);
    }

    // ── Table slide animation: detect new / ended multi-table groups ──────────
    const seatedGroupTables = new Map<string, string[]>(); // groupId → unique tableIds
    for (const c of snap.customers) {
      if (!c.groupId || !c.tableId) continue;
      if (c.state !== "seated" && c.state !== "eating") continue;
      const list = seatedGroupTables.get(c.groupId) ?? [];
      if (!list.includes(c.tableId)) list.push(c.tableId);
      seatedGroupTables.set(c.groupId, list);
    }

    // Trigger slide-together for newly merged groups
    for (const [gid, tableIds] of seatedGroupTables) {
      if (tableIds.length < 2) continue;
      if (!this.activeMerges.has(gid)) {
        this.activeMerges.set(gid, tableIds);
        this.animateMerge(gid, tableIds);
      }
    }
    // Slide back tables whose group has departed
    for (const [gid, tableIds] of this.activeMerges) {
      if (!seatedGroupTables.has(gid)) {
        this.activeMerges.delete(gid);
        this.animateUnmerge(gid, tableIds);
      }
    }
  }

  // ─── Grouped queue positioning ────────────────────────────────────────────────
  private recomputeQueuePositions(snap: SimSnapshot): void {
    this.queuePositions.clear();

    // Collect groups and solos (deterministic order by first member's hash)
    const groups: string[][] = [];
    const seen = new Set<string>();

    for (const c of snap.customers) {
      if (c.state !== "queuing" || seen.has(c.id)) continue;
      if (c.groupId) {
        const members = snap.customers
          .filter((m) => m.state === "queuing" && m.groupId === c.groupId)
          .map((m) => m.id);
        members.forEach((id) => seen.add(id));
        groups.push(members);
      } else {
        seen.add(c.id);
        groups.push([c.id]);
      }
    }

    groups.sort((a, b) => hashCode(a[0]!) - hashCode(b[0]!));

    const SPACING   = TILE - 4;       // px between members in same group
    const GROUP_GAP = TILE + 4;       // px gap between groups
    const ROW_Y     = [20 * TILE + TILE / 2 - 4, 20 * TILE + TILE / 2 + 14]; // front/back row
    let x = 3 * TILE;

    for (const group of groups) {
      // Groups larger than 3: wrap into 2 rows (front row = first 3, back = rest)
      for (let i = 0; i < group.length; i++) {
        const col = i % 3;
        const row = i < 3 ? 0 : 1;
        this.queuePositions.set(group[i]!, {
          x: x + col * SPACING,
          y: ROW_Y[row]!,
        });
      }
      const groupWidthCols = Math.min(group.length, 3);
      x += groupWidthCols * SPACING + GROUP_GAP;

      // Wrap if overflow
      if (x > (MAP_W - 4) * TILE) x = 3 * TILE;
    }
  }

  // ─── Spawn new customer visual ──────────────────────────────────────────────
  private spawnCustomer(
    customer: import("@buffet/shared").CustomerAgent,
    target: { x: number; y: number }
  ): CustomerData {
    const sx = 13 * TILE + TILE / 2;
    const sy = 20 * TILE + TILE / 2; // outdoor spawn
    // Deterministic sprite from customer id hash — cycles through all 6 chars
    // All named characters included — Leon appears as a regular customer
    const CHAR_KEYS = ["char_0","char_1","char_2","char_3","char_4","char_5","leon"] as const;
    const key = CHAR_KEYS[hashCode(customer.id) % CHAR_KEYS.length] ?? "char_0";

    if (this.spritesReady && key && this.textures.exists(key)) {
      const shadow = this.add.ellipse(sx, sy + 13, 16, 6, 0x000000, 0.22);
      const sprite = this.add.sprite(sx, sy, key, 1)
        .setScale(2)           // 16px × 2 = 32px
        .setOrigin(0.5, 1.0);  // bottom-center — Pixel Agents anchor
      sprite.anims.play(`${key}_idle_down`, true);
      return { sprite, circle: null, shadow, targetX: target.x, targetY: target.y, lastAnimKey: `${key}_idle_down`, flipX: false, seatDir: null };
    }

    // Fallback colored circle
    const TIER_COLOR: Record<LoyaltyTier, number> = {
      bronze: 0xf5f5f5, silver: 0xb0bec5, gold: 0xffd700, vip: 0xce93d8,
    };
    const shadow = this.add.ellipse(sx, sy + 6, 14, 5, 0x000000, 0.18);
    const circle = this.add.arc(sx, sy, 7, 0, 360, false, TIER_COLOR[customer.loyaltyTier]);
    return { sprite: null, circle, shadow, targetX: target.x, targetY: target.y, lastAnimKey: "idle", flipX: false, seatDir: null };
  }

  // ─── Animation FSM (mirrors Pixel Agents state machine) ──────────────────
  private updateAnim(data: CustomerData, dx: number, dy: number, moving: boolean): void {
    if (!data.sprite) return;
    const key = data.sprite.texture.key;
    let animKey: string;
    let flipX = false;

    if (data.sprite.alpha < 0.5) {
      animKey = `${key}_walk_down`;
    } else if (!moving && data.seatDir !== null) {
      // Seated: face toward the table
      if (data.seatDir === "up")         animKey = `${key}_idle_up`;
      else if (data.seatDir === "down")  animKey = `${key}_idle_down`;
      else                               animKey = `${key}_idle_right`;
      flipX = data.seatDir === "right_flip";

      // If truly arrived at seat, play directional eat animation
      const atSeat = Math.abs(dx) < 4 && Math.abs(dy) < 4;
      if (atSeat && data.sprite.alpha > 0.9 && data.seatDir !== null) {
        switch (data.seatDir) {
          case "up":         animKey = `${key}_eat_up`;    flipX = false; break;
          case "right":      animKey = `${key}_eat_right`; flipX = false; break;
          case "right_flip": animKey = `${key}_eat_right`; flipX = true;  break;
          default:           animKey = `${key}_eat`;        flipX = false; break; // "down"
        }
      }
    } else if (!moving) {
      // Non-seated idle — stay in last facing direction
      if (data.lastAnimKey.includes("_up"))         animKey = `${key}_idle_up`;
      else if (data.lastAnimKey.includes("_right"))  animKey = `${key}_idle_right`;
      else                                           animKey = `${key}_idle_down`;
    } else if (Math.abs(dx) >= Math.abs(dy)) {
      animKey = `${key}_walk_right`;
      flipX   = dx < 0;
    } else {
      animKey = dy < 0 ? `${key}_walk_up` : `${key}_walk_down`;
    }

    if (animKey !== data.lastAnimKey || flipX !== data.flipX) {
      data.sprite.setFlipX(flipX);
      data.sprite.anims.play(animKey, true);
      data.lastAnimKey = animKey;
      data.flipX = flipX;
    }
  }

  // ─── Target position per state ────────────────────────────────────────────
  private targetFor(customer: { state: string; tableId: string | null; id: string }): { x: number; y: number } {
    const h = hashCode(customer.id);
    switch (customer.state) {
      case "queuing": {
        // Use pre-computed group-aware position; fallback if not yet computed
        const qp = this.queuePositions.get(customer.id);
        if (qp) return qp;
        const BENCH_COLS = [8, 10, 12, 16, 18];
        const benchCol = BENCH_COLS[h % BENCH_COLS.length]!;
        return { x: benchCol * TILE + TILE / 2, y: 20 * TILE + TILE / 2 };
      }
      case "seated":
      case "eating": {
        if (customer.tableId) {
          const pos = tablePixelCenter(customer.tableId);
          // 4 chair slots: N, S, W, E
          const SLOTS = [
            { dx: 0,     dy: -TILE },   // 0 = North
            { dx: 0,     dy:  TILE },   // 1 = South
            { dx: -TILE, dy: 0    },    // 2 = West
            { dx:  TILE, dy: 0    },    // 3 = East
          ];
          const slot = SLOTS[h % 4]!;
          return { x: pos.x + slot.dx, y: pos.y + slot.dy };
        }
        return { x: CANVAS_W / 2, y: CANVAS_H / 2 };
      }
      case "leaving":
        return { x: 13 * TILE + TILE / 2, y: 22 * TILE }; // exits off bottom
      default:
        return { x: 13 * TILE + TILE / 2, y: 19 * TILE + TILE / 2 };
    }
  }

  private freeCustomer(d: CustomerData): void {
    d.sprite?.destroy(); d.circle?.destroy(); d.shadow?.destroy();
  }
}

function hashCode(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}
