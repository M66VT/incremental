/** Pieces shared by the boss clearings. */
import type { BossId } from '../../../engine/types';

export interface BossSceneryView {
  width: number;
  height: number;
  elapsed: number;
  bossCx: number;
  bossCy: number;
  bossSize: number;
  bossId: BossId;
  reduced: boolean;
}

export type SkyColors = readonly [top: string, middle: string, bottom: string];

export function drawSky(ctx: CanvasRenderingContext2D, width: number, horizonY: number, colors: SkyColors): void {
  const gradient = ctx.createLinearGradient(0, 0, 0, horizonY + 12);
  gradient.addColorStop(0, colors[0]);
  gradient.addColorStop(0.56, colors[1]);
  gradient.addColorStop(1, colors[2]);
  ctx.fillStyle = gradient;
  ctx.fillRect(-12, -12, width + 24, horizonY + 24);
}

export function drawGround(
  ctx: CanvasRenderingContext2D,
  { width, height }: BossSceneryView,
  horizonY: number,
  colors: SkyColors,
): void {
  const gradient = ctx.createLinearGradient(0, horizonY, 0, height);
  gradient.addColorStop(0, colors[0]);
  gradient.addColorStop(0.45, colors[1]);
  gradient.addColorStop(1, colors[2]);
  ctx.fillStyle = gradient;
  ctx.fillRect(-12, horizonY, width + 24, height - horizonY + 24);
}

/** Sun, moon or lamp: a disc with its halo. `rgb` is the colour of the halo. */
export function drawGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rgb: string,
  strength: number,
): void {
  const halo = ctx.createRadialGradient(x, y, 1, x, y, radius);
  halo.addColorStop(0, `rgba(${rgb}, ${strength})`);
  halo.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

export function drawDisc(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

/** Same scattered places on every frame, without storing them. */
export function scatter(i: number, seed: number): number {
  const v = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

export function drawHill(
  ctx: CanvasRenderingContext2D,
  width: number,
  baseY: number,
  color: string,
  fn: (x: number) => number,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-12, baseY + 40);
  for (let x = -12; x <= width + 18; x += 12) {
    ctx.lineTo(x, fn(x));
  }
  ctx.lineTo(width + 18, baseY + 40);
  ctx.closePath();
  ctx.fill();
}

export interface ClearingColors {
  shade: string;
  soil: readonly [outer: string, middle: string, inner: string];
  stone: readonly [dark: string, light: string];
}

export function getMoundY({ bossCy, bossSize }: BossSceneryView): number {
  return bossCy + bossSize * 0.34;
}

export function getClearingRadius({ width, bossSize }: BossSceneryView): number {
  return Math.min(width * 0.44, bossSize * 0.94);
}

/** Beaten earth under the boss, with its ring of pebbles. */
export function drawClearing(
  ctx: CanvasRenderingContext2D,
  view: BossSceneryView,
  { shade, soil, stone }: ClearingColors,
): void {
  const { bossCx } = view;
  const moundY = getMoundY(view);
  const clearRx = getClearingRadius(view);
  // Soft dappled shade under clearing
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.ellipse(bossCx, moundY + 14, clearRx + 8, 30, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rich layered earth clearing
  ctx.fillStyle = soil[0];
  ctx.beginPath();
  ctx.ellipse(bossCx, moundY + 8, clearRx, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = soil[1];
  ctx.beginPath();
  ctx.ellipse(bossCx, moundY + 4, clearRx * 0.86, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = soil[2];
  ctx.beginPath();
  ctx.ellipse(bossCx, moundY + 1, clearRx * 0.62, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pixel stepping pebbles around the burrow ring
  const stones: Array<[number, number, number, number]> = [
    [-clearRx * 0.72, 10, 10, 5],
    [-clearRx * 0.42, 20, 8, 4],
    [clearRx * 0.68, 12, 11, 5],
    [clearRx * 0.38, 22, 9, 4],
    [-clearRx * 0.85, -4, 7, 4],
  ];
  for (const [ox, oy, sw, sh] of stones) {
    ctx.fillStyle = stone[0];
    ctx.fillRect(Math.round(bossCx + ox), Math.round(moundY + oy), sw, sh);
    ctx.fillStyle = stone[1];
    ctx.fillRect(Math.round(bossCx + ox + 1), Math.round(moundY + oy), sw - 2, Math.max(2, sh - 2));
  }
}
