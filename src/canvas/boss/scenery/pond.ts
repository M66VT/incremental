/** Star pond: the sky and its reflection, lotuses, reeds and an islet for the boss. */
import type { BossId } from '../../../engine/types';
import {
  drawClearing,
  drawDisc,
  drawGlow,
  drawGround,
  drawHill,
  drawSky,
  getClearingRadius,
  getMoundY,
  scatter,
  type BossSceneryView,
  type SkyColors,
} from './shared';

interface PondMood {
  sky: SkyColors;
  water: SkyColors;
  glow: string;
  stars: string;
}

const STARLIGHT: PondMood = {
  sky: ['#0e0f33', '#2b2a6b', '#7a5fae'],
  water: ['#4b4690', '#2a2d6b', '#12143a'],
  glow: '170, 160, 255',
  stars: '235, 235, 255',
};

const MOODS: Partial<Record<BossId, PondMood>> = {
  frost_bear: {
    sky: ['#0d2140', '#2f6285', '#b4dde6'],
    water: ['#7fb9cc', '#40799a', '#1a3b5c'],
    glow: '190, 240, 255',
    stars: '240, 252, 255',
  },
  amber_dragon: {
    sky: ['#2a0d2e', '#8a2f36', '#ffb347'],
    water: ['#b5602f', '#6b2c3a', '#260f2b'],
    glow: '255, 180, 70',
    stars: '255, 226, 150',
  },
};

function drawLotus(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, glow: string): void {
  ctx.fillStyle = '#1f5a52';
  ctx.beginPath();
  ctx.ellipse(x, y + 4 * s, 21 * s, 7 * s, 0, 0.3, Math.PI * 2 - 0.1);
  ctx.fill();
  ctx.fillStyle = '#3a8a72';
  ctx.beginPath();
  ctx.ellipse(x - 2 * s, y + 3 * s, 16 * s, 4.6 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  drawGlow(ctx, x, y - 6 * s, 26 * s, glow, 0.45);
  const petals: readonly (readonly [number, number, string])[] = [
    [-9, 0.75, '#c86aa8'],
    [9, -0.75, '#c86aa8'],
    [-4.5, 0.35, '#ee9ccb'],
    [4.5, -0.35, '#ee9ccb'],
    [0, 0, '#ffd3ea'],
  ];
  for (const [dx, lean, color] of petals) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x + dx * s, y - 5 * s, 3.8 * s, 9 * s, -lean, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffe27a';
  ctx.fillRect(x - 2 * s, y - 5 * s, 4 * s, 4 * s);
}

function drawReeds(ctx: CanvasRenderingContext2D, x: number, y: number, side: -1 | 1, sway: number): void {
  for (let i = 0; i < 6; i++) {
    const h = 62 + scatter(i, 13) * 56;
    const fx = x + side * i * 8;
    const lean = side * 6 + sway * (h / 80);
    ctx.strokeStyle = i % 2 ? '#1c4a4c' : '#2f6b5f';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(fx, y + 6);
    ctx.quadraticCurveTo(fx, y - h * 0.6, fx + lean, y - h);
    ctx.stroke();
    if (i % 2 === 0) {
      ctx.fillStyle = '#6b3f2c';
      ctx.fillRect(fx + lean - 3, y - h - 2, 6, 18);
    }
  }
}

export function drawPondScenery(ctx: CanvasRenderingContext2D, view: BossSceneryView): void {
  const { width, height, elapsed, bossId, bossCx, reduced } = view;
  const mood = MOODS[bossId] ?? STARLIGHT;
  const horizonY = Math.floor(height * 0.36);
  const moundY = getMoundY(view);
  const clearRx = getClearingRadius(view);

  drawSky(ctx, width, horizonY, mood.sky);
  drawGlow(ctx, width / 2, horizonY, width * 0.5, mood.glow, 0.45);
  drawHill(ctx, width, horizonY, mood.sky[0], (x) => horizonY - 13 - Math.abs(Math.sin(x * 0.03 + 1)) * 15);
  drawGround(ctx, view, horizonY, mood.water);

  // Stars, and the same ones trembling in the water
  for (let i = 0; i < 38; i++) {
    const x = scatter(i, 14) * width;
    const up = scatter(i, 15) * (horizonY - 34);
    const size = i % 7 === 0 ? 3 : 2;
    const glint = reduced ? 0.75 : 0.55 + Math.sin(elapsed * 2 + i * 1.9) * 0.4;
    ctx.fillStyle = `rgba(${mood.stars}, ${glint})`;
    ctx.fillRect(Math.round(x), Math.round(up), size, size);
    if (size === 3) {
      ctx.fillRect(Math.round(x) - 3, Math.round(up) + 1, 9, 1);
      ctx.fillRect(Math.round(x) + 1, Math.round(up) - 3, 1, 9);
    }
    const depth = horizonY + 8 + (1 - up / horizonY) * (height - horizonY) * 0.95;
    const tremble = reduced ? 0 : Math.sin(elapsed * 1.6 + depth * 0.1) * 5;
    ctx.fillStyle = `rgba(${mood.stars}, ${glint * 0.4})`;
    ctx.fillRect(Math.round(x + tremble), Math.round(depth), size + 5, 2);
  }

  // Slow ripples around the islet
  for (let i = 0; i < 3; i++) {
    const t = reduced ? i / 3 : (elapsed * 0.18 + i / 3) % 1;
    ctx.strokeStyle = `rgba(${mood.stars}, ${0.22 * (1 - t)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(bossCx, moundY + 10, clearRx * (1 + t * 0.45), 32 + t * 26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawClearing(ctx, view, {
    shade: 'rgba(8, 8, 36, 0.5)',
    soil: ['#2b4a4a', '#3f6b5c', '#5d8f70'],
    stone: ['#4a4f86', '#a3a8e0'],
  });

  const sway = reduced ? 0 : Math.sin(elapsed * 1.2) * 4;
  drawReeds(ctx, -2, moundY - 6, 1, sway);
  drawReeds(ctx, width + 2, moundY + 4, -1, sway);
  const float = (i: number) => (reduced ? 0 : Math.sin(elapsed * 1.3 + i * 2) * 2);
  drawLotus(ctx, width * 0.17, moundY + 58 + float(0), 1.15, mood.glow);
  drawLotus(ctx, width * 0.83, moundY + 70 + float(1), 1.35, mood.glow);
  drawLotus(ctx, width * 0.2, horizonY + 32 + float(2), 0.65, mood.glow);
  drawLotus(ctx, width * 0.8, horizonY + 26 + float(3), 0.6, mood.glow);

  if (bossId !== 'amber_dragon' || reduced) return;
  // Embers rising around the last boss
  for (let i = 0; i < 16; i++) {
    const t = (scatter(i, 16) + elapsed * (0.09 + scatter(i, 17) * 0.08)) % 1;
    const x = scatter(i, 18) * width + Math.sin(elapsed + i) * 12;
    drawDisc(ctx, x, height * (1 - t), 2.2, `rgba(255, 200, 90, ${0.75 * (1 - t)})`);
  }
}
