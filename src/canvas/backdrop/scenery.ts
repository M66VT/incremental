/** Static props planted around the courtyard, one kind of countryside per crop. */
import type { CropId } from '../../engine/types';
import { getBrookY, type FieldLayout } from '../field/layout';
import { getSprite } from '../sprites';
import { drawGlow, tintSprite } from '../sprites/recolor';
import { mixHex, toRgb, type ZoneTheme } from './themes';

type Ctx = CanvasRenderingContext2D;
type PropPainter = (ctx: Ctx, x: number, y: number, size: number, theme: ZoneTheme, seed: number) => void;

function shadow(ctx: Ctx, x: number, y: number, rx: number): void {
  ctx.fillStyle = 'rgba(16, 10, 20, 0.24)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, rx * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
}

const wheatRows: PropPainter = (ctx, x, y, size) => {
  const w = Math.round(size * 1.3);
  const rows = size > 36 ? 4 : 3;
  for (let row = 0; row < rows; row++) {
    const ry = Math.round(y + (row - rows) * 5 + 5);
    ctx.fillStyle = '#b8892e';
    ctx.fillRect(x - w / 2 + row * 2, ry, w, 5);
    for (let i = 0; i < w; i += 4) {
      ctx.fillStyle = i % 8 === 0 ? '#f0c75a' : '#dca93c';
      ctx.fillRect(x - w / 2 + row * 2 + i, ry - 4, 2, 7);
    }
  }
};

const orchardTree: PropPainter = (ctx, x, y, size, theme) => {
  shadow(ctx, x, y, size * 0.36);
  const tree = tintSprite(getSprite('apple'), theme.colors.meadow, 0.24);
  ctx.drawImage(tree, x - size / 2, y - size + 3, size, size);
};

const bramble: PropPainter = (ctx, x, y, size, { colors }, seed) => {
  const r = size * 0.42;
  shadow(ctx, x, y, r * 1.2);
  // Arched thorny canes
  ctx.strokeStyle = mixHex(colors.ridgeDark, '#4c2458', 0.45);
  ctx.lineWidth = 3;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x - side * 3, y);
    ctx.quadraticCurveTo(x + side * r * 0.5, y - r * 1.9, x + side * r * 1.25, y - 3);
    ctx.stroke();
  }
  ctx.fillStyle = colors.ridgeDark;
  ctx.fillRect(x - r, y - r * 0.8, r * 2, r * 0.8);
  ctx.fillStyle = colors.ridgeLight;
  ctx.fillRect(x - r * 0.8, y - r * 1.05, r * 1.3, r * 0.7);
  for (let i = 0; i < 5; i++) {
    const bx = Math.round(x - r + ((i * 37 + seed * 13) % Math.max(1, Math.floor(r * 2))));
    const by = Math.round(y - 4 - ((i * 23 + seed * 7) % Math.max(1, Math.floor(r))));
    ctx.fillStyle = '#7a48b8';
    ctx.fillRect(bx, by, 4, 4);
    ctx.fillStyle = '#d9f6ff';
    ctx.fillRect(bx, by, 1, 1);
  }
};

/** Lantern on a crooked pole, or a carved pumpkin at its foot. */
const lanternPost: PropPainter = (ctx, x, y, size, _theme, seed) => {
  if (seed % 2 === 1) {
    shadow(ctx, x, y, size * 0.36);
    drawGlow(ctx, x, y - size * 0.3, size * 0.7, '255, 160, 60', 0.5);
    ctx.drawImage(getSprite('pumpkin'), x - size * 0.36, y - size * 0.7, size * 0.76, size * 0.76);
    return;
  }
  const h = Math.round(size * 1.1);
  shadow(ctx, x, y, 7);
  ctx.fillStyle = '#241722';
  ctx.fillRect(x - 1, y - h, 3, h);
  ctx.fillRect(x - 1, y - h, 11, 2);
  drawGlow(ctx, x + 9, y - h + 9, 22, '255, 170, 70', 0.7);
  ctx.fillRect(x + 6, y - h + 3, 7, 10);
  ctx.fillStyle = '#ffb74a';
  ctx.fillRect(x + 7, y - h + 5, 5, 6);
  ctx.fillStyle = '#fff2b8';
  ctx.fillRect(x + 8, y - h + 6, 2, 3);
};

