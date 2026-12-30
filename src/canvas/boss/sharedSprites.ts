/** Shapes and face parts shared by the large boss sprites. */
import type { PixelPainter } from '../pixelPainter';

export type BossPose = 'normal' | 'nibble' | 'panic';
export type Point = readonly [number, number];

/** Filled polygon, edges included. */
export function poly(p: PixelPainter, points: readonly Point[], color: string): void {
  const ys = points.map(([, y]) => y);
  const edges = points.map((from, i) => [from, points[(i + 1) % points.length]] as const);
  for (let y = Math.ceil(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const crossings: number[] = [];
    for (const [[x0, y0], [x1, y1]] of edges) {
      if (y0 <= y !== y1 <= y) crossings.push(x0 + ((y - y0) / (y1 - y0)) * (x1 - x0));
    }
    crossings.sort((a, b) => a - b);
    for (let i = 0; i + 1 < crossings.length; i += 2) {
      for (let x = Math.round(crossings[i]); x <= Math.round(crossings[i + 1]); x++) p.px(x, y, color);
    }
  }
  for (const [[x0, y0], [x1, y1]] of edges) p.line(x0, y0, x1, y1, color);
}

/** Thick stroke along a path whose radius goes from `r0` to `r1`: necks, tails, limbs. */
export function limb(p: PixelPainter, path: readonly Point[], r0: number, r1: number, color: string): void {
  const lengths = path.slice(1).map(([x, y], i) => Math.hypot(x - path[i][0], y - path[i][1]));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  let done = 0;
  lengths.forEach((length, i) => {
    const [x0, y0] = path[i];
    const [x1, y1] = path[i + 1];
    const steps = Math.max(1, Math.ceil(length * 2));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const r = r0 + ((r1 - r0) * (done + length * t)) / total;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      if (r < 0.8) p.px(x, y, color);
      else p.ellipse(x, y, r, r, color);
    }
    done += length;
  });
}

/** Draws the same thing on both sides of a vertical axis. */
export function bothSides(axis: number, draw: (x: (offset: number) => number, side: -1 | 1) => void): void {
  draw((offset) => axis - offset, -1);
  draw((offset) => axis + offset, 1);
}

interface EyeLook {
  iris: string;
  glint: string;
  lid: string;
  size: 2 | 3;
  /** Which way the brow slopes down, towards the nose. */
  inward: -1 | 1;
}

/** One eye, from its top left pixel: fierce, shut while eating, or wide with fear. */
export function bossEye(p: PixelPainter, x: number, y: number, pose: BossPose, look: EyeLook): void {
  const { iris, glint, lid, size, inward } = look;
  if (pose === 'panic') {
    p.rect(x - 1, y - 1, size + 2, size + 2, '#ffffff');
    p.rect(inward > 0 ? x + 1 : x, y + 1, size - 1, size - 1, '#1a0d12');
    return;
  }
  if (pose === 'nibble') {
    p.rect(x - 1, y + size - 1, size + 2, 1, lid);
    p.px(x - 1, y + size - 2, lid);
    p.px(x + size, y + size - 2, lid);
    return;
  }
  p.rect(x, y, size, size, iris);
  p.px(x, y, glint);
  if (size === 3) p.rect(x + 1, y + 1, 1, 2, '#1a0d12');
  // Brow, lower on the side of the nose
  const outer = inward > 0 ? x - 1 : x + size;
  const inner = inward > 0 ? x + size : x - 1;
  p.line(outer, y - 2, inner, y - 0.6, lid);
  p.line(outer, y - 3, inner, y - 1.6, lid);
}

/** Drop of sweat on the temple. */
export function sweatDrop(p: PixelPainter, x: number, y: number): void {
  p.rect(x, y, 2, 3, '#63dcff');
  p.px(x, y - 1, '#63dcff');
  p.px(x, y, '#e3fbff');
}

/** Flame standing on (x, y), `h` pixels high. */
export function flame(p: PixelPainter, x: number, y: number, h: number, colors: readonly [string, string, string]): void {
  const w = h * 0.34;
  colors.forEach((color, i) => {
    const k = 1 - i * 0.3;
    p.ellipse(x, y - w * k, w * k, w * k, color);
    poly(p, [[x - w * k, y - w * k], [x + w * 0.35 * k, y - h * k], [x + w * k, y - w * k]], color);
  });
}
