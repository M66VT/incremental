/** Boss clearing: sky, hills, trees, burrow and drifting pollen. */
import type { BossId } from '../../engine/types';
import { getSprite } from '../sprites';

function drawHill(
  ctx: CanvasRenderingContext2D,
  width: number,
  baseY: number,
  color: string,
  fn: (x: number) => number,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-12, baseY + 40);
  for (let x = -12; x <= width + 18; x += 12) {
    ctx.lineTo(x, fn(x));
  }
  ctx.lineTo(width + 18, baseY + 40);
  ctx.closePath();
  ctx.fill();
}

function drawPixelTree(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  scale: number,
  sway: number,
  hasAmberFruit: boolean,
): void {
  const s = scale;
  // Ground shadow
  ctx.fillStyle = 'rgba(26, 46, 16, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, groundY + 2 * s, 18 * s, 5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sturdy pixel bark trunk + roots
  ctx.fillStyle = '#4a2914';
  ctx.fillRect(cx - 5 * s, groundY - 22 * s, 10 * s, 24 * s);
  ctx.fillStyle = '#734222';
  ctx.fillRect(cx - 4 * s, groundY - 21 * s, 7 * s, 22 * s);
  ctx.fillStyle = '#945b33';
  ctx.fillRect(cx - 3 * s, groundY - 20 * s, 2.5 * s, 18 * s);
  ctx.fillRect(cx - 8 * s, groundY - 3 * s, 4 * s, 4 * s);
  ctx.fillRect(cx + 4 * s, groundY - 3 * s, 4 * s, 4 * s);

  // Layered lush pixel foliage crown
  const tx = cx + sway;
  const ty = groundY - 30 * s;
  ctx.fillStyle = '#25521d';
  ctx.beginPath();
  ctx.arc(tx - 12 * s, ty + 4 * s, 13 * s, 0, Math.PI * 2);
  ctx.arc(tx + 12 * s, ty + 4 * s, 13 * s, 0, Math.PI * 2);
  ctx.arc(tx, ty - 6 * s, 16 * s, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#3f802b';
  ctx.beginPath();
  ctx.arc(tx - 11 * s, ty + 1 * s, 11 * s, 0, Math.PI * 2);
  ctx.arc(tx + 11 * s, ty + 2 * s, 11 * s, 0, Math.PI * 2);
  ctx.arc(tx, ty - 7 * s, 14 * s, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#6db842';
  ctx.beginPath();
  ctx.arc(tx - 7 * s, ty - 4 * s, 8 * s, 0, Math.PI * 2);
  ctx.arc(tx + 7 * s, ty - 5 * s, 7.5 * s, 0, Math.PI * 2);
  ctx.arc(tx - 1 * s, ty - 12 * s, 9 * s, 0, Math.PI * 2);
  ctx.fill();

  // Sunlit crown highlights
  ctx.fillStyle = '#a8e366';
  ctx.fillRect(Math.round(tx - 8 * s), Math.round(ty - 16 * s), Math.round(9 * s), Math.round(3 * s));
  ctx.fillRect(Math.round(tx + 4 * s), Math.round(ty - 9 * s), Math.round(6 * s), Math.round(3 * s));

  if (hasAmberFruit) {
    const fruits = [
      [-10, 0],
      [8, -2],
      [-2, -10],
      [11, 5],
    ];
    for (const [fx, fy] of fruits) {
      ctx.fillStyle = '#d94c38';
      ctx.fillRect(Math.round(tx + fx * s), Math.round(ty + fy * s), Math.round(4 * s), Math.round(4 * s));
      ctx.fillStyle = '#ffe28a';
      ctx.fillRect(Math.round(tx + fx * s), Math.round(ty + fy * s), Math.round(1.5 * s), Math.round(1.5 * s));
    }
  }
}

type SkyColors = readonly [top: string, middle: string, bottom: string];
const DEFAULT_SKY: SkyColors = ['#4f92c9', '#a8d6c2', '#fae3ae'];
const BOSS_SKIES: Partial<Record<BossId, SkyColors>> = {
  orchard_boar: ['#5e3c6b', '#c96f53', '#ffd485'],
  copper_fox: ['#2e6b5e', '#7cb88c', '#f7d894'],
  golden_crow: ['#2a2a54', '#6e4e7d', '#f5be67'],
  merchant_badger: ['#3d4f8a', '#c98a6a', '#ffdf9a'],
  pond_toad: ['#1f5673', '#5ba8a0', '#d8f0c0'],
  bramble_hedgehog: ['#4a2f63', '#a3628f', '#f7c9a0'],
};

interface BossSceneryView {
  width: number;
  height: number;
  elapsed: number;
  bossCx: number;
  bossCy: number;
  bossSize: number;
  bossId: BossId;
  reduced: boolean;
}

export function drawBossScenery(ctx: CanvasRenderingContext2D, view: BossSceneryView): void {
  const { width, height, elapsed, bossCx, bossCy, bossSize, bossId, reduced } = view;
  const horizonY = Math.floor(height * 0.36);

  // 1. Sky, with its own mood for some bosses
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 12);
  const [top, middle, bottom] = BOSS_SKIES[bossId] ?? DEFAULT_SKY;
  skyGrad.addColorStop(0, top);
  skyGrad.addColorStop(0.56, middle);
  skyGrad.addColorStop(1, bottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-12, -12, width + 24, horizonY + 24);

  // Glowing afternoon sun perched right over the clearing
  const sunX = Math.floor(width * 0.72);
  const sunY = Math.max(58, Math.floor(horizonY * 0.48));
  const sunPulse = reduced ? 0 : Math.sin(elapsed * 1.6) * 4;
  const halo = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 56 + sunPulse);
  halo.addColorStop(0, 'rgba(255, 238, 158, 0.72)');
  halo.addColorStop(0.5, 'rgba(255, 214, 118, 0.25)');
  halo.addColorStop(1, 'rgba(255, 214, 118, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 56 + sunPulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6c7';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 12, 0, Math.PI * 2);
  ctx.fill();

  // Soft stepped Neo-Pixel clouds drifting lazily
  for (let c = 0; c < 3; c++) {
    const cw = 42 + (c % 2) * 18;
    const cx = ((c * 135 + (reduced ? 0 : elapsed * (5.5 + c * 1.3))) % (width + 100)) - 50;
    const cy = 54 + (c % 3) * 16;
    ctx.fillStyle = 'rgba(255, 249, 232, 0.78)';
    ctx.fillRect(Math.floor(cx), cy + 5, cw, 8);
    ctx.fillRect(Math.floor(cx) + 7, cy, cw - 16, 7);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fillRect(Math.floor(cx) + 10, cy + 1, cw - 22, 3);
  }

  // 2. Layered Pastoral Hills + Distant Turning Windmill Silhouette
  drawHill(ctx, width, horizonY, '#83b074', (x) => horizonY - 22 - Math.sin(x * 0.014 + 0.6) * 12);

  // Distant hilltop windmill silhouette on left hill
  const millX = Math.floor(width * 0.24);
  const millY = horizonY - 26;
  ctx.fillStyle = '#637a57';
  ctx.fillRect(millX - 6, millY - 20, 12, 22);
  ctx.fillStyle = '#4e6144';
  ctx.fillRect(millX - 7, millY - 23, 14, 5);
  ctx.save();
  ctx.translate(millX, millY - 17);
  ctx.rotate(reduced ? 0.4 : elapsed * 0.55);
  ctx.fillStyle = '#e8dec5';
  ctx.fillRect(-1.5, -16, 3, 32);
  ctx.fillRect(-16, -1.5, 32, 3);
  ctx.restore();

  // Mid-distance golden wheat-field ridge
  drawHill(ctx, width, horizonY, '#a6bf54', (x) => horizonY - 8 - Math.cos(x * 0.017) * 9);
  // Warm sunlit golden wheat ribbons along the ridge
  ctx.fillStyle = 'rgba(235, 192, 74, 0.45)';
  for (let x = 20; x < width - 20; x += 28) {
    const hy = horizonY - 5 - Math.cos(x * 0.017) * 8;
    ctx.fillRect(x, hy, 18, 4);
  }

  // 3. Textured Sunlit Meadow Foreground
  const grassGrad = ctx.createLinearGradient(0, horizonY, 0, height);
  grassGrad.addColorStop(0, '#7ab849');
  grassGrad.addColorStop(0.45, '#5fa136');
  grassGrad.addColorStop(1, '#3e7322');
  ctx.fillStyle = grassGrad;
  ctx.fillRect(-12, horizonY, width + 24, height - horizonY + 24);

  // Subtle sunlit checkerboard meadow texture stripes
  ctx.fillStyle = 'rgba(255, 240, 165, 0.07)';
  for (let y = horizonY + 8; y < height; y += 22) {
    ctx.fillRect(0, y, width, 9);
  }

  // Rustic weathered farm fence along the horizon with crossbars & moss tips
  ctx.fillStyle = '#5c3417';
  ctx.fillRect(-10, horizonY - 11, width + 20, 4);
  ctx.fillRect(-10, horizonY - 3, width + 20, 4);
  ctx.fillStyle = '#8f582c';
  ctx.fillRect(-10, horizonY - 11, width + 20, 2);
  ctx.fillRect(-10, horizonY - 3, width + 20, 2);
  for (let x = 10; x < width; x += 34) {
    ctx.fillStyle = '#4a2810';
    ctx.fillRect(x, horizonY - 18, 7, 23);
    ctx.fillStyle = '#8c562b';
    ctx.fillRect(x + 1, horizonY - 17, 4, 21);
    ctx.fillStyle = '#6db842'; // tiny pixel moss cap on some posts
    if (x % 68 === 10) ctx.fillRect(x + 1, horizonY - 18, 5, 2);
  }

  // 4. Framing Pixel Trees on Left & Right Edges of the Clearing!
  const sway = reduced ? 0 : Math.sin(elapsed * 1.9) * 1.8;
  drawPixelTree(ctx, 26, horizonY + 24, 1.15, sway, true);
  drawPixelTree(ctx, width - 24, horizonY + 28, 1.25, -sway * 0.85, bossId !== 'amber_marmot');

  // 5. Detailed Sunlit Clearing, Pebble Ring, Marmotte Burrow & Hoarded Golden Wheat Sheaves!
  const moundY = bossCy + bossSize * 0.34;
  const clearRx = Math.min(width * 0.44, bossSize * 0.94);

  // Soft dappled shade under clearing
  ctx.fillStyle = 'rgba(28, 52, 16, 0.34)';
  ctx.beginPath();
  ctx.ellipse(bossCx, moundY + 14, clearRx + 8, 30, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rich layered earth clearing
  ctx.fillStyle = '#7d4d25';
  ctx.beginPath();
  ctx.ellipse(bossCx, moundY + 8, clearRx, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a36b38';
  ctx.beginPath();
  ctx.ellipse(bossCx, moundY + 4, clearRx * 0.86, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c48a4f';
  ctx.beginPath();
  ctx.ellipse(bossCx, moundY + 1, clearRx * 0.62, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pixel stepping pebbles around the burrow ring
  const stones: Array<[number, number, number, number]> = [
    [-clearRx * 0.72, 10, 10, 5],
    [-clearRx * 0.42, 20, 8, 4],
    [clearRx * 0.68, 12, 11, 5],
    [clearRx * 0.38, 22, 9, 4],
    [-clearRx * 0.85, -4, 7, 4],
  ];
  for (const [ox, oy, sw, sh] of stones) {
    ctx.fillStyle = '#6e6a62';
    ctx.fillRect(Math.round(bossCx + ox), Math.round(moundY + oy), sw, sh);
    ctx.fillStyle = '#a6a197';
    ctx.fillRect(Math.round(bossCx + ox + 1), Math.round(moundY + oy), sw - 2, Math.max(2, sh - 2));
  }

  // Sculpted earth burrow mound + twisted roots behind the Marmotte
  const bx = bossCx - 24;
  const by = moundY - 4;
  ctx.fillStyle = '#633a1a';
  ctx.beginPath();
  ctx.ellipse(bx, by + 2, 34, 17, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#855228';
  ctx.beginPath();
  ctx.ellipse(bx + 2, by + 2, 28, 13, 0, Math.PI, 0);
  ctx.fill();
  // Dark burrow entrance tunnel
  ctx.fillStyle = '#1f1007';
  ctx.beginPath();
  ctx.ellipse(bx, by + 2, 18, 10, 0, Math.PI, 0);
  ctx.fill();
  // Grass tuft crowning the burrow mound
  ctx.fillStyle = '#5ca834';
  ctx.fillRect(bx - 12, by - 14, 18, 4);
  ctx.fillStyle = '#8ad452';
  ctx.fillRect(bx - 8, by - 16, 10, 3);

  // Warm Amber Lantern Post perched to the right of her den!
  const lx = Math.min(width - 34, Math.round(bossCx + clearRx * 0.72));
  const ly = Math.round(moundY - 6);
  ctx.fillStyle = '#4a2914';
  ctx.fillRect(lx, ly - 38, 5, 42);
  ctx.fillStyle = '#824d27';
  ctx.fillRect(lx + 1, ly - 37, 2, 40);
  ctx.fillStyle = '#4a2914';
  ctx.fillRect(lx - 10, ly - 38, 14, 4);
  // Glowing amber lantern
  const glow = ctx.createRadialGradient(lx - 7, ly - 28, 2, lx - 7, ly - 28, 24);
  glow.addColorStop(0, 'rgba(255, 214, 92, 0.65)');
  glow.addColorStop(1, 'rgba(255, 186, 52, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(lx - 7, ly - 28, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3b1e0a';
  ctx.fillRect(lx - 11, ly - 34, 8, 11);
  ctx.fillStyle = '#ffcf4d';
  ctx.fillRect(lx - 9, ly - 32, 4, 7);
  ctx.fillStyle = '#fff9d6';
  ctx.fillRect(lx - 8, ly - 31, 2, 4);

  // Hoarded golden wheat sprites tucked around the Marmotte's den!
  const wheatSprite = getSprite('wheat');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(wheatSprite, Math.round(bossCx - clearRx * 0.72), Math.round(moundY - 26), 28, 28);
  ctx.drawImage(wheatSprite, Math.round(bossCx + clearRx * 0.36), Math.round(moundY - 24), 26, 26);

  // Foreground meadow wildflowers & crisp grass tufts
  const flowerColors = ['#ffe566', '#fff8e8', '#ff826e', '#9ce6ff'];
  for (let i = 0; i < 14; i++) {
    const fx = ((i * 53 + 19) % Math.max(40, Math.floor(width - 24))) + 12;
    const fy =
      i < 6
        ? horizonY + 12 + ((i * 17) % 28)
        : Math.min(height - 16, Math.round(moundY + 26 + ((i * 23) % 44)));
    ctx.fillStyle = '#2d5c1a';
    ctx.fillRect(fx, fy, 2, 5);
    ctx.fillRect(fx + 3, fy + 1, 2, 4);
    ctx.fillStyle = flowerColors[i % flowerColors.length];
    ctx.fillRect(fx - 1, fy - 2, 3, 3);
  }

  // Floating warm golden pollen motes drifting across the clearing!
  if (!reduced) {
    for (let m = 0; m < 10; m++) {
      const mx =
        ((m * 47 + elapsed * (10 + (m % 3) * 4)) % (width + 20)) - 10;
      const my =
        horizonY +
        10 +
        ((m * 39) % Math.max(60, height - horizonY - 40)) +
        Math.sin(elapsed * 2 + m) * 6;
      ctx.fillStyle = 'rgba(255, 244, 178, 0.55)';
      ctx.fillRect(Math.round(mx), Math.round(my), 3, 3);
    }
  }
}
