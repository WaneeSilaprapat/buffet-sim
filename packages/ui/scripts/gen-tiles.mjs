/**
 * Generates 16×16 pixel-art tiles in Metro City (Pokémon-style) interior palette.
 * Pure Node.js — no external dependencies. Uses built-in zlib for PNG compression.
 *
 * Run: node packages/ui/scripts/gen-tiles.mjs
 */

import { deflateSync } from "zlib";
import { writeFileSync, mkdirSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dir = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dir, "../public/assets/tiles");
mkdirSync(OUT, { recursive: true });

// ─── PNG builder (pure Node) ──────────────────────────────────────────────────
function crc32(buf) {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c;
  }
  let crc = 0xffffffff;
  for (const b of buf) crc = table[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const t = Buffer.from(type, "ascii");
  const d = Buffer.from(data);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(d.length);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([t, d])));
  return Buffer.concat([len, t, d, crcBuf]);
}

function makePNG(w, h, pixels /* Uint8Array RGBA, row-major */) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // RGBA
  ihdr[10] = ihdr[11] = ihdr[12] = 0;

  const raw = Buffer.alloc(h * (1 + w * 4));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 4)] = 0; // filter: None
    for (let x = 0; x < w; x++) {
      const s = (y * w + x) * 4;
      const d2 = y * (1 + w * 4) + 1 + x * 4;
      raw[d2]     = pixels[s];
      raw[d2 + 1] = pixels[s + 1];
      raw[d2 + 2] = pixels[s + 2];
      raw[d2 + 3] = pixels[s + 3];
    }
  }

  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ─── Pixel helpers ────────────────────────────────────────────────────────────
function rgba(r, g, b, a = 255) { return [r, g, b, a]; }
function hex(h, a = 255) {
  return rgba((h >> 16) & 0xff, (h >> 8) & 0xff, h & 0xff, a);
}

function canvas(w, h) {
  const px = new Uint8Array(w * h * 4);
  const set = (x, y, [r, g, b, a]) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const i = (y * w + x) * 4;
    px[i] = r; px[i+1] = g; px[i+2] = b; px[i+3] = a;
  };
  const fill = (x0, y0, x1, y1, col) => {
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) set(x, y, col);
  };
  return { px, set, fill, w, h };
}

function save(name, c) {
  const path = `${OUT}/${name}.png`;
  writeFileSync(path, makePNG(c.w, c.h, c.px));
  console.log(`  ✓  ${name}.png`);
}

// ─── Metro City interior palette ──────────────────────────────────────────────
// Derived from the Pokémon-style interior style visible in Metro City screenshots
const P = {
  // Floor (warm wood planks)
  plankA:  hex(0xd4aa78),   // light plank
  plankB:  hex(0xc89e68),   // medium plank
  plankC:  hex(0xbc9258),   // dark plank
  grain:   hex(0xa87840),   // grain / seam
  seam:    hex(0x886030),   // plank gap

  // Wall (beige interior wall)
  wallTop: hex(0x8a7060),   // dark cornice
  wallMid: hex(0xbea890),   // main wall
  wallBot: hex(0x9a7a60),   // baseboard
  wallAcc: hex(0xccc0b0),   // highlight stripe

  // Table
  tblSurf: hex(0xc87840),   // surface oak
  tblEdge: hex(0x8b4820),   // edge shadow
  tblHigh: hex(0xe09858),   // highlight
  tblLeg:  hex(0x603010),   // legs

  // Food counter (Metro City teal — from roof color)
  cntTop:  hex(0x48b898),   // teal counter top
  cntFace: hex(0x309070),   // counter front
  cntHigh: hex(0x70d8b8),   // highlight
  cntShadw:hex(0x207058),   // shadow

  // Entrance / door
  doorBlue:hex(0x4888d8),
  doorDark:hex(0x2050a0),
  doorHigh:hex(0x80b8f8),
  doorKnob:hex(0xf0c840),

  // Transparent
  clear:   rgba(0, 0, 0, 0),
};