const vineRow: PropPainter = (ctx, x, y, size, { colors }) => {
  const w = Math.round(size * 1.4);
  const left = Math.round(x - w / 2);
  ctx.fillStyle = colors.fence;
  for (let px = 0; px <= w; px += Math.floor(w / 3)) ctx.fillRect(left + px, y - 18, 2, 19);
  ctx.fillStyle = colors.ridgeDark;
  ctx.fillRect(left - 2, y - 18, w + 6, 10);
  for (let i = 0; i < w; i += 5) {
    ctx.fillStyle = i % 10 === 0 ? '#3f7a62' : colors.ridgeLight;
    ctx.fillRect(left + i, y - 20 + (i % 3), 5, 5);
    if (i % 15 === 5) {
      ctx.fillStyle = '#5d7eec';
      ctx.fillRect(left + i, y - 11, 4, 5);
      ctx.fillStyle = '#c4d4ff';
      ctx.fillRect(left + i, y - 11, 1, 1);
    }
  }
};

const giantMushroom: PropPainter = (ctx, x, y, size, { colors }, seed) => {
  const cap = Math.round(size * (seed % 2 === 0 ? 0.92 : 0.66));
  const h = Math.round(size * (seed % 2 === 0 ? 1.1 : 0.7));
  shadow(ctx, x, y, cap * 0.4);
  drawGlow(ctx, x, y - h + cap * 0.3, cap * 0.9, '80, 230, 205', 0.35);
  ctx.fillStyle = mixHex('#cdbf9c', colors.shade, 0.45);
  ctx.fillRect(x - 3, y - h + 4, 6, h - 3);
  for (let i = 0; i < 5; i++) {
    const w = Math.round(cap * [0.42, 0.7, 0.88, 1, 1][i]);
    ctx.fillStyle = i < 2 ? '#2f9c90' : '#1c6f68';
    ctx.fillRect(Math.round(x - w / 2), y - h + i * 3 - 6, w, 3);
  }
  ctx.fillStyle = '#9ff5e2';
  ctx.fillRect(Math.round(x - cap / 2) + 2, y - h + 9, cap - 4, 1);
  ctx.fillRect(Math.round(x - cap * 0.2), y - h - 2, 3, 2);
  ctx.fillRect(Math.round(x + cap * 0.16), y - h + 3, 3, 2);
};

