/** Variants derived from a finished sprite: silhouette, tint, gold, and soft glows. */

function copyOf(src: HTMLCanvasElement, pad = 0): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = src.width + pad * 2;
  canvas.height = src.height + pad * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(src, pad, pad);
  return { canvas, ctx };
}

/** Lays a colour over the solid pixels, at the given strength (1 leaves only the silhouette). */
export function tintSprite(src: HTMLCanvasElement, color: string, strength: number): HTMLCanvasElement {
  const { canvas, ctx } = copyOf(src);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = strength;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Room left around a golden sprite for its bright rim, in sprite pixels. */
export const GOLDEN_PAD = 1;

const GOLD_RAMP: readonly { upTo: number; rgb: readonly [number, number, number] }[] = [
  { upTo: 42, rgb: [92, 46, 6] },
  { upTo: 80, rgb: [176, 98, 14] },
  { upTo: 120, rgb: [226, 146, 24] },
  { upTo: 160, rgb: [255, 194, 46] },
  { upTo: 205, rgb: [255, 226, 110] },
  { upTo: 256, rgb: [255, 250, 214] },
];

/** The same crop cast in gold: shades kept, colours replaced, with a bright rim around it. */
export function gildSprite(src: HTMLCanvasElement): HTMLCanvasElement {
  const { canvas, ctx } = copyOf(src, GOLDEN_PAD);
  const { width, height } = canvas;
  const img = ctx.getImageData(0, 0, width, height);
  const d = img.data;
  const solid = new Uint8Array(width * height);
  for (let i = 0; i < solid.length; i++) {
    const o = i * 4;
    if (d[o + 3] < 20) continue;
    solid[i] = 1;
    const luma = d[o] * 0.3 + d[o + 1] * 0.55 + d[o + 2] * 0.15;
    const { rgb } = GOLD_RAMP.find(({ upTo }) => luma < upTo) ?? GOLD_RAMP[GOLD_RAMP.length - 1];
    [d[o], d[o + 1], d[o + 2]] = rgb;
  }
  ctx.putImageData(img, 0, 0);
  ctx.fillStyle = '#fff0a0';
  const isSolid = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && solid[y * width + x] === 1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (isSolid(x, y)) continue;
      if (isSolid(x - 1, y) || isSolid(x + 1, y) || isSolid(x, y - 1) || isSolid(x, y + 1)) ctx.fillRect(x, y, 1, 1);
    }
  }
  return canvas;
}

const GLOW_SIZE = 64;
const glowCache = new Map<string, HTMLCanvasElement>();

/** Round halo fading outward, drawn once per colour: far cheaper than a gradient on each frame. */
export function drawGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rgb: string,
  alpha: number,
): void {
  if (alpha <= 0.01 || radius <= 0) return;
  let glow = glowCache.get(rgb);
  if (!glow) {
    glow = document.createElement('canvas');
    glow.width = GLOW_SIZE;
    glow.height = GLOW_SIZE;
    const g = glow.getContext('2d')!;
    const half = GLOW_SIZE / 2;
    const gradient = g.createRadialGradient(half, half, 1, half, half, half);
    gradient.addColorStop(0, `rgba(${rgb}, 1)`);
    gradient.addColorStop(0.45, `rgba(${rgb}, 0.42)`);
    gradient.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = gradient;
    g.fillRect(0, 0, GLOW_SIZE, GLOW_SIZE);
    glowCache.set(rgb, glow);
  }
  const previous = ctx.globalAlpha;
  ctx.globalAlpha = previous * Math.min(1, alpha);
  ctx.drawImage(glow, x - radius, y - radius, radius * 2, radius * 2);
  ctx.globalAlpha = previous;
}
