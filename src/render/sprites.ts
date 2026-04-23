// Procedural pixel art sprite factory for Phase 1.
//
// Each item is drawn at native resolution (multiples of TILE_W = 64 wide,
// 96 tall) into an OffscreenCanvas/HTMLCanvasElement. The isometric room
// renderer pulls these cached bitmaps and blits them; the global
// `image-rendering: pixelated` rule keeps scaling crisp.

export const NATIVE_TILE_W = 64; // 2 * 32 (2:1 iso projection)
export const NATIVE_TILE_H = 32;
export const NATIVE_ITEM_H = 96;

type Ctx = CanvasRenderingContext2D;

type Palette = Record<string, string>;

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
  }
  return c;
}

function rect(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x | 0, y | 0, w | 0, h | 0);
}

// Draw a 64x32 isometric diamond (tile top) filled with `fill`, outlined with `stroke`.
function isoDiamond(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string, stroke?: string) {
  const halfW = w / 2;
  const halfH = h / 2;
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x + halfW, y);
  ctx.lineTo(x + w, y + halfH);
  ctx.lineTo(x + halfW, y + h);
  ctx.lineTo(x, y + halfH);
  ctx.closePath();
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}

// Draw a tidy "box on top of an iso tile" — used as a base for many items.
// Base footprint is 32w x ~16h on the tile; height is `bodyH` px.
function isoBox(
  ctx: Ctx,
  cx: number, // center x (on the tile diamond's center)
  baseY: number, // y of bottom-back tip
  halfW: number, // half tile width used (8..20)
  halfH: number,
  bodyH: number,
  colTop: string,
  colLeft: string,
  colRight: string,
  outline = '#050607',
) {
  // Diamond top
  ctx.fillStyle = colTop;
  ctx.beginPath();
  ctx.moveTo(cx, baseY - bodyH);
  ctx.lineTo(cx + halfW, baseY - bodyH + halfH);
  ctx.lineTo(cx, baseY - bodyH + halfH * 2);
  ctx.lineTo(cx - halfW, baseY - bodyH + halfH);
  ctx.closePath();
  ctx.fill();
  // Left face
  ctx.fillStyle = colLeft;
  ctx.beginPath();
  ctx.moveTo(cx - halfW, baseY - bodyH + halfH);
  ctx.lineTo(cx, baseY - bodyH + halfH * 2);
  ctx.lineTo(cx, baseY + halfH);
  ctx.lineTo(cx - halfW, baseY);
  ctx.closePath();
  ctx.fill();
  // Right face
  ctx.fillStyle = colRight;
  ctx.beginPath();
  ctx.moveTo(cx + halfW, baseY - bodyH + halfH);
  ctx.lineTo(cx, baseY - bodyH + halfH * 2);
  ctx.lineTo(cx, baseY + halfH);
  ctx.lineTo(cx + halfW, baseY);
  ctx.closePath();
  ctx.fill();
  // Outline (subtle)
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx, baseY - bodyH);
  ctx.lineTo(cx + halfW, baseY - bodyH + halfH);
  ctx.lineTo(cx + halfW, baseY);
  ctx.lineTo(cx, baseY + halfH);
  ctx.lineTo(cx - halfW, baseY);
  ctx.lineTo(cx - halfW, baseY - bodyH + halfH);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, baseY - bodyH + halfH * 2);
  ctx.lineTo(cx, baseY + halfH);
  ctx.stroke();
}

// --- Individual item drawers. Canvas size is 64x96, origin top-left.
// The item's footprint base sits at y=72 (bottom of tile diamond) centered at x=32.

type Drawer = (ctx: Ctx, palette: Palette) => void;

const LAB_PAL: Palette = {
  metal: '#4b5a7a',
  metalDark: '#2e3a56',
  metalHi: '#7a8aab',
  accent: '#5ef2ff',
  accentDim: '#2aa8c0',
  warn: '#ffcf4d',
  leaf: '#3ba55c',
  leafDark: '#1f6e3a',
  pot: '#8b5a2b',
  potDark: '#5a3b1a',
  wood: '#a06a3a',
  woodDark: '#5e3d1e',
  white: '#e7ecf4',
  gray: '#8d9bb5',
  dark: '#0b0f1a',
  panel: '#111829',
  red: '#e24b4b',
};

const BASE_Y = 72; // Where the footprint's "floor center" sits on the 64x96 canvas.

