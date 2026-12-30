/** Storm wood: giant trunks, glowing mushrooms, rain and distant lightning. */
import {
  drawClearing,
  drawDisc,
  drawGlow,
  drawGround,
  drawSky,
  getClearingRadius,
  getMoundY,
  scatter,
  type BossSceneryView,
} from './shared';

const LIGHTNING_PERIOD = 6.5;

function drawTrunk(ctx: CanvasRenderingContext2D, x: number, footY: number, w: number, tones: readonly [string, string]): void {
  ctx.fillStyle = tones[0];
  ctx.fillRect(x - w / 2, -12, w, footY + 12);
  ctx.beginPath();
  ctx.moveTo(x - w * 0.5, footY - w * 0.9);
  ctx.lineTo(x - w * 0.95, footY + 5);
  ctx.lineTo(x + w * 0.95, footY + 5);
  ctx.lineTo(x + w * 0.5, footY - w * 0.9);
  ctx.fill();
  ctx.fillStyle = tones[1];
  ctx.fillRect(x - w * 0.36, -12, w * 0.2, footY + 4);
  ctx.fillRect(x + w * 0.08, footY * 0.3, w * 0.12, footY * 0.5);
}

function drawMushroom(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, glow: number): void {
  drawGlow(ctx, x, y - 14 * s, 34 * s, '80, 235, 255', 0.42 * glow);
  ctx.fillStyle = '#b9d9d6';
  ctx.fillRect(x - 3 * s, y - 13 * s, 6 * s, 14 * s);
  ctx.fillStyle = '#1b6f8c';
  ctx.beginPath();
  ctx.ellipse(x, y - 12 * s, 13 * s, 11 * s, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#39c3d9';
  ctx.beginPath();
  ctx.ellipse(x, y - 13 * s, 10 * s, 8 * s, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#d6fdff';
  ctx.fillRect(x - 6 * s, y - 17 * s, 3 * s, 2.4 * s);
  ctx.fillRect(x + 2 * s, y - 19 * s, 3.4 * s, 2.4 * s);
}

export function drawStormScenery(ctx: CanvasRenderingContext2D, view: BossSceneryView): void {
  const { width, height, elapsed, bossCx, reduced } = view;
  const horizonY = Math.floor(height * 0.36);
  const moundY = getMoundY(view);
  const clearRx = getClearingRadius(view);

  drawSky(ctx, width, horizonY, ['#0f2030', '#24464f', '#5f8a78']);

  // A soft glow behind the trees now and then, never a full-screen flash
  const sinceBolt = elapsed % LIGHTNING_PERIOD;
  if (!reduced && sinceBolt < 0.5) {
    const boltX = width * (0.25 + scatter(Math.floor(elapsed / LIGHTNING_PERIOD), 6) * 0.5);
    drawGlow(ctx, boltX, horizonY * 0.3, 150, '200, 240, 255', 0.6 * (1 - sinceBolt / 0.5));
    ctx.fillStyle = `rgba(235, 252, 255, ${1 - sinceBolt / 0.5})`;
    let y = -10;
    for (let i = 0; y < horizonY * 0.86; i++, y += 18) {
      ctx.fillRect(boltX + (scatter(i, 7) - 0.5) * 26, y, 4, 20);
    }
  }

  for (let i = 0; i < 7; i++) {
    drawTrunk(ctx, width * (0.04 + i * 0.155), horizonY + 4, 15 + scatter(i, 8) * 12, ['#1c3a40', '#27494d']);
  }
  drawGround(ctx, view, horizonY, ['#2f5244', '#23402f', '#12241d']);
  ctx.fillStyle = 'rgba(140, 220, 180, 0.05)';
  for (let y = horizonY + 10; y < height; y += 24) ctx.fillRect(0, y, width, 9);
  drawTrunk(ctx, 6, moundY - 44, 46, ['#16232a', '#2b3d42']);
  drawTrunk(ctx, width - 4, moundY - 34, 52, ['#16232a', '#2b3d42']);

  // Canopy
  for (let i = 0; i < 9; i++) {
    const sway = reduced ? 0 : Math.sin(elapsed * 1.6 + i) * 3;
    drawDisc(ctx, (i / 8) * width + sway, 2 + scatter(i, 9) * 14, 40, i % 2 ? '#102a2b' : '#163634');
  }

  drawClearing(ctx, view, {
    shade: 'rgba(6, 18, 16, 0.5)',
    soil: ['#2e2a2a', '#463d38', '#61534a'],
    stone: ['#38504f', '#6d918b'],
  });

  const glow = (i: number) => (reduced ? 1 : 0.75 + Math.sin(elapsed * 2 + i * 1.7) * 0.25);
  drawMushroom(ctx, bossCx - clearRx * 0.9, moundY + 4, 1.4, glow(0));
  drawMushroom(ctx, bossCx - clearRx * 0.7, moundY + 16, 0.8, glow(1));
  drawMushroom(ctx, bossCx + clearRx * 0.92, moundY + 6, 1.6, glow(2));
  drawMushroom(ctx, width * 0.12, moundY + 96, 1.1, glow(3));
  drawMushroom(ctx, width * 0.88, moundY + 82, 0.9, glow(4));

  if (reduced) return;
  ctx.strokeStyle = 'rgba(180, 225, 235, 0.26)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 46; i++) {
    const speed = 460 + scatter(i, 10) * 220;
    const y = ((scatter(i, 11) * height + elapsed * speed) % (height + 40)) - 20;
    const x = ((scatter(i, 12) * (width + 90) - elapsed * speed * 0.16) % (width + 90) + width + 90) % (width + 90);
    ctx.moveTo(x, y);
    ctx.lineTo(x - 3, y + 17);
  }
  ctx.stroke();
}