// ─── Tile 1: floor.png — wood plank floor ──────────────────────────────────
{
  const c = canvas(16, 16);
  // Three horizontal planks separated by seams
  // Plank 1: rows 0-4
  c.fill(0,  0, 15, 4,  P.plankA);
  c.fill(0,  4, 15, 4,  P.plankC);  // mid highlight
  // Plank 2: rows 5-9
  c.fill(0,  5, 15, 9,  P.plankB);
  c.fill(0,  9, 15, 9,  P.plankC);
  // Plank 3: rows 10-14
  c.fill(0, 10, 15,14,  P.plankA);
  c.fill(0, 14, 15,14,  P.plankC);
  // Seam lines
  c.fill(0,  4, 15,  4, P.seam);
  c.fill(0,  9, 15,  9, P.seam);
  c.fill(0, 14, 15, 14, P.seam);
  // Vertical grain lines (every 5px, slightly darker)
  for (let y = 0; y < 16; y++) {
    for (const x of [4, 9]) {
      const base = Math.floor(y / 5); // which plank row
      const col = base % 2 === 0 ? P.plankC : P.grain;
      c.set(x, y, col);
    }
  }
  save("floor", c);
}

// ─── Tile 2: walls.png — interior wall segment ─────────────────────────────
{
  const c = canvas(16, 16);
  // Top cornice (rows 0-1)
  c.fill(0,  0, 15, 1, P.wallTop);
  // Main wall (rows 2-12)
  c.fill(0,  2, 15,12, P.wallMid);
  // Chair-rail accent (rows 6-7)
  c.fill(0,  6, 15, 6, P.wallAcc);
  c.fill(0,  7, 15, 7, P.wallTop);
  // Baseboard (rows 13-15)
  c.fill(0, 13, 15,13, P.wallTop);
  c.fill(0, 14, 15,15, P.wallBot);
  // Subtle shadow left edge
  for (let y = 2; y <= 12; y++) c.set(0, y, P.wallTop);
  save("walls", c);
}

// ─── Tile 3: table.png — round table top-down ──────────────────────────────
{
  const c = canvas(16, 16);
  // Floor underneath first
  c.fill(0, 0, 15, 15, P.plankA);

  // Warmer surface colors
  const TBL_SURF = hex(0x8a5c2e);   // warmer main surface
  const TBL_EDGE = hex(0x5a3a1a);   // darker shadow edge
  const TBL_HIGH = hex(0xa8764a);   // warm highlight

  // Round table: draw filled circle
  const cx = 7.5, cy = 7.5, r = 5.5;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const dx = x - cx, dy = y - cy;
      const dist = Math.sqrt(dx*dx + dy*dy);
      if (dist <= r - 1)       c.set(x, y, TBL_SURF);
      else if (dist <= r)      c.set(x, y, TBL_EDGE);
    }
  }
  // Highlight strip along top edge of table (row 3, inside circle)
  for (let x = 0; x < 16; x++) {
    const dx = x - cx, dy = 3 - cy;
    if (Math.sqrt(dx*dx + dy*dy) <= r - 1) c.set(x, 3, TBL_HIGH);
  }
  // Shadow strip along bottom edge of table (row 11, inside circle)
  for (let x = 0; x < 16; x++) {
    const dx = x - cx, dy = 11 - cy;
    if (Math.sqrt(dx*dx + dy*dy) <= r - 1) c.set(x, 11, TBL_EDGE);
  }
  // Highlight arc (top-left interior)
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const dx = x - cx, dy = y - cy;
      const dist = Math.sqrt(dx*dx + dy*dy);
      if (dist <= r - 2 && dx < -1 && dy < -1) c.set(x, y, TBL_HIGH);
    }
  }
  // Grain cross detail
  c.set(7, 5, TBL_EDGE); c.set(7, 9, TBL_EDGE);
  c.set(5, 7, TBL_EDGE); c.set(9, 7, TBL_EDGE);
  save("table", c);
}