function drawPottedPlant(ctx: Ctx, p: Palette) {
  // Terracotta pot
  isoBox(ctx, 32, BASE_Y, 10, 5, 10, p.pot, p.potDark, p.pot, p.dark);
  // Soil
  rect(ctx, 24, BASE_Y - 12, 16, 2, '#3d2412');
  // Leaves (cluster)
  const leafSpots: Array<[number, number, string]> = [
    [30, 48, p.leafDark], [34, 46, p.leaf], [28, 50, p.leaf],
    [36, 50, p.leafDark], [32, 44, p.leaf], [26, 52, p.leafDark],
    [38, 48, p.leaf], [30, 40, p.leaf], [34, 38, p.leafDark],
    [32, 36, p.leaf], [28, 44, p.leafDark], [36, 44, p.leaf],
    [30, 54, p.leaf], [34, 54, p.leafDark],
  ];
  for (const [x, y, c] of leafSpots) {
    rect(ctx, x, y, 3, 3, c);
  }
  // Stem highlight
  rect(ctx, 31, 54, 1, 4, '#1f4a27');
}

function drawDeskLamp(ctx: Ctx, p: Palette) {
  // Base
  isoBox(ctx, 32, BASE_Y, 8, 4, 3, p.metal, p.metalDark, p.metalHi, p.dark);
  // Stem
  rect(ctx, 31, 50, 2, 16, p.metalDark);
  // Arm (diagonal)
  rect(ctx, 32, 48, 10, 2, p.metalDark);
  // Shade
  rect(ctx, 38, 42, 10, 2, p.metal);
  rect(ctx, 40, 44, 8, 4, p.metalDark);
  rect(ctx, 42, 48, 4, 2, p.warn); // bulb glow
  // Light spill
  rect(ctx, 40, 50, 8, 1, '#3a3008');
}

function drawOfficeChair(ctx: Ctx, p: Palette) {
  // Wheelbase
  rect(ctx, 22, BASE_Y - 2, 20, 4, p.metalDark);
  rect(ctx, 20, BASE_Y + 2, 4, 2, p.metal);
  rect(ctx, 40, BASE_Y + 2, 4, 2, p.metal);
  rect(ctx, 30, BASE_Y + 2, 4, 2, p.metal);
  // Post
  rect(ctx, 31, BASE_Y - 12, 2, 10, p.metalDark);
  // Seat
  isoBox(ctx, 32, BASE_Y - 10, 14, 7, 4, p.panel, p.dark, p.metalDark, p.dark);
  // Back
  rect(ctx, 24, 34, 16, 22, p.panel);
  rect(ctx, 24, 34, 16, 2, p.metalDark);
  rect(ctx, 24, 54, 16, 2, p.dark);
  // Armrests
  rect(ctx, 22, 42, 2, 10, p.metalDark);
  rect(ctx, 40, 42, 2, 10, p.metalDark);
}

function drawWorkDesk(ctx: Ctx, p: Palette) {
  // Top surface
  isoBox(ctx, 32, BASE_Y - 4, 22, 11, 12, p.wood, p.woodDark, '#8a5a30', p.dark);
  // Desk front detail
  rect(ctx, 22, 60, 20, 2, p.woodDark);
  // Monitor base
  rect(ctx, 30, 46, 4, 2, p.metalDark);
  rect(ctx, 26, 48, 12, 2, p.metal);
  // Monitor
  rect(ctx, 24, 30, 16, 18, p.metalDark);
  rect(ctx, 26, 32, 12, 14, '#0a1830');
  rect(ctx, 27, 33, 10, 12, p.accent);
  rect(ctx, 28, 34, 2, 2, p.dark); // pixel
  rect(ctx, 32, 36, 3, 1, p.dark);
  rect(ctx, 29, 40, 6, 1, p.dark);
  // Keyboard
  rect(ctx, 25, 58, 14, 3, p.metalDark);
  rect(ctx, 26, 59, 12, 1, p.white);
}

