/** Draws a ripe crop being cut: the part above the blade leans over as its HP go down. */
import type { CropId } from '../../engine/types';

/** Height of the cut, as a share of the sprite from its top. */
export const CUT_LINE = 0.7;
const MAX_LEAN = 0.5;

export function getRipeSpriteSize(crop: CropId, giant: boolean, tileSize: number): number {
  return Math.floor(tileSize * 0.88 * (crop === 'wheat' ? 0.96 : 1.04) * (giant ? 1.34 : 1));
}

/** Draws the rows of a square sprite between two heights, given as shares from its top. */
export function drawSlice(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  left: number,
  top: number,
  size: number,
  from: number,
  to: number,
): void {
  const y0 = Math.round(sprite.height * from);
  const y1 = Math.round(sprite.height * to);
  const scale = size / sprite.height;
  ctx.drawImage(sprite, 0, y0, sprite.width, y1 - y0, left, top + y0 * scale, size, (y1 - y0) * scale);
}

/** `cut` goes from 0 (untouched) to 1 (about to fall). */
export function drawCutCrop(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  left: number,
  top: number,
  size: number,
  cut: number,
  side: number,
): void {
  drawSlice(ctx, sprite, left, top, size, CUT_LINE, 1);
  const cutY = top + size * CUT_LINE;
  ctx.save();
  // Hinged on the side it falls to
  const hinge = side * size * 0.12;
  ctx.translate(hinge, cutY);
  ctx.rotate(side * cut * MAX_LEAN);
  drawSlice(ctx, sprite, left - hinge, top - cutY, size, 0, CUT_LINE);
  ctx.restore();
}
