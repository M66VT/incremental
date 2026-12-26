// Reusable low-level canvas 2D drawing primitives shared across farm layers.

export function drawContactShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
): void {
  ctx.fillStyle = 'rgba(26, 17, 10, 0.26)';
  ctx.beginPath();
  ctx.ellipse(
    Math.floor(cx),
    Math.floor(cy),
    Math.max(3, rx),
    Math.max(2, ry),
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();
}

export interface TextPillOptions {
  x: number;
  y: number;
  text: string;
  font: string;
  textColor: string;
  bg: string;
  borderColor: string;
  borderWidth: number;
  padX: number;
  height: number;
}

export function drawTextPill(ctx: CanvasRenderingContext2D, opts: TextPillOptions): void {
  ctx.font = opts.font;
  const tw = ctx.measureText(opts.text).width + opts.padX;
  const left = Math.floor(opts.x - tw / 2);
  const top = Math.floor(opts.y - opts.height / 2);
  const w = Math.ceil(tw);
  ctx.fillStyle = opts.bg;
  ctx.fillRect(left, top, w, opts.height);
  ctx.strokeStyle = opts.borderColor;
  ctx.lineWidth = opts.borderWidth;
  ctx.strokeRect(left, top, w, opts.height);
  ctx.fillStyle = opts.textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(opts.text, opts.x, opts.y);
}

export interface ReadyBadgeOptions {
  x: number;
  y: number;
  width: number;
  height: number;
  outerColor: string;
  innerColor: string;
  textColor: string;
  font: string;
  label: string;
}

export function drawReadyBadge(ctx: CanvasRenderingContext2D, opts: ReadyBadgeOptions): void {
  const halfW = opts.width / 2;
  const top = opts.y - 10;
  ctx.fillStyle = opts.outerColor;
  ctx.fillRect(opts.x - halfW, top, opts.width, opts.height);
  ctx.fillStyle = opts.innerColor;
  ctx.fillRect(opts.x - halfW + 2, top + 2, opts.width - 4, opts.height - 4);
  ctx.fillStyle = opts.textColor;
  ctx.font = opts.font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(opts.label, opts.x, opts.y - 0.5);
}

export function drawTileProgressBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  ratio: number,
  fillColor: string,
  highlightColor: string,
  minFillWhenPositive = 0,
): void {
  ctx.fillStyle = '#2e1c10';
  ctx.fillRect(x, y, width, 5);
  const clamped = Math.max(0, Math.min(1, ratio));
  const rawFill = Math.floor((width - 2) * clamped);
  const fillW = clamped > 0 ? Math.max(minFillWhenPositive, rawFill) : 0;
  ctx.fillStyle = fillColor;
  ctx.fillRect(x + 1, y + 1, fillW, 3);
  if (fillW > 2) {
    ctx.fillStyle = highlightColor;
    ctx.fillRect(x + 1, y + 1, fillW, 1);
  }
}

export function drawHillLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  horizonH: number,
  bottomPad: number,
  step: number,
  color: string,
  heightAtX: (x: number) => number,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, horizonH);
  for (let x = 0; x <= width + step; x += step) {
    ctx.lineTo(x, Math.floor(heightAtX(x)));
  }
  ctx.lineTo(width, horizonH + bottomPad);
  ctx.lineTo(0, horizonH + bottomPad);
  ctx.closePath();
  ctx.fill();
}