function drawBookshelf(ctx: Ctx, p: Palette) {
  // Frame
  rect(ctx, 20, 20, 24, 52, p.woodDark);
  rect(ctx, 22, 22, 20, 48, p.wood);
  // Shelves (3 rows)
  for (let row = 0; row < 3; row++) {
    const y = 24 + row * 16;
    rect(ctx, 22, y + 14, 20, 1, p.woodDark);
    // books
    let x = 23;
    const colors = ['#e24b4b', '#3ba55c', '#5ef2ff', '#ffcf4d', '#8b5cf6', '#e89a4b'];
    while (x < 41) {
      const w = 2 + ((x * 7 + row * 3) % 3);
      const c = colors[(x + row) % colors.length];
      rect(ctx, x, y + 2, w, 12, c);
      rect(ctx, x, y + 2, 1, 12, p.dark);
      x += w;
    }
  }
  // Shadow base
  rect(ctx, 20, 72, 24, 2, p.dark);
}

function drawRug(ctx: Ctx, p: Palette) {
  // Low-profile rug: iso diamond on floor, layered colors.
  isoDiamond(ctx, 4, 60, 56, 28, '#a04838', p.dark);
  isoDiamond(ctx, 10, 63, 44, 22, '#c46b4a');
  isoDiamond(ctx, 18, 66, 28, 14, '#ffcf4d');
  isoDiamond(ctx, 24, 69, 16, 8, '#a04838');
  // Fringe hints
  rect(ctx, 4, 73, 2, 1, p.dark);
  rect(ctx, 58, 73, 2, 1, p.dark);
}

function drawWallClock(ctx: Ctx, p: Palette) {
  // Hangs on wall: place it high on the canvas.
  // Outer ring
  rect(ctx, 24, 14, 16, 16, p.metalDark);
  rect(ctx, 26, 16, 12, 12, p.white);
  // Ticks
  rect(ctx, 31, 16, 2, 1, p.dark);
  rect(ctx, 31, 27, 2, 1, p.dark);
  rect(ctx, 26, 21, 1, 2, p.dark);
  rect(ctx, 37, 21, 1, 2, p.dark);
  // Hands
  rect(ctx, 31, 20, 1, 3, p.dark);
  rect(ctx, 32, 22, 4, 1, p.red);
  // Mount
  rect(ctx, 31, 30, 2, 2, p.metalDark);
}

function drawTrashCan(ctx: Ctx, p: Palette) {
  // Cylinder-ish can
  rect(ctx, 26, 46, 12, 22, p.metalDark);
  rect(ctx, 27, 46, 10, 22, p.metal);
  rect(ctx, 28, 46, 8, 1, p.metalHi);
  // Lid slit
  rect(ctx, 26, 44, 12, 3, p.metalHi);
  rect(ctx, 30, 45, 4, 1, p.dark);
  // Base
  rect(ctx, 26, 68, 12, 2, p.dark);
}

function drawWhiteboard(ctx: Ctx, p: Palette) {
  // Hangs on back wall; simple rectangle with scribbles.
  rect(ctx, 14, 14, 36, 28, p.metalDark);
  rect(ctx, 16, 16, 32, 24, p.white);
  // Scribbles
  rect(ctx, 19, 20, 10, 1, p.red);
  rect(ctx, 19, 24, 16, 1, p.dark);
  rect(ctx, 19, 28, 12, 1, p.accent);
  rect(ctx, 19, 32, 8, 1, p.dark);
  // Marker tray
  rect(ctx, 14, 42, 36, 2, p.metalDark);
  rect(ctx, 20, 43, 4, 1, p.red);
  rect(ctx, 26, 43, 4, 1, p.accent);
  rect(ctx, 32, 43, 4, 1, '#3ba55c');
}

function drawFilingCabinet(ctx: Ctx, p: Palette) {
  rect(ctx, 22, 32, 20, 40, p.metalDark);
  rect(ctx, 23, 33, 18, 38, p.metal);
  // Drawers
  for (let i = 0; i < 3; i++) {
    const y = 34 + i * 12;
    rect(ctx, 23, y, 18, 11, p.metal);
    rect(ctx, 23, y + 11, 18, 1, p.metalDark);
    rect(ctx, 30, y + 4, 4, 2, p.metalDark); // handle
  }
  rect(ctx, 22, 72, 20, 1, p.dark);
}

function drawSmallPainting(ctx: Ctx, p: Palette) {
  // Hangs on back wall
  rect(ctx, 22, 14, 20, 18, p.woodDark);
  rect(ctx, 24, 16, 16, 14, '#112244');
  // Abstract shapes
  rect(ctx, 26, 18, 5, 5, p.warn);
  rect(ctx, 32, 21, 6, 3, p.red);
  rect(ctx, 28, 26, 8, 2, p.accent);
  rect(ctx, 24, 30, 16, 1, p.dark);
}

