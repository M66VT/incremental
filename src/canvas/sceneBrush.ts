/** Brushes of the menu scenes, always on whole pixels. */
type Ctx = CanvasRenderingContext2D;

export function rect(ctx: Ctx, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** Filled ellipse made of whole-pixel rows, to stay on the pixel grid. */
export function blob(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, color: string): void {
  ctx.fillStyle = color;
  for (let y = -ry; y <= ry; y++) {
    const half = Math.round(rx * Math.sqrt(1 - (y * y) / (ry * ry + 0.01)));
    if (half > 0) ctx.fillRect(Math.round(cx) - half, Math.round(cy) + y, half * 2, 1);
  }
}

/** Soft light made of stacked translucent blobs. */
export function glow(ctx: Ctx, cx: number, cy: number, r: number, rgb: string, strength: number): void {
  for (let i = 3; i >= 1; i--) {
    blob(ctx, cx, cy, Math.round((r * i) / 3), Math.round((r * i) / 3), `rgba(${rgb}, ${strength})`);
  }
}