// ─── Tile 4: food_counter.png — teal food station counter ──────────────────
{
  const c = canvas(16, 16);
  // Counter top (rows 0-10)
  c.fill(0,  0, 15,10, P.cntTop);
  // Highlight edge
  c.fill(0,  0, 15, 0, P.cntHigh);
  c.fill(0,  0,  0,10, P.cntHigh);
  // Counter face (rows 11-15)
  c.fill(0, 11, 15,15, P.cntFace);
  c.fill(0, 11, 15,11, P.cntShadw);
  // Tray lines on counter
  c.fill(3, 3, 12, 3, P.cntShadw);
  c.fill(3, 7, 12, 7, P.cntShadw);
  save("food_counter", c);
}

// ─── Tile 5: entrance.png — blue door tile ─────────────────────────────────
{
  const c = canvas(16, 16);
  c.fill(0, 0, 15, 15, P.doorBlue);
  // Door frame
  c.fill(0,  0, 15,  0, P.doorDark);
  c.fill(0, 15, 15, 15, P.doorDark);
  c.fill(0,  0,  0, 15, P.doorDark);
  c.fill(15, 0, 15, 15, P.doorDark);
  // Highlight top-left
  c.fill(1, 1, 14, 1, P.doorHigh);
  c.fill(1, 1,  1, 7, P.doorHigh);
  // Window panel
  c.fill(3, 3, 12, 9, P.doorHigh);
  c.fill(4, 4, 11, 8, hex(0xc0dcf8, 180));
  // Door knob
  c.set(12, 11, P.doorKnob);
  save("entrance", c);
}

// ─── Tile 6: wall_top.png — top wall shadow strip ──────────────────────────
{
  const c = canvas(16, 16);
  c.fill(0, 0, 15, 15, P.wallTop);
  c.fill(0, 4, 15, 15, P.wallMid);
  save("wall_top", c);
}

// ─── Tile 7: chair.png — restaurant chair, top-down view ───────────────────
{
  const c = canvas(16, 16);

  // Palette
  const FLOOR   = P.plankA;             // warm floor underneath
  const SEAT    = hex(0x8B5E3C);        // warm wood seat
  const SEAT_HI = hex(0xAA7A52);        // seat highlight
  const SEAT_SH = hex(0x6A3E20);        // seat shadow
  const LEG     = hex(0x4A2F1A);        // dark legs
  const BACK    = hex(0x5C3A1A);        // chair back (darker plank)
  const BACK_HI = hex(0x7A5030);        // back highlight

  // Fill floor base
  c.fill(0, 0, 15, 15, FLOOR);

  // Chair back (top of tile, rows 1-3, cols 3-12)
  c.fill(3, 1, 12, 3, BACK);
  c.fill(3, 1, 12, 1, BACK_HI);   // highlight top edge
  c.fill(3, 3, 12, 3, LEG);       // shadow bottom of back

  // Back legs (top, protruding from back corners)
  c.fill(3, 0, 4,  0, LEG);
  c.fill(11,0, 12, 0, LEG);

  // Seat (rows 4-11, cols 3-12)
  c.fill(3, 4, 12, 11, SEAT);
  // Highlight — top-left region
  c.fill(3, 4, 7,  6,  SEAT_HI);
  // Shadow — bottom edge of seat
  c.fill(3,11, 12, 11, SEAT_SH);

  // Front legs (rows 12-14, cols 3-4 and 11-12)
  c.fill(3, 12, 4,  14, LEG);
  c.fill(11,12, 12, 14, LEG);

  save("chair", c);
}

