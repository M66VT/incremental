/** Four-pointed pixel star, for everything golden. */
export function drawSparkle(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, alpha: number): void {
  if (alpha <= 0.05) return;
  const s = Math.max(1, Math.round(size * alpha));
  const cx = Math.round(x);
  const cy = Math.round(y);
  const previous = ctx.globalAlpha;
  ctx.globalAlpha = previous * alpha;
  ctx.fillStyle = '#fff3ae';
  ctx.fillRect(cx - s, cy - 1, s * 2 + 2, 2);
  ctx.fillRect(cx, cy - s - 1, 2, s * 2 + 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 1, cy - 1, 3, 2);
  ctx.globalAlpha = previous;
}
