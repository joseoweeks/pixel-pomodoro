import { useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '@/game/store';
import type { PlacedItem } from '@/game/types';
import { getItemSprite, NATIVE_ITEM_H, NATIVE_TILE_W } from './sprites';
import {
  CANVAS_H,
  CANVAS_W,
  GRID,
  MARGIN,
  OFFSET_X,
  OFFSET_Y,
  TILE_H,
  TILE_W,
  WALL_H,
  screenToTile,
  tileToScreen,
} from './isoMath';

type Mode = 'view' | 'place' | 'remove';

type Props = {
  mode: Mode;
  pendingItemId: string | null;
  onPlace?: (tileX: number, tileY: number) => void;
  onRemove?: (placedId: string) => void;
};

const THEME_BG: Record<string, { floorA: string; floorB: string; wall: string; wallTrim: string; bg: string }> = {
  lab: {
    floorA: '#1a2440',
    floorB: '#15203a',
    wall: '#0f1830',
    wallTrim: '#1e2a44',
    bg: '#070a14',
  },
  cozy: { floorA: '#6b4225', floorB: '#4f2f18', wall: '#6a2e23', wallTrim: '#3a1a12', bg: '#1a0e08' },
  neon: { floorA: '#1b0d2e', floorB: '#100620', wall: '#2a0a3a', wallTrim: '#5a1a7a', bg: '#06010c' },
  mystic: { floorA: '#2a2a3e', floorB: '#1a1a2a', wall: '#2e2640', wallTrim: '#4a3a6a', bg: '#0a0812' },
  space: { floorA: '#202833', floorB: '#151b23', wall: '#0a0e16', wallTrim: '#2a3a58', bg: '#030509' },
};

export function RoomCanvas({ mode, pendingItemId, onPlace, onRemove }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{ tx: number; ty: number } | null>(null);
  const [cssScale, setCssScale] = useState(1);

  const currentRoom = useGame((s) => s.currentRoom);
  const placedByRoom = useGame((s) => s.placed[currentRoom]);

  const placed = useMemo(() => placedByRoom ?? [], [placedByRoom]);
  const theme = THEME_BG[currentRoom] ?? THEME_BG.lab;

  // Responsive CSS scaling: fit the native canvas into its container width.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onResize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight || w * (CANVAS_H / CANVAS_W);
      const scaleW = w / CANVAS_W;
      const scaleH = h / CANVAS_H;
      const s = Math.max(0.5, Math.min(scaleW, scaleH));
      setCssScale(s);
    };
    onResize();
    const ro = new ResizeObserver(onResize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Redraw whenever relevant inputs change.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    // Clear
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // --- Back walls (north: extends from tile column y=0; west: from tile row x=0)
    drawBackWalls(ctx, theme);

    // --- Floor tiles (checkered)
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        const { x: sx, y: sy } = tileToScreen(x, y);
        const dark = (x + y) % 2 === 0;
        const fill = dark ? theme.floorA : theme.floorB;
        drawDiamond(ctx, sx, sy, TILE_W, TILE_H, fill, '#000000', 0.25);
      }
    }

    // --- Hover/placement highlight
    if (mode !== 'view' && hover) {
      const { x: sx, y: sy } = tileToScreen(hover.tx, hover.ty);
      const occupied = placed.some((p) => p.tileX === hover.tx && p.tileY === hover.ty);
      const good = mode === 'place' ? !occupied : occupied;
      drawDiamond(
        ctx,
        sx,
        sy,
        TILE_W,
        TILE_H,
        good ? 'rgba(94, 242, 255, 0.35)' : 'rgba(226, 75, 75, 0.35)',
        good ? '#5ef2ff' : '#e24b4b',
        1,
      );
    }

    // --- Placed items (sorted back-to-front by tx+ty, break ties by ty)
    const sorted = [...placed].sort(
      (a, b) => a.tileX + a.tileY - (b.tileX + b.tileY) || a.tileY - b.tileY,
    );
    for (const item of sorted) {
      drawPlacedItem(ctx, item);
    }

    // --- Grid number hints when placing (small markers)
    if (mode === 'place') {
      ctx.fillStyle = 'rgba(94, 242, 255, 0.25)';
      for (let y = 0; y < GRID; y++) {
        for (let x = 0; x < GRID; x++) {
          const { x: sx, y: sy } = tileToScreen(x, y);
          ctx.fillRect(sx + TILE_W / 2 - 1, sy + TILE_H / 2 - 1, 2, 2);
        }
      }
    }
  }, [placed, hover, mode, theme]);

  // --- Pointer handlers (convert from CSS pixel → native pixel via cssScale)
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode === 'view') return;
    const rect = (e.target as HTMLCanvasElement).getBoundingClientRect();
    const xPx = (e.clientX - rect.left) / cssScale;
    const yPx = (e.clientY - rect.top) / cssScale;
    const tile = screenToTile(xPx, yPx);
    setHover(tile);
  };
  const onLeave = () => setHover(null);

  const onClick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = (e.target as HTMLCanvasElement).getBoundingClientRect();
    const xPx = (e.clientX - rect.left) / cssScale;
    const yPx = (e.clientY - rect.top) / cssScale;
    const tile = screenToTile(xPx, yPx);
    if (!tile) return;
    if (mode === 'place' && pendingItemId) {
      const occupied = placed.some((p) => p.tileX === tile.tx && p.tileY === tile.ty);
      if (!occupied) onPlace?.(tile.tx, tile.ty);
      return;
    }
    if (mode === 'remove') {
      // Pick topmost placed item at this tile.
      const hit = placed.find((p) => p.tileX === tile.tx && p.tileY === tile.ty);
      if (hit) onRemove?.(hit.id);
    }
  };

  return (
    <div
      ref={wrapRef}
      className="relative w-full aspect-[4/3] max-h-[70vh] pp-panel overflow-hidden"
      style={{ background: theme.bg }}
    >
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        onPointerDown={onClick}
        className="block absolute"
        style={{
          left: '50%',
          top: '50%',
          transform: `translate(-50%, -50%) scale(${cssScale})`,
          transformOrigin: 'center center',
          width: `${CANVAS_W}px`,
          height: `${CANVAS_H}px`,
          imageRendering: 'pixelated',
          cursor: mode === 'view' ? 'default' : 'crosshair',
        }}
      />
      {mode !== 'view' && (
        <div className="absolute top-2 left-2 right-2 flex items-center justify-between pointer-events-none text-xs">
          <span className="pp-chip bg-lab-panel/80 border border-lab-line">
            {mode === 'place' ? 'PLACEMENT MODE' : 'REMOVE MODE'}
          </span>
          {hover && (
            <span className="pp-chip bg-lab-panel/80 border border-lab-line text-lab-muted">
              tile {hover.tx},{hover.ty}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

// --- Helpers -----------------------------------------------------------------

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  strokeColor?: string,
  strokeAlpha = 1,
) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w, y + h / 2);
  ctx.lineTo(x + w / 2, y + h);
  ctx.lineTo(x, y + h / 2);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (strokeColor) {
    ctx.globalAlpha = strokeAlpha;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}

function drawBackWalls(
  ctx: CanvasRenderingContext2D,
  theme: { wall: string; wallTrim: string },
) {
  // North wall: sits behind the grid, projecting from the "back edge" of the floor
  // (the line from tile (0,0) top to tile (GRID-1, 0) top).
  // West wall: from tile (0,0) top to tile (0, GRID-1) top.
  // Both extend upward by WALL_H pixels on-screen.
  const topOrigin = tileToScreen(0, 0); // top corner of tile (0,0)

  // --- NORTH wall (right side going up-right from top-corner of (0,0) to top-corner of (GRID-1,0))
  const nEnd = tileToScreen(GRID, 0); // one tile past: gives far right top corner
  ctx.fillStyle = theme.wall;
  ctx.beginPath();
  ctx.moveTo(topOrigin.x + TILE_W / 2, topOrigin.y); // near top
  ctx.lineTo(nEnd.x + TILE_W / 2, nEnd.y); // far top (along top edges)
  ctx.lineTo(nEnd.x + TILE_W / 2, nEnd.y - WALL_H);
  ctx.lineTo(topOrigin.x + TILE_W / 2, topOrigin.y - WALL_H);
  ctx.closePath();
  ctx.fill();
  // Trim: top line + bottom base line
  ctx.strokeStyle = theme.wallTrim;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(topOrigin.x + TILE_W / 2, topOrigin.y - WALL_H);
  ctx.lineTo(nEnd.x + TILE_W / 2, nEnd.y - WALL_H);
  ctx.stroke();
  // Subtle grid on wall
  ctx.globalAlpha = 0.25;
  for (let i = 1; i < GRID; i++) {
    const seg = tileToScreen(i, 0);
    ctx.beginPath();
    ctx.moveTo(seg.x + TILE_W / 2, seg.y);
    ctx.lineTo(seg.x + TILE_W / 2, seg.y - WALL_H);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // --- WEST wall (from top-corner of (0,0) down-left to top-corner of (0, GRID))
  const wEnd = tileToScreen(0, GRID);
  ctx.fillStyle = shade(theme.wall, -0.15);
  ctx.beginPath();
  ctx.moveTo(topOrigin.x + TILE_W / 2, topOrigin.y);
  ctx.lineTo(wEnd.x + TILE_W / 2, wEnd.y);
  ctx.lineTo(wEnd.x + TILE_W / 2, wEnd.y - WALL_H);
  ctx.lineTo(topOrigin.x + TILE_W / 2, topOrigin.y - WALL_H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = theme.wallTrim;
  ctx.beginPath();
  ctx.moveTo(topOrigin.x + TILE_W / 2, topOrigin.y - WALL_H);
  ctx.lineTo(wEnd.x + TILE_W / 2, wEnd.y - WALL_H);
  ctx.stroke();
  ctx.globalAlpha = 0.25;
  for (let i = 1; i < GRID; i++) {
    const seg = tileToScreen(0, i);
    ctx.beginPath();
    ctx.moveTo(seg.x + TILE_W / 2, seg.y);
    ctx.lineTo(seg.x + TILE_W / 2, seg.y - WALL_H);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Corner seam (vertical line at the two-wall junction)
  ctx.strokeStyle = theme.wallTrim;
  ctx.beginPath();
  ctx.moveTo(topOrigin.x + TILE_W / 2, topOrigin.y);
  ctx.lineTo(topOrigin.x + TILE_W / 2, topOrigin.y - WALL_H);
  ctx.stroke();

  // Floor baseline shadow (soft) around the diamond perimeter to ground the room.
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#000000';
  const corners = [
    tileToScreen(0, 0),
    tileToScreen(GRID - 1, 0),
    tileToScreen(GRID - 1, GRID - 1),
    tileToScreen(0, GRID - 1),
  ];
  // We don't need extensive shadows; suppress.
  ctx.globalAlpha = 1;
  void corners;
  void OFFSET_X;
  void OFFSET_Y;
  void MARGIN;
}

function drawPlacedItem(ctx: CanvasRenderingContext2D, item: PlacedItem) {
  const sprite = getItemSprite(item.itemId);
  const { x, y } = tileToScreen(item.tileX, item.tileY);
  // Sprite's bottom-center sits at the tile's center.
  const dx = x + TILE_W / 2 - NATIVE_TILE_W / 2;
  const dy = y + TILE_H / 2 - (NATIVE_ITEM_H - 24); // 24 ≈ the footprint area inside the 96px sprite
  ctx.drawImage(sprite, dx, dy);
}

function shade(hex: string, pct: number): string {
  // Tiny HSL-agnostic tint/darken utility.
  const m = hex.replace('#', '');
  const r = parseInt(m.slice(0, 2), 16);
  const g = parseInt(m.slice(2, 4), 16);
  const b = parseInt(m.slice(4, 6), 16);
  const adj = (v: number) => {
    const t = pct < 0 ? 0 : 255;
    const p = Math.abs(pct);
    return Math.round((t - v) * p + v);
  };
  const hr = adj(r).toString(16).padStart(2, '0');
  const hg = adj(g).toString(16).padStart(2, '0');
  const hb = adj(b).toString(16).padStart(2, '0');
  return `#${hr}${hg}${hb}`;
}
