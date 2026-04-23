// Isometric projection math. "Native" pixel values — the room view canvas is
// drawn at native and CSS-scaled up to fill the container for a crisp
// chunky-pixel look.

import { NATIVE_TILE_W, NATIVE_TILE_H } from './sprites';

export const GRID = 8;
export const TILE_W = NATIVE_TILE_W; // 64
export const TILE_H = NATIVE_TILE_H; // 32
export const WALL_H = 80;
export const MARGIN = 24;

// Canvas dimensions (native). Wide enough to fit the diamond + walls + margin.
export const CANVAS_W = (GRID * TILE_W) + MARGIN * 2;
export const CANVAS_H = (GRID * TILE_H) + WALL_H + MARGIN * 2 + 48; // +48 for sprite stacking above floor

// Origin: where tile (0,0)'s top corner sits on the canvas.
// Tile (0,0) has top corner at OFFSET_X, OFFSET_Y. With tile (x,y) the top
// corner is at (OFFSET_X + (x - y) * TILE_W/2, OFFSET_Y + (x + y) * TILE_H/2).
export const OFFSET_X = CANVAS_W / 2 - TILE_W / 2; // grid center aligned
export const OFFSET_Y = MARGIN + WALL_H; // below the back walls

export function tileToScreen(tx: number, ty: number): { x: number; y: number } {
  return {
    x: OFFSET_X + (tx - ty) * (TILE_W / 2),
    y: OFFSET_Y + (tx + ty) * (TILE_H / 2),
  };
}

// Given a native-space canvas point, return the tile it hovers over, or null.
export function screenToTile(px: number, py: number): { tx: number; ty: number } | null {
  const dx = px - OFFSET_X - TILE_W / 2; // relative to tile (0,0) center
  const dy = py - OFFSET_Y - TILE_H / 2;
  // Invert the 2:1 iso mapping. Solve:
  //   dx = (tx - ty) * (TILE_W / 2)
  //   dy = (tx + ty) * (TILE_H / 2)
  const a = dx / (TILE_W / 2);
  const b = dy / (TILE_H / 2);
  const tx = Math.floor((a + b) / 2 + 0.5);
  const ty = Math.floor((b - a) / 2 + 0.5);
  if (tx < 0 || ty < 0 || tx >= GRID || ty >= GRID) return null;
  return { tx, ty };
}