const lilyPond: PropPainter = (ctx, x, y, size, { colors }, seed) => {
  const rx = size * 0.95;
  ctx.fillStyle = colors.bank;
  ctx.beginPath();
  ctx.ellipse(x, y - 5, rx + 3, rx * 0.4 + 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.waterDark;
  ctx.beginPath();
  ctx.ellipse(x, y - 5, rx, rx * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.water;
  ctx.fillRect(x - rx * 0.6, y - 9, rx * 0.8, 1);
  ctx.fillRect(x - rx * 0.1, y - 1, rx * 0.7, 1);
  // Stars mirrored in the water, a pad and sometimes a flower
  ctx.fillStyle = '#fff6d8';
  ctx.fillRect(x - rx * 0.5, y - 5, 2, 2);
  ctx.fillRect(x + rx * 0.62, y - 7, 1, 1);
  ctx.fillStyle = '#3a8a6c';
  ctx.fillRect(x + rx * 0.05, y - 7, 11, 4);
  ctx.fillRect(x + rx * 0.05 + 2, y - 8, 7, 6);
  if (seed % 2 === 0) {
    const s = Math.round(size * 0.5);
    ctx.drawImage(getSprite('lotus'), x + rx * 0.05 + 5 - s / 2, y - 3 - s, s, s);
  }
};

const PROPS: Record<CropId, PropPainter> = {
  wheat: wheatRows,
  apple: orchardTree,
  berry: bramble,
  pumpkin: lanternPost,
  grape: vineRow,
  mushroom: giantMushroom,
  lotus: lilyPond,
};

/** Spots on the slope behind the courtyard: share of the width, share of the slope, size. */
const SLOPE_SPOTS: readonly [number, number, number][] = [
  [0.09, 0.2, 30],
  [0.3, 0.16, 28],
  [0.71, 0.16, 28],
  [0.92, 0.26, 30],
  [0.35, 0.58, 42],
  [0.67, 0.52, 40],
];
/** Spots on the near bank of the brook, same reading. */
const BANK_SPOTS: readonly [number, number, number][] = [
  [0.14, 0.5, 44],
  [0.86, 0.42, 42],
  [0.6, 0.82, 46],
];
const MIN_SLOPE = 60;
const MIN_BANK = 90;

/** Short screens leave no room around the courtyard: they go without these props. */
export function drawZoneProps(ctx: Ctx, layout: FieldLayout, theme: ZoneTheme): void {
  const { width, height, horizonH, fenceY, fenceH } = layout;
  const paint = PROPS[theme.crop];
  const slope = fenceY - horizonH;
  if (slope >= MIN_SLOPE) {
    SLOPE_SPOTS.forEach(([fx, fy, size], i) => {
      paint(ctx, Math.round(width * fx), Math.round(horizonH + 14 + slope * fy), size, theme, i);
    });
  }
  const bankTop = (getBrookY(layout) ?? fenceY + fenceH) + 40;
  const bank = height - bankTop;
  if (bank >= MIN_BANK) {
    BANK_SPOTS.forEach(([fx, fy, size], i) => {
      paint(ctx, Math.round(width * fx), Math.round(bankTop + bank * fy), size, theme, i);
    });
  }
}

/** Silhouettes along the ridge. */
export function drawRidge(ctx: Ctx, layout: FieldLayout, { colors, crop }: ZoneTheme): void {
  const { width, horizonH } = layout;
  [0.08, 0.16, 0.3, 0.64, 0.83, 0.91].forEach((fx, i) => {
    const x = Math.floor(width * fx);
    const y = horizonH - 12 - (i % 2) * 3;
    ctx.fillStyle = colors.fence;
    ctx.fillRect(x + 2, y + 8, 2, 5);
    ctx.fillStyle = colors.ridgeDark;
    if (crop === 'mushroom') {
      ctx.fillRect(x - 2, y + 3, 10, 3);
      ctx.fillRect(x, y, 6, 4);
      ctx.fillStyle = colors.ridgeLight;
      ctx.fillRect(x, y + 1, 4, 2);
      return;
    }
    if (crop === 'pumpkin') {
      // Bare branches
      ctx.fillRect(x + 2, y - 2, 2, 12);
      ctx.fillRect(x - 1, y + 1, 4, 2);
      ctx.fillRect(x - 2, y - 2, 2, 4);
      ctx.fillRect(x + 4, y + 3, 4, 2);
      ctx.fillRect(x + 7, y - 1, 2, 5);
      return;
    }
    ctx.fillRect(x, y + 4, 6, 5);
    ctx.fillRect(x + 1, y + 1, 4, 4);
    ctx.fillStyle = colors.ridgeLight;
    ctx.fillRect(x + 1, y + 2, 2, 6);
  });
}

/** Sky with its sun or moon, and stars at night. */
export function drawSky(ctx: Ctx, layout: FieldLayout, { colors, sky }: ZoneTheme): void {
  const { width, horizonH } = layout;
  const gradient = ctx.createLinearGradient(0, 0, 0, horizonH + 10);
  gradient.addColorStop(0, colors.skyTop);
  gradient.addColorStop(0.68, colors.skyMid);
  gradient.addColorStop(1, colors.skyLow);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, horizonH + 10);

  if (sky === 'night' || sky === 'dusk') {
    const count = sky === 'night' ? 46 : 14;
    for (let i = 0; i < count; i++) {
      const x = (i * 97 + 31) % width;
      const y = (i * i * 13 + i * 29) % Math.max(1, Math.floor(horizonH * 0.62));
      ctx.fillStyle = i % 5 === 0 ? 'rgba(255, 246, 214, 0.95)' : 'rgba(214, 224, 255, 0.55)';
      ctx.fillRect(x, y, i % 9 === 0 ? 2 : 1, i % 9 === 0 ? 2 : 1);
    }
  }

  const x = Math.floor(width * 0.54);
  const y = Math.max(18, Math.floor(horizonH * (sky === 'dusk' ? 0.52 : 0.4)));
  drawGlow(ctx, x, y, 44, toRgb(colors.halo), sky === 'storm' ? 0.4 : 0.75);
  if (sky === 'storm') return;
  ctx.fillStyle = colors.orb;
  ctx.beginPath();
  ctx.arc(x, y, sky === 'night' ? 11 : 9, 0, Math.PI * 2);
  ctx.fill();
  if (sky === 'night') {
    ctx.fillStyle = mixHex(colors.orb, colors.halo, 0.35);
    ctx.fillRect(x - 5, y - 3, 4, 3);
    ctx.fillRect(x + 2, y + 2, 5, 3);
    ctx.fillRect(x + 1, y - 7, 3, 2);
  }
}
