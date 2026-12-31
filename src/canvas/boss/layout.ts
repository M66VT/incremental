/** Place of the arena on screen. The fight engine counts in boss widths from its centre. */
import type { Point } from '../../engine/bossFight';

export interface ArenaLayout {
  cx: number;
  cy: number;
  unit: number; // Pixels per boss width
}

/** A little above the middle: the hand rests below the boss. `size`: how much bigger than the others this boss is. */
export function getArenaLayout(width: number, height: number, size = 1): ArenaLayout {
  const base = Math.max(124, Math.min(210, Math.min(width * 0.48, height * 0.34)));
  return { cx: width * 0.5, cy: Math.max(170, height * 0.47), unit: Math.floor(base * size) };
}

export function toArena(layout: ArenaLayout, at: Point): Point {
  return { x: (at.x - layout.cx) / layout.unit, y: (at.y - layout.cy) / layout.unit };
}

export function toScreen(layout: ArenaLayout, at: Point): Point {
  return { x: layout.cx + at.x * layout.unit, y: layout.cy + at.y * layout.unit };
}