function drawSideTable(ctx: Ctx, p: Palette) {
  // Table
  isoBox(ctx, 32, BASE_Y - 12, 12, 6, 2, p.wood, p.woodDark, p.wood, p.dark);
  // Legs
  rect(ctx, 22, BASE_Y - 10, 2, 12, p.woodDark);
  rect(ctx, 40, BASE_Y - 10, 2, 12, p.woodDark);
  rect(ctx, 31, BASE_Y - 10, 2, 12, p.woodDark);
  // Mug on top
  rect(ctx, 30, 52, 4, 5, p.white);
  rect(ctx, 34, 53, 2, 3, p.white);
  rect(ctx, 30, 52, 4, 1, '#6a3a1a');
}

function drawFloorPlant(ctx: Ctx, p: Palette) {
  // Big pot
  isoBox(ctx, 32, BASE_Y, 12, 6, 14, p.pot, p.potDark, p.pot, p.dark);
  // Big leaves (palmy)
  const spots: Array<[number, number, string]> = [
    [32, 28, p.leaf], [28, 30, p.leafDark], [36, 30, p.leaf],
    [26, 34, p.leaf], [38, 34, p.leafDark],
    [24, 40, p.leafDark], [40, 40, p.leaf],
    [26, 46, p.leaf], [38, 46, p.leafDark],
    [30, 32, p.leafDark], [34, 32, p.leaf],
    [32, 40, p.leaf],
  ];
  for (const [x, y, c] of spots) rect(ctx, x, y, 3, 5, c);
  // Stems
  rect(ctx, 31, 50, 2, 6, p.leafDark);
}

function drawStool(ctx: Ctx, p: Palette) {
  // Seat
  isoBox(ctx, 32, BASE_Y - 10, 10, 5, 3, p.wood, p.woodDark, p.wood, p.dark);
  // Legs
  rect(ctx, 24, BASE_Y - 8, 2, 10, p.woodDark);
  rect(ctx, 38, BASE_Y - 8, 2, 10, p.woodDark);
  rect(ctx, 31, BASE_Y - 8, 2, 10, p.woodDark);
}

function drawMiniFridge(ctx: Ctx, p: Palette) {
  // Body
  rect(ctx, 22, 40, 20, 32, p.white);
  rect(ctx, 22, 40, 20, 2, p.gray);
  rect(ctx, 22, 70, 20, 2, p.dark);
  // Door seam
  rect(ctx, 22, 54, 20, 1, p.gray);
  // Handle
  rect(ctx, 39, 46, 2, 4, p.metalDark);
  rect(ctx, 39, 58, 2, 6, p.metalDark);
  // Magnet
  rect(ctx, 26, 58, 3, 3, p.warn);
  rect(ctx, 30, 60, 3, 2, p.red);
  // Shadow base
  rect(ctx, 22, 72, 20, 1, p.dark);
}

const DRAWERS: Record<string, Drawer> = {
  potted_plant: drawPottedPlant,
  desk_lamp: drawDeskLamp,
  office_chair: drawOfficeChair,
  work_desk: drawWorkDesk,
  bookshelf: drawBookshelf,
  rug: drawRug,
  wall_clock: drawWallClock,
  trash_can: drawTrashCan,
  whiteboard: drawWhiteboard,
  filing_cabinet: drawFilingCabinet,
  small_painting: drawSmallPainting,
  side_table: drawSideTable,
  floor_plant: drawFloorPlant,
  stool: drawStool,
  mini_fridge: drawMiniFridge,
};

const CACHE = new Map<string, HTMLCanvasElement>();

export function getItemSprite(itemId: string): HTMLCanvasElement {
  const hit = CACHE.get(itemId);
  if (hit) return hit;
  const canvas = makeCanvas(NATIVE_TILE_W, NATIVE_ITEM_H);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const drawer = DRAWERS[itemId];
  if (drawer) {
    drawer(ctx, LAB_PAL);
  } else {
    // Fallback: question-mark cube
    isoBox(ctx, 32, BASE_Y, 12, 6, 16, '#222b44', '#0b0f1a', '#333b58', '#050607');
    ctx.fillStyle = '#ff5e9a';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('?', 32, 58);
  }
  CACHE.set(itemId, canvas);
  return canvas;
}

// --- Shop card preview canvas (centered, smaller).
export function getItemThumb(itemId: string): HTMLCanvasElement {
  return getItemSprite(itemId);
}
