/** Haunted kitchen garden: dusk, bare trees, iron fence and glowing pumpkins. */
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

function drawBareTree(ctx: CanvasRenderingContext2D, x: number, y: number, side: -1 | 1, sway: number): void {
  ctx.strokeStyle = '#1f1226';
  ctx.lineCap = 'square';
  const branch = (width: number, points: readonly (readonly [number, number])[]) => {
    ctx.lineWidth = width;
    ctx.beginPath();
    points.forEach(([px, py], i) => {
      const bend = (-py / 130) * sway;
      if (i === 0) ctx.moveTo(x + px * side + bend, y + py);
      else ctx.lineTo(x + px * side + bend, y + py);
    });
    ctx.stroke();
  };
  branch(13, [[0, 4], [4, -34], [0, -68]]);
  branch(7, [[2, -52], [26, -84], [30, -112]]);
  branch(6, [[0, -64], [-14, -96], [-8, -126]]);
  branch(4, [[22, -80], [46, -92], [56, -110]]);
  branch(3, [[-12, -92], [-30, -104]]);
  branch(3, [[29, -102], [18, -122]]);
}

function drawPumpkin(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, glow: number): void {
  drawGlow(ctx, x, y - size * 0.2, size * 1.9, '255, 150, 50', 0.4 * glow);
  ctx.fillStyle = '#8a3a14';
  ctx.beginPath();
  ctx.ellipse(x, y, size, size * 0.76, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9671f';
  ctx.beginPath();
  ctx.ellipse(x - size * 0.42, y - 1, size * 0.42, size * 0.64, 0, 0, Math.PI * 2);
  ctx.ellipse(x + size * 0.42, y - 1, size * 0.42, size * 0.64, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f08a34';
  ctx.beginPath();
  ctx.ellipse(x, y - 1, size * 0.4, size * 0.68, 0, 0, Math.PI * 2);
  ctx.fill();
  const u = size / 8;
  ctx.fillStyle = '#ffe487';
  ctx.fillRect(x - 4 * u, y - 3 * u, 2.4 * u, 2.4 * u);
  ctx.fillRect(x + 1.6 * u, y - 3 * u, 2.4 * u, 2.4 * u);
  ctx.fillRect(x - 4 * u, y + 1.4 * u, 8 * u, 1.8 * u);
  ctx.fillStyle = '#4c6b2c';
  ctx.fillRect(x - 1.2 * u, y - 8.2 * u, 2.6 * u, 3 * u);
}

export function drawGardenScenery(ctx: CanvasRenderingContext2D, view: BossSceneryView): void {
  const { width, height, elapsed, bossCx, reduced } = view;
  const horizonY = Math.floor(height * 0.36);
  const moundY = getMoundY(view);
  const clearRx = getClearingRadius(view);

  drawSky(ctx, width, horizonY, ['#2b1a45', '#7a3a63', '#f0935a']);
  drawGlow(ctx, width * 0.28, horizonY * 0.62, 92, '255, 190, 120', 0.55);
  drawDisc(ctx, width * 0.28, horizonY * 0.62, 27, '#ffd9a0');
  drawDisc(ctx, width * 0.28 - 8, horizonY * 0.62 - 6, 5, '#f2bd82');
  drawDisc(ctx, width * 0.28 + 9, horizonY * 0.62 + 7, 4, '#f2bd82');

  drawHill(ctx, width, horizonY, '#4a2a55', (x) => horizonY - 26 - Math.sin(x * 0.02 + 2) * 14);
  drawHill(ctx, width, horizonY, '#33203f', (x) => horizonY - 9 - Math.cos(x * 0.026) * 8);
  drawGround(ctx, view, horizonY, ['#54513a', '#3c3f2d', '#23261f']);

  // Furrows of the kitchen garden
  ctx.fillStyle = 'rgba(24, 14, 22, 0.24)';
  for (let y = horizonY + 14, gap = 12; y < height; y += gap, gap *= 1.16) {
    ctx.fillRect(0, Math.round(y), width, Math.round(gap * 0.42));
  }

  // Wrought iron fence
  ctx.fillStyle = '#170f20';
  ctx.fillRect(-10, horizonY - 14, width + 20, 3);
  ctx.fillRect(-10, horizonY - 2, width + 20, 3);
  for (let x = 6; x < width; x += 15) {
    ctx.fillRect(x, horizonY - 24, 3, 28);
    ctx.fillRect(x - 1, horizonY - 26, 5, 3);
  }

  const sway = reduced ? 0 : Math.sin(elapsed * 0.9) * 5;
  drawBareTree(ctx, 20, horizonY + 32, 1, sway);
  drawBareTree(ctx, width - 16, horizonY + 40, -1, sway * 0.8);

  drawClearing(ctx, view, {
    shade: 'rgba(20, 12, 24, 0.45)',
    soil: ['#3f2a2c', '#5d3e38', '#7a5444'],
    stone: ['#3e3a4a', '#6f6a80'],
  });

  const flicker = (i: number) => (reduced ? 1 : 0.8 + Math.sin(elapsed * (5 + i) + i * 2) * 0.2);
  drawPumpkin(ctx, bossCx - clearRx * 0.88, moundY - 4, 19, flicker(0));
  drawPumpkin(ctx, bossCx + clearRx * 0.9, moundY + 2, 23, flicker(1));
  drawPumpkin(ctx, width * 0.13, moundY + 78, 15, flicker(2));
  drawPumpkin(ctx, width * 0.84, moundY + 92, 18, flicker(3));

  // Fog lying on the ground, then fireflies
  for (let i = 0; i < 4; i++) {
    const drift = reduced ? 0 : Math.sin(elapsed * 0.25 + i * 1.7) * 34;
    ctx.fillStyle = 'rgba(214, 190, 224, 0.09)';
    ctx.beginPath();
    ctx.ellipse(width * (0.12 + i * 0.27) + drift, horizonY + 24 + i * 36, 92, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (reduced) return;
  for (let i = 0; i < 12; i++) {
    const x = scatter(i, 1) * width + Math.sin(elapsed * 0.7 + i) * 18;
    const y = horizonY + scatter(i, 2) * (height - horizonY) + Math.cos(elapsed * 0.9 + i * 2) * 12;
    ctx.fillStyle = `rgba(190, 255, 130, ${0.35 + Math.sin(elapsed * 3 + i * 1.9) * 0.35})`;
    ctx.fillRect(Math.round(x), Math.round(y), 3, 3);
  }
}
