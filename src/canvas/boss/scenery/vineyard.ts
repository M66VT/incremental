/** Moonlit vineyard: a huge moon, terraces of vines and trellises heavy with grapes. */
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
} from './shared';

function drawGrapes(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  const rows = [3, 3, 2, 1];
  rows.forEach((count, row) => {
    for (let i = 0; i < count; i++) {
      const gx = x + (i - (count - 1) / 2) * 4.4 * s;
      const gy = y + row * 4 * s;
      drawDisc(ctx, gx, gy, 2.7 * s, '#5a2f8c');
      ctx.fillStyle = '#b58af0';
      ctx.fillRect(gx - 1.2 * s, gy - 1.4 * s, 1.4 * s, 1.4 * s);
    }
  });
}

/** Post and wires, with leaves swaying a little and hanging grapes. */
function drawTrellis(ctx: CanvasRenderingContext2D, x: number, y: number, side: -1 | 1, sway: number): void {
  ctx.fillStyle = '#2a1c33';
  ctx.fillRect(x - 4, y - 96, 8, 104);
  ctx.fillStyle = '#4b3654';
  ctx.fillRect(x - 3, y - 95, 3, 102);
  ctx.fillStyle = '#2a1c33';
  for (const wire of [88, 60]) ctx.fillRect(side > 0 ? x - 60 : x, y - wire, 60, 3);
  for (let i = 0; i < 9; i++) {
    const lx = x - side * (2 + (i % 5) * 12) + sway;
    const ly = y - (i < 5 ? 90 : 62) + scatter(i, 5) * 8;
    drawDisc(ctx, lx, ly, 9, '#1f4a4a');
    drawDisc(ctx, lx - 2, ly - 3, 6.5, '#33706a');
    ctx.fillStyle = '#74b8a0';
    ctx.fillRect(lx - 5, ly - 7, 5, 2);
  }
  drawGrapes(ctx, x - side * 16 + sway, y - 78, 1.1);
  drawGrapes(ctx, x - side * 38 + sway, y - 52, 1);
}

export function drawVineyardScenery(ctx: CanvasRenderingContext2D, view: BossSceneryView): void {
  const { width, height, elapsed, bossCx, reduced } = view;
  const horizonY = Math.floor(height * 0.36);
  const moundY = getMoundY(view);
  const clearRx = getClearingRadius(view);

  drawSky(ctx, width, horizonY, ['#111a42', '#2c3f7d', '#8f8fc9']);
  for (let i = 0; i < 26; i++) {
    const glint = reduced ? 0.7 : 0.5 + Math.sin(elapsed * 1.8 + i * 2.3) * 0.35;
    ctx.fillStyle = `rgba(230, 238, 255, ${glint})`;
    ctx.fillRect(Math.round(scatter(i, 3) * width), Math.round(scatter(i, 4) * horizonY * 0.8), 2, 2);
  }
  const moonX = width * 0.5;
  const moonY = horizonY * 0.62;
  drawGlow(ctx, moonX, moonY, 130, '205, 215, 255', 0.6);
  drawDisc(ctx, moonX, moonY, 46, '#eef0ff');
  drawDisc(ctx, moonX - 14, moonY - 12, 9, '#d3d8f5');
  drawDisc(ctx, moonX + 16, moonY + 6, 7, '#d3d8f5');
  drawDisc(ctx, moonX - 5, moonY + 20, 5, '#d3d8f5');

  // Terraces with their rows of vines
  const ridges = [
    { color: '#2f3c70', row: '#24305c', base: 30, wave: 15, freq: 0.013 },
    { color: '#26305a', row: '#1b2446', base: 10, wave: 9, freq: 0.021 },
  ];
  ridges.forEach(({ color, row, base, wave, freq }, i) => {
    const ridge = (x: number) => horizonY - base - Math.sin(x * freq + i * 2) * wave;
    drawHill(ctx, width, horizonY, color, ridge);
    ctx.fillStyle = row;
    for (let x = 4; x < width; x += 13) ctx.fillRect(x, ridge(x) + 3, 7, 5);
    for (let x = 10; x < width; x += 13) ctx.fillRect(x, ridge(x) + 13, 7, 5);
  });
  drawGround(ctx, view, horizonY, ['#3b5a63', '#2b4450', '#182834']);
  ctx.fillStyle = 'rgba(190, 205, 255, 0.05)';
  for (let y = horizonY + 8; y < height; y += 24) ctx.fillRect(0, y, width, 9);

  const sway = reduced ? 0 : Math.sin(elapsed * 1.4) * 1.6;
  drawTrellis(ctx, 14, moundY - 40, -1, sway);
  drawTrellis(ctx, width - 14, moundY - 34, 1, -sway);

  drawClearing(ctx, view, {
    shade: 'rgba(8, 14, 34, 0.45)',
    soil: ['#3a3650', '#554d6c', '#746a8c'],
    stone: ['#4a5278', '#8d98c8'],
  });

  // Barrel and basket left by the pickers
  const bx = Math.round(bossCx - clearRx * 0.86);
  ctx.fillStyle = '#2f1d25';
  ctx.fillRect(bx - 14, moundY - 20, 28, 30);
  ctx.fillStyle = '#6d4438';
  ctx.fillRect(bx - 12, moundY - 18, 24, 26);
  ctx.fillStyle = '#9fa8d8';
  ctx.fillRect(bx - 14, moundY - 12, 28, 3);
  ctx.fillRect(bx - 14, moundY + 1, 28, 3);
  drawGrapes(ctx, bossCx + clearRx * 0.86, moundY - 6, 1.7);

  // Silver mist
  for (let i = 0; i < 5; i++) {
    const drift = reduced ? 0 : Math.sin(elapsed * 0.3 + i * 1.3) * 40;
    ctx.fillStyle = 'rgba(200, 212, 255, 0.08)';
    ctx.beginPath();
    ctx.ellipse(width * (0.1 + i * 0.22) + drift, moundY + 34 + (i % 3) * 30, 100, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