// ─── Tile 8: plant.png — decorative potted plant, top-down view ────────────
{
  const c = canvas(16, 16);

  const FLOOR    = P.plankA;
  const POT      = hex(0x5C3D2E);   // dark terracotta/brown pot
  const POT_HI   = hex(0x7A5540);   // pot highlight
  const POT_RIM  = hex(0x3E2418);   // pot rim shadow
  const SOIL     = hex(0x3A2010);   // soil visible inside
  const LEAF_DRK = hex(0x2D8A4E);   // dark green foliage
  const LEAF_MID = hex(0x45A85A);   // mid green
  const LEAF_HI  = hex(0x60C070);   // bright highlight dot

  // Floor base
  c.fill(0, 0, 15, 15, FLOOR);

  // Pot body (rows 9-14, cols 4-11)
  c.fill(4,  9, 11, 14, POT);
  c.fill(4,  9, 11,  9, POT_RIM);   // top rim shadow
  c.fill(4, 14, 11, 14, POT_RIM);   // bottom shadow
  c.fill(4,  9,  4, 14, POT_RIM);   // left shadow
  // Highlight right side
  c.fill(10, 10, 11, 13, POT_HI);
  // Soil in the middle of pot top
  c.fill(6, 10, 9, 12, SOIL);

  // Foliage — filled circle-ish blob occupying rows 1-8
  // Dark base blobs
  const foliagePx = [
    // [x, y, color]
    // centre mass
    ...[...Array(16)].flatMap((_, y) =>
      [...Array(16)].map((_, x) => {
        const dx = x - 7.5, dy = y - 5.5;
        const d = Math.sqrt(dx*dx + dy*dy);
        if (d <= 4.5) return [x, y, LEAF_DRK];
        return null;
      }).filter(Boolean)
    ),
  ];
  for (const [x, y] of foliagePx) c.set(x, y, LEAF_DRK);

  // Mid green lighter ring inside
  const foliageMid = [...Array(16)].flatMap((_, y) =>
    [...Array(16)].map((_, x) => {
      const dx = x - 7.5, dy = y - 5.5;
      const d = Math.sqrt(dx*dx + dy*dy);
      if (d <= 2.8) return [x, y];
      return null;
    }).filter(Boolean)
  );
  for (const [x, y] of foliageMid) c.set(x, y, LEAF_MID);

  // Highlight dots (top-left area of canopy)
  c.set(5, 3, LEAF_HI);
  c.set(6, 2, LEAF_HI);
  c.set(7, 3, LEAF_HI);
  c.set(6, 4, LEAF_MID);

  save("plant", c);
}

// ─── Tile 9: lamp.png — floor/wall lamp tile, top-down view ────────────────
{
  const c = canvas(16, 16);

  const FLOOR    = P.plankA;
  const BASE     = hex(0x3A2A1A);   // very dark base / stand
  const SHADE    = hex(0x5A3A20);   // lampshade body
  const SHADE_HI = hex(0x7A5538);   // shade highlight
  const GLOW_OUT = hex(0xFFA500, 180); // outer warm glow (semi-transparent)
  const GLOW_MID = hex(0xFFCC00, 210); // mid glow
  const GLOW_CTR = hex(0xFFE860, 255); // bright centre
  const GOLD_RIM = hex(0xFFD700);   // gold trim on shade

  // Floor base
  c.fill(0, 0, 15, 15, FLOOR);

  // Glow aura radiating outward (drawn first, underneath shade)
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const dx = x - 7.5, dy = y - 5.0;
      const d = Math.sqrt(dx*dx + dy*dy);
      if (d <= 2.0)       c.set(x, y, GLOW_CTR);
      else if (d <= 3.5)  c.set(x, y, GLOW_MID);
      else if (d <= 5.5)  c.set(x, y, GLOW_OUT);
    }
  }

  // Lamp stand / pole (rows 8-14, col 7-8)
  c.fill(7, 8, 8, 14, BASE);

  // Lamp base foot (rows 13-14, cols 5-10)
  c.fill(5, 13, 10, 14, BASE);

  // Lampshade body — trapezoid-ish (rows 2-7)
  c.fill(5, 4, 10, 7, SHADE);
  c.fill(4, 4, 10, 4, SHADE_HI);   // highlight top
  c.fill(5, 7, 10, 7, BASE);       // shade bottom shadow

  // Gold rim on top of shade
  c.fill(5, 3, 10, 3, GOLD_RIM);
  // Bright filament centre dot
  c.set(7, 4, GLOW_CTR);
  c.set(8, 4, GLOW_CTR);

  save("lamp", c);
}

// ─── Tile 10: floor_dark.png — darker checkerboard floor variant ────────────
{
  const c = canvas(16, 16);

  const LIGHT = hex(0xb8aa92);   // darkened light square (~15% darker than #d4c5a9)
  const DARK  = hex(0xad9e87);   // darkened dark square  (~15% darker than #c9b99a)

  // 4×4 checkerboard pattern
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const cell = Math.floor(x / 4) + Math.floor(y / 4);
      c.set(x, y, cell % 2 === 0 ? LIGHT : DARK);
    }
  }
  save("floor_dark", c);
}

// ─── Tile 11: wall_decor.png — framed picture hanging on wall ───────────────
{
  const c = canvas(16, 16);

  const WALL_BG   = hex(0x2d3748);   // matches wall tile dark bg
  const FRAME_OUT = hex(0xc8a96e);   // warm gold outer frame
  const FRAME_IN  = hex(0x9a7840);   // darker gold inner frame bevel
  const PIC_BG    = hex(0x6b8e6b);   // muted green landscape sky/ground
  const PIC_LAND  = hex(0x4a6e4a);   // darker landscape ground strip
  const PIC_SKY   = hex(0x8ab09a);   // lighter sky strip
  const PIC_DETL  = hex(0x3a5a3a);   // detail lines (tree silhouette dots)
  const NAIL      = hex(0x888888);   // small nail at top centre

  // Background — full wall color
  c.fill(0, 0, 15, 15, WALL_BG);

  // Nail at top centre (pixel 7, row 1)
  c.set(7, 1, NAIL);
  c.set(8, 1, NAIL);

  // Outer gold frame: 12×10 px centered → x: 2–13, y: 3–12
  c.fill(2, 3, 13, 12, FRAME_OUT);

  // Inner bevel (1px inside outer): x: 3–12, y: 4–11
  c.fill(3, 4, 12, 11, FRAME_IN);

  // Picture interior: x: 4–11, y: 5–10  (8×6 px)
  c.fill(4, 5, 11, 10, PIC_BG);

  // Sky strip (top 2 rows of picture)
  c.fill(4, 5, 11, 6, PIC_SKY);

  // Ground strip (bottom 2 rows of picture)
  c.fill(4, 9, 11, 10, PIC_LAND);

  // Simple detail: small tree-like dots on horizon (row 7-8, scattered x)
  for (const x of [5, 7, 9, 11]) c.set(x, 7, PIC_DETL);
  for (const x of [6, 8, 10])    c.set(x, 8, PIC_DETL);

  save("wall_decor", c);
}

// ─── Tile 12: bench.png — waiting-area wooden bench, top-down view ───────────
{
  const c = canvas(16, 16);

  const FLOOR    = hex(0xd4c5a9);   // floor colour (queue area)
  const FRAME    = hex(0x5C3A1A);   // bench frame / legs — dark wood
  const SEAT     = hex(0xA07850);   // seat surface — warm tan
  const SEAT_HI  = hex(0xBDA070);   // seat centre highlight
  const ARMREST  = hex(0x4A2C14);   // armrests — darkest wood
  const SHADOW   = hex(0x3A2010);   // shadow strip along bottom edge

  // Floor base (shows through corners and gaps)
  c.fill(0, 0, 15, 15, FLOOR);

  // ── Bench legs (four 2×2 blocks at corners, rows 12-14) ──────────────────
  c.fill(1, 12, 2, 14, FRAME);   // front-left leg
  c.fill(13,12,14, 14, FRAME);   // front-right leg
  c.fill(1,  2, 2,  4, FRAME);   // back-left leg
  c.fill(13, 2,14,  4, FRAME);   // back-right leg

  // ── Bench frame rails (horizontal bars connecting legs) ───────────────────
  // Back rail (row 2-3)
  c.fill(2, 2, 13, 3, FRAME);
  // Front rail (row 12-13)
  c.fill(2,12, 13,13, FRAME);
  // Side rails, left (col 1-2, rows 4-12)
  c.fill(1, 4,  2, 12, FRAME);
  // Side rails, right (col 13-14, rows 4-12)
  c.fill(13,4, 14, 12, FRAME);

  // ── Seat surface (main sitting area, rows 4-11, cols 3-12) ────────────────
  c.fill(3, 4, 12, 11, SEAT);

  // Centre highlight strip (lighter band across middle of seat)
  c.fill(4, 6, 11,  9, SEAT_HI);

  // ── Armrests — dark side strips at left and right seat edges ─────────────
  c.fill(2, 4,  3, 11, ARMREST);   // left armrest
  c.fill(12,4, 13, 11, ARMREST);   // right armrest

  // ── Shadow strip along the bottom edge of the bench ───────────────────────
  c.fill(1, 14, 14, 15, SHADOW);

  save("bench", c);
}

// ─── Tile 13: sofa.png — lounge/waiting-area sofa, top-down view ─────────────
{
  const c = canvas(16, 16);

  const FLOOR    = hex(0xd4c5a9);   // floor colour (matches floor tile)
  const BODY     = hex(0x3a6b7a);   // sofa body — warm dark teal/blue
  const BACKREST = hex(0x2a5060);   // backrest — slightly darker
  const SEAT     = hex(0x4a8090);   // seat — slightly lighter
  const ARMREST  = hex(0x2a5060);   // armrests — same as backrest
  const CUSHION  = hex(0x5a9aaa);   // cushion highlight
  const SHADOW   = hex(0x2a4a54);   // shadow strip at bottom

  // Floor base (shows through corners)
  c.fill(0, 0, 15, 15, FLOOR);

  // Sofa body: 14×10 px centered horizontally, starting at row 3
  // (cols 1-14, rows 3-12)
  c.fill(1, 3, 14, 12, BODY);

  // Sofa backrest: 14×4 px strip at top (rows 3-6, cols 1-14)
  c.fill(1, 3, 14, 6, BACKREST);

  // Sofa seat: slightly lighter, rows 7-12, 14 wide (cols 1-14)
  c.fill(1, 7, 14, 12, SEAT);

  // Left armrest: 3px wide, rows 4-12, cols 1-3
  c.fill(1, 4, 3, 12, ARMREST);

  // Right armrest: 3px wide, rows 4-12, cols 12-14
  c.fill(12, 4, 14, 12, ARMREST);

  // Cushion highlight: small rectangle in centre of seat (rows 8-11, cols 5-10)
  c.fill(5, 8, 10, 11, CUSHION);

  // Shadow at bottom: 1px row at row 13
  c.fill(1, 13, 14, 13, SHADOW);

  save("sofa", c);
}

// ─── Tile 14: outdoor_floor.png — outdoor pavement tile ─────────────────────
{
  const c = canvas(16, 16);

  const BASE    = hex(0x8a9a9e);   // cool gray base, slightly blue
  const BLOCK   = hex(0x9aabaf);   // paving stone block color
  const GROUT   = hex(0x6a7a7e);   // grout lines — 1px
  const HILITE  = hex(0xaabbbe);   // lighter highlight on every-other block

  // Base fill
  c.fill(0, 0, 15, 15, BASE);

  // 2×2 grid of pavement blocks:
  //   Top-left block:     cols 0-6,   rows 0-6
  //   Top-right block:    cols 9-15,  rows 0-6
  //   Bottom-left block:  cols 0-6,   rows 9-15
  //   Bottom-right block: cols 9-15,  rows 9-15
  // Grout: 1px horizontal at rows 7-8, 1px vertical at cols 7-8

  // Fill all four block areas
  c.fill(0, 0,  6,  6, BLOCK);   // top-left
  c.fill(9, 0, 15,  6, BLOCK);   // top-right
  c.fill(0, 9,  6, 15, BLOCK);   // bottom-left
  c.fill(9, 9, 15, 15, BLOCK);   // bottom-right

  // Grout lines (override block pixels)
  c.fill(0,  7, 15,  8, GROUT);  // horizontal grout
  c.fill(7,  0,  8, 15, GROUT);  // vertical grout

  // Texture variation: 1px lighter highlight at top-left corner of every-other block
  // Every-other blocks: top-left and bottom-right
  // Top-left block highlight (row 0, col 0)
  c.set(0, 0, HILITE);
  c.set(1, 0, HILITE);
  c.set(0, 1, HILITE);

  // Bottom-right block highlight (row 9, col 9)
  c.set(9,  9, HILITE);
  c.set(10, 9, HILITE);
  c.set(9, 10, HILITE);

  save("outdoor_floor", c);
}

console.log(`\nAll tiles saved to: ${OUT}\n`);
