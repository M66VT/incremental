import type { BossId } from '../engine/types';
import { getBossSpriteCanvas, type BossPose } from './bossSprites';
import { getSprite } from './sprites';

interface BossParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  w: number;
  h: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

interface BossSlash {
  x: number;
  y: number;
  angle: number;
  radius: number;
  crit: boolean;
  life: number;
  maxLife: number;
}

interface BossRing {
  x: number;
  y: number;
  maxRadius: number;
  color: string;
  lineWidth: number;
  life: number;
  maxLife: number;
}

interface BossFloatText {
  x: number;
  y: number;
  vx: number;
  vy: number;
  drag: number;
  text: string;
  color: string;
  glow?: string;
  scale: number;
  life: number;
  maxLife: number;
}

interface BossTrailNode {
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

export interface BossRenderSnapshot {
  bossId: BossId;
  hp: number;
  maxHp: number;
  regenPerSecond: number;
  timeLeft: number;
  durationSeconds: number;
  phase: 'idle' | 'fighting' | 'victory' | 'defeat';
  reducedMotion: boolean;
}

function formatFrenchNumber(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ',');
}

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

/**
 * Rich Neo-Pixel Art Boss Clearing Renderer ("La Clairière de la Marmotte d'Ambre"):
 * - Golden-hour sky, sun halo, drifting stepped pixel clouds, distant windmill silhouette
 * - Layered rolling amber hills, lush framing trees, rustic moss-topped fence & stone border
 * - Detailed earth-and-root Marmotte burrow hoarded with golden wheat sheaves & warm amber lantern
 * - Tactile spring physics, directional scythe slashes, bursting particles, camera shake,
 *   and a carved pixel-wood 60fps HP bar with golden delayed-damage trail!
 */
export class BossArenaRenderer {
  private elapsed = 0;
  private scaleX = 1;
  private scaleY = 1;
  private velX = 0;
  private velY = 0;
  private tilt = 0;
  private tiltVel = 0;
  private flash = 0;
  private hpBarFlash = 0;
  private delayedHpRatio = 1;
  private shakeMag = 0;
  private shakeX = 0;
  private shakeY = 0;
  private hitstop = 0;
  private regenSparkAcc = 0;
  private panicSweatAcc = 0;
  private fleeProgress = 0;
  private fleeDustSpawned = false;

  private particles: BossParticle[] = [];
  private slashes: BossSlash[] = [];
  private rings: BossRing[] = [];
  private texts: BossFloatText[] = [];
  private trail: BossTrailNode[] = [];

  private bossCx = 180;
  private bossCy = 180;
  private bossSize = 152;

  public reset(maxHpRatio = 1): void {
    this.scaleX = 1;
    this.scaleY = 1;
    this.velX = 0;
    this.velY = 0;
    this.tilt = 0;
    this.tiltVel = 0;
    this.flash = 0;
    this.hpBarFlash = 0;
    this.delayedHpRatio = maxHpRatio;
    this.shakeMag = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.hitstop = 0;
    this.panicSweatAcc = 0;
    this.fleeProgress = 0;
    this.fleeDustSpawned = false;
    this.particles = [];
    this.slashes = [];
    this.rings = [];
    this.texts = [];
    this.trail = [];
  }

  public addTrailPoint(x: number, y: number, reduced: boolean): void {
    if (reduced) return;
    const prev = this.trail[this.trail.length - 1];
    if (prev && Math.hypot(x - prev.x, y - prev.y) < 5) return;
    this.trail.push({ x, y, life: 0.18, maxLife: 0.18 });
    if (this.trail.length > 18) this.trail.shift();
  }

  public triggerHit(
    x: number,
    y: number,
    dx: number,
    dy: number,
    damage: number,
    crit: boolean,
    reduced: boolean,
  ): void {
    const side = x >= this.bossCx ? -1 : 1;
    this.scaleX = crit ? 1.32 : 1.18;
    this.scaleY = crit ? 0.72 : 0.84;
    this.velX = crit ? -5.5 : -2.8;
    this.velY = crit ? 8.2 : 4.6;
    this.tilt = side * (crit ? 0.34 : 0.18);
    this.tiltVel = side * (crit ? 4.4 : 2.2);
    this.flash = crit ? 1.0 : 0.78;
    this.hpBarFlash = 1.0;

    if (!reduced) {
      if (crit) {
        this.hitstop = 0.032;
        this.shakeMag = Math.max(this.shakeMag, 6.2);
      } else {
        this.shakeMag = Math.max(this.shakeMag, 2.4);
      }

      const ang = Math.atan2(dy, dx);
      this.slashes.push({
        x,
        y,
        angle: ang,
        radius: crit ? 62 : 44,
        crit,
        life: crit ? 0.22 : 0.16,
        maxLife: crit ? 0.22 : 0.16,
      });
      if (this.slashes.length > 18) this.slashes.shift();

      this.rings.push({
        x,
        y,
        maxRadius: crit ? 66 : 36,
        color: crit ? '#ffe14d' : '#fff0c2',
        lineWidth: crit ? 3.5 : 2.2,
        life: crit ? 0.32 : 0.22,
        maxLife: crit ? 0.32 : 0.22,
      });
      if (this.rings.length > 18) this.rings.shift();

      const palette = crit
        ? ['#ff4238', '#ffe14d', '#fff8d6', '#ff9b42']
        : ['#ffd866', '#d98c36', '#fff2c2', '#a8652b'];
      const count = crit ? 18 : 9;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = (crit ? 115 : 70) + Math.random() * 105;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 14,
          vx: Math.cos(a) * spd + dx * 35,
          vy: Math.sin(a) * spd - 55,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 18,
          w: crit ? 6.5 : 5,
          h: crit ? 3.5 : 3,
          color: palette[i % palette.length],
          life: 0.4 + Math.random() * 0.24,
          maxLife: 0.64,
          gravity: 340,
        });
      }
      if (this.particles.length > 220) this.particles.splice(0, this.particles.length - 220);
    }

    const label = formatFrenchNumber(damage);
    let tx = x + (Math.random() - 0.5) * 12;
    let ty = y - 10;
    for (let pass = 0; pass < 3; pass++) {
      const clash = this.texts.find(
        (other) => Math.abs(other.x - tx) < 34 && Math.abs(other.y - ty) < 18,
      );
      if (!clash) break;
      ty -= 18;
      tx += pass % 2 === 0 ? 14 : -14;
    }

    this.texts.push({
      x: tx,
      y: ty,
      vx: (Math.random() - 0.5) * 34 + dx * 18,
      vy: crit ? -68 : -46,
      drag: 3.4,
      text: crit ? `-${label}!` : `-${label}`,
      color: crit ? '#ff332b' : '#ffab99',
      glow: crit ? 'rgba(255, 36, 28, 0.78)' : 'rgba(40, 14, 6, 0.5)',
      scale: crit ? 1.48 : 1.02,
      life: crit ? 0.72 : 0.48,
      maxLife: crit ? 0.72 : 0.48,
    });
    if (this.texts.length > 28) this.texts.shift();
  }

  public triggerVictoryBurst(reduced: boolean): void {
    this.scaleX = 1.4;
    this.scaleY = 0.6;
    this.flash = 1;
    if (reduced) return;
    this.shakeMag = 8;
    this.rings.push({
      x: this.bossCx,
      y: this.bossCy,
      maxRadius: 150,
      color: '#ffe066',
      lineWidth: 5,
      life: 0.65,
      maxLife: 0.65,
    });
    const colors = ['#ffe066', '#ffb72b', '#fff8d6', '#7bf26b', '#ff8573'];
    for (let i = 0; i < 42; i++) {
      const ang = (Math.PI * 2 * i) / 42 + Math.random() * 0.15;
      const spd = 95 + Math.random() * 145;
      this.particles.push({
        x: this.bossCx,
        y: this.bossCy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 70,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 16,
        w: 7,
        h: 4.5,
        color: colors[i % colors.length],
        life: 0.8 + Math.random() * 0.4,
        maxLife: 1.2,
        gravity: 240,
      });
    }
  }

  private drawScenery(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    reduced: boolean,
    bossId: BossId,
  ): void {
    const horizonY = Math.floor(height * 0.36);

    // 1. Warm Golden-Hour Sky (autumn sunset for Boar, twilight gold-indigo for Golden Crow!)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 12);
    if (bossId === 'golden_crow') {
      skyGrad.addColorStop(0, '#2a2a54');
      skyGrad.addColorStop(0.55, '#6e4e7d');
      skyGrad.addColorStop(1, '#f5be67');
    } else if (bossId === 'copper_fox') {
      skyGrad.addColorStop(0, '#2e6b5e');
      skyGrad.addColorStop(0.55, '#7cb88c');
      skyGrad.addColorStop(1, '#f7d894');
    } else if (bossId === 'orchard_boar') {
      skyGrad.addColorStop(0, '#5e3c6b');
      skyGrad.addColorStop(0.55, '#c96f53');
      skyGrad.addColorStop(1, '#ffd485');
    } else {
      skyGrad.addColorStop(0, '#4f92c9');
      skyGrad.addColorStop(0.58, '#a8d6c2');
      skyGrad.addColorStop(1, '#fae3ae');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-12, -12, width + 24, horizonY + 24);

    // Glowing afternoon sun perched right over the clearing
    const sunX = Math.floor(width * 0.72);
    const sunY = Math.max(58, Math.floor(horizonY * 0.48));
    const sunPulse = reduced ? 0 : Math.sin(this.elapsed * 1.6) * 4;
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
      const cx = ((c * 135 + (reduced ? 0 : this.elapsed * (5.5 + c * 1.3))) % (width + 100)) - 50;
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
    ctx.rotate(reduced ? 0.4 : this.elapsed * 0.55);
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
    const sway = reduced ? 0 : Math.sin(this.elapsed * 1.9) * 1.8;
    drawPixelTree(ctx, 26, horizonY + 24, 1.15, sway, true);
    drawPixelTree(ctx, width - 24, horizonY + 28, 1.25, -sway * 0.85, bossId !== 'amber_marmot');

    // 5. Detailed Sunlit Clearing, Pebble Ring, Marmotte Burrow & Hoarded Golden Wheat Sheaves!
    const moundY = this.bossCy + this.bossSize * 0.34;
    const clearRx = Math.min(width * 0.44, this.bossSize * 0.94);

    // Soft dappled shade under clearing
    ctx.fillStyle = 'rgba(28, 52, 16, 0.34)';
    ctx.beginPath();
    ctx.ellipse(this.bossCx, moundY + 14, clearRx + 8, 30, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rich layered earth clearing
    ctx.fillStyle = '#7d4d25';
    ctx.beginPath();
    ctx.ellipse(this.bossCx, moundY + 8, clearRx, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a36b38';
    ctx.beginPath();
    ctx.ellipse(this.bossCx, moundY + 4, clearRx * 0.86, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c48a4f';
    ctx.beginPath();
    ctx.ellipse(this.bossCx, moundY + 1, clearRx * 0.62, 13, 0, 0, Math.PI * 2);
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
      ctx.fillRect(Math.round(this.bossCx + ox), Math.round(moundY + oy), sw, sh);
      ctx.fillStyle = '#a6a197';
      ctx.fillRect(Math.round(this.bossCx + ox + 1), Math.round(moundY + oy), sw - 2, Math.max(2, sh - 2));
    }

    // Sculpted earth burrow mound + twisted roots behind the Marmotte
    const bx = this.bossCx - 24;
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
    const lx = Math.min(width - 34, Math.round(this.bossCx + clearRx * 0.72));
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
    ctx.drawImage(wheatSprite, Math.round(this.bossCx - clearRx * 0.72), Math.round(moundY - 26), 28, 28);
    ctx.drawImage(wheatSprite, Math.round(this.bossCx + clearRx * 0.36), Math.round(moundY - 24), 26, 26);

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
          ((m * 47 + this.elapsed * (10 + (m % 3) * 4)) % (width + 20)) - 10;
        const my =
          horizonY +
          10 +
          ((m * 39) % Math.max(60, height - horizonY - 40)) +
          Math.sin(this.elapsed * 2 + m) * 6;
        ctx.fillStyle = 'rgba(255, 244, 178, 0.55)';
        ctx.fillRect(Math.round(mx), Math.round(my), 3, 3);
      }
    }
  }

  public render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    snap: BossRenderSnapshot,
    dt: number,
  ): void {
    this.elapsed += dt;
    this.bossCx = width * 0.5;
    this.bossCy = Math.max(142, height * 0.54);
    this.bossSize = Math.max(122, Math.min(162, Math.floor(Math.min(width * 0.43, height * 0.4))));

    const actualHpRatio = snap.maxHp > 0 ? Math.max(0, Math.min(1, snap.hp / snap.maxHp)) : 0;

    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
      if (this.hitstop > 0) {
        this.shakeX = (Math.random() - 0.5) * this.shakeMag;
        this.shakeY = (Math.random() - 0.5) * this.shakeMag;
      }
    } else {
      const stiffness = 225;
      const damping = 15;
      const springSteps = Math.max(1, Math.min(16, Math.ceil(dt / 0.016)));
      const sdt = dt / springSteps;
      for (let s = 0; s < springSteps; s++) {
        const ax = (1 - this.scaleX) * stiffness - this.velX * damping;
        const ay = (1 - this.scaleY) * stiffness - this.velY * damping;
        this.velX = Math.max(-10, Math.min(10, this.velX + ax * sdt));
        this.velY = Math.max(-10, Math.min(10, this.velY + ay * sdt));
        this.scaleX = Math.max(0.62, Math.min(1.42, this.scaleX + this.velX * sdt));
        this.scaleY = Math.max(0.62, Math.min(1.42, this.scaleY + this.velY * sdt));

        const at = (0 - this.tilt) * 185 - this.tiltVel * 13;
        this.tiltVel = Math.max(-9, Math.min(9, this.tiltVel + at * sdt));
        this.tilt = Math.max(-0.45, Math.min(0.45, this.tilt + this.tiltVel * sdt));
      }

      if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 6.5);
      if (this.hpBarFlash > 0) this.hpBarFlash = Math.max(0, this.hpBarFlash - dt * 5.2);

      if (actualHpRatio > this.delayedHpRatio) {
        this.delayedHpRatio += (actualHpRatio - this.delayedHpRatio) * Math.min(1, dt * 10);
      } else {
        this.delayedHpRatio += (actualHpRatio - this.delayedHpRatio) * Math.min(1, dt * 4.5);
      }

      if (this.shakeMag > 0.1 && !snap.reducedMotion) {
        this.shakeMag *= Math.pow(0.0008, dt);
        this.shakeX = (Math.random() - 0.5) * this.shakeMag * 2;
        this.shakeY = (Math.random() - 0.5) * this.shakeMag * 2;
      } else {
        this.shakeMag = 0;
        this.shakeX = 0;
        this.shakeY = 0;
      }

      if (snap.phase === 'fighting' && snap.hp > 0 && snap.hp < snap.maxHp && !snap.reducedMotion) {
        this.regenSparkAcc += dt;
        if (this.regenSparkAcc >= 0.24) {
          this.regenSparkAcc = 0;
          this.particles.push({
            x: this.bossCx + (Math.random() - 0.5) * this.bossSize * 0.72,
            y: this.bossCy + (Math.random() - 0.2) * this.bossSize * 0.45,
            vx: (Math.random() - 0.5) * 12,
            vy: -38 - Math.random() * 22,
            rot: 0,
            vrot: 0,
            w: 4,
            h: 4,
            color: '#7bf28b',
            life: 0.55,
            maxLife: 0.55,
            gravity: -15,
          });
        }

        // Flying panic sweat drops when Marmotte drops below 35% HP!
        if (actualHpRatio <= 0.35) {
          this.panicSweatAcc += dt;
          if (this.panicSweatAcc >= 0.22) {
            this.panicSweatAcc = 0;
            const side = Math.random() > 0.5 ? 1 : -1;
            this.particles.push({
              x: this.bossCx + side * this.bossSize * 0.24,
              y: this.bossCy - this.bossSize * 0.26,
              vx: side * (36 + Math.random() * 28),
              vy: -54 - Math.random() * 20,
              rot: 0,
              vrot: 0,
              w: 4,
              h: 5,
              color: '#75e3ff',
              life: 0.45,
              maxLife: 0.45,
              gravity: 280,
            });
          }
        }
      }

      // Animated burrow-dive escape when timer expires!
      if (snap.phase === 'defeat') {
        this.fleeProgress = Math.min(1, this.fleeProgress + dt * 2.1);
        if (!this.fleeDustSpawned && this.fleeProgress >= 0.45 && !snap.reducedMotion) {
          this.fleeDustSpawned = true;
          const bx = this.bossCx - 24;
          const by = this.bossCy + this.bossSize * 0.3;
          for (let i = 0; i < 14; i++) {
            const a = -Math.PI + Math.random() * Math.PI;
            const spd = 35 + Math.random() * 65;
            this.particles.push({
              x: bx + (Math.random() - 0.5) * 18,
              y: by,
              vx: Math.cos(a) * spd,
              vy: Math.sin(a) * spd - 20,
              rot: Math.random() * Math.PI,
              vrot: (Math.random() - 0.5) * 10,
              w: 6,
              h: 5,
              color: i % 2 === 0 ? '#c9a06b' : '#8f5e32',
              life: 0.45 + Math.random() * 0.25,
              maxLife: 0.7,
              gravity: 160,
            });
          }
        }
      } else {
        this.fleeProgress = 0;
        this.fleeDustSpawned = false;
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
      }

      for (let i = this.slashes.length - 1; i >= 0; i--) {
        this.slashes[i].life -= dt;
        if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        this.rings[i].life -= dt;
        if (this.rings[i].life <= 0) this.rings.splice(i, 1);
      }

      for (let i = this.trail.length - 1; i >= 0; i--) {
        this.trail[i].life -= dt;
        if (this.trail[i].life <= 0) this.trail.splice(i, 1);
      }

      for (let i = this.texts.length - 1; i >= 0; i--) {
        const t = this.texts[i];
        t.life -= dt;
        if (t.life <= 0) {
          this.texts.splice(i, 1);
          continue;
        }
        const damp = Math.exp(-t.drag * dt);
        t.vx *= damp;
        t.vy *= damp;
        t.x += t.vx * dt;
        t.y += t.vy * dt;
      }
    }

    ctx.save();
    ctx.translate(this.shakeX, this.shakeY);

    // 1. Rich Neo-Pixel Art Clearing Scenery
    this.drawScenery(ctx, width, height, snap.reducedMotion, snap.bossId);

    // 2. Grounded Shadow (stays anchored on soil — NEVER tilts or flashes white!) + 48x48 Marmotte
    if (snap.phase !== 'victory' && this.fleeProgress < 0.98) {
      const isIdleNibbling =
        snap.phase === 'idle' && Math.sin(this.elapsed * 2.1) > 0.35 && Math.sin(this.elapsed * 14) > 0;
      const pose: BossPose =
        snap.phase === 'fighting' && actualHpRatio <= 0.35
          ? 'panic'
          : isIdleNibbling
            ? 'nibble'
            : 'normal';

      const panicJitter =
        pose === 'panic' && !snap.reducedMotion ? Math.sin(this.elapsed * 42) * 2.2 : 0;
      const bob =
        snap.phase === 'fighting'
          ? Math.sin(this.elapsed * (pose === 'panic' ? 14 : 9)) * 3.5
          : Math.sin(this.elapsed * 3.2) * 2.2;

      const sprite = getBossSpriteCanvas(snap.bossId, false, pose);
      const drawW = this.bossSize;
      const drawH = this.bossSize;

      const ft = this.fleeProgress;
      const fleeEase = ft * ft * (3 - 2 * ft);
      const drawX = this.bossCx + panicJitter - fleeEase * 24;
      const drawY = this.bossCy + drawH * 0.36 + bob + fleeEase * 16;
      const fleeScale = 1 - fleeEase * 0.78;
      const fleeRot = this.tilt - fleeEase * 0.85;

      // Grounded shadow anchored directly on clearing dirt
      ctx.save();
      ctx.globalAlpha = (1 - Math.max(0, (ft - 0.45) / 0.55)) * 0.42;
      ctx.fillStyle = '#241106';
      ctx.beginPath();
      ctx.ellipse(
        this.bossCx - fleeEase * 24,
        this.bossCy + drawH * 0.33,
        drawW * 0.31 * fleeScale * (2 - this.scaleY) * 0.52 + drawW * 0.14 * fleeScale,
        drawH * 0.075 * fleeScale,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = 1 - Math.max(0, (ft - 0.55) / 0.45);
      ctx.translate(drawX, drawY);
      ctx.rotate(fleeRot);
      ctx.scale(this.scaleX * fleeScale, this.scaleY * fleeScale);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprite, -drawW / 2, -drawH * 0.88, drawW, drawH);

      if (this.flash > 0.04) {
        const flashSprite = getBossSpriteCanvas(snap.bossId, true, pose);
        ctx.globalAlpha = Math.min(0.9, this.flash);
        ctx.drawImage(flashSprite, -drawW / 2, -drawH * 0.88, drawW, drawH);
      }
      ctx.restore();
    }

    // 3. Expanding impact rings
    for (const r of this.rings) {
      const p = 1 - r.life / r.maxLife;
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.88;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth * (1 - p * 0.45);
      ctx.beginPath();
      ctx.arc(r.x, r.y, Math.max(2, r.maxRadius * (0.25 + p * 0.75)), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Curved scythe slash crescents
    for (const sl of this.slashes) {
      const p = 1 - sl.life / sl.maxLife;
      ctx.save();
      ctx.translate(sl.x, sl.y);
      ctx.rotate(sl.angle);
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.strokeStyle = sl.crit ? '#ffe14d' : '#eef7ff';
      ctx.lineWidth = (sl.crit ? 8 : 5.5) * (1 - p * 0.5);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, sl.radius * (0.75 + p * 0.3), -0.95, 0.95);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = (sl.crit ? 3.2 : 2.2) * (1 - p * 0.6);
      ctx.beginPath();
      ctx.arc(0, 0, sl.radius * (0.8 + p * 0.25), -0.75, 0.75);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Thumb swipe trail
    if (this.trail.length >= 2) {
      for (let i = 1; i < this.trail.length; i++) {
        const a = this.trail[i - 1];
        const b = this.trail[i];
        ctx.save();
        ctx.globalAlpha = (b.life / b.maxLife) * 0.75;
        ctx.strokeStyle = '#ffe875';
        ctx.lineWidth = 6 * (b.life / b.maxLife);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 6. Bursting physical particles
    for (const p of this.particles) {
      const alpha = Math.min(1, (p.life / p.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }

    // 7. Smooth frameless rounded floating damage numbers
    for (const t of this.texts) {
      const p = 1 - t.life / t.maxLife;
      const pop =
        p < 0.14
          ? 0.72 + Math.sin((p / 0.14) * (Math.PI * 0.5)) * 0.38
          : 1.1 - (p - 0.14) * 0.12;
      const alpha = p > 0.65 ? Math.max(0, 1 - (p - 0.65) / 0.35) : 1;

      ctx.save();
      ctx.globalAlpha = alpha * alpha * (3 - 2 * alpha);
      ctx.translate(t.x, t.y);
      ctx.scale(t.scale * pop, t.scale * pop);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 18px "SF Pro Rounded", "Nunito", ui-rounded, system-ui, sans-serif';
      if (t.glow) {
        ctx.shadowColor = t.glow;
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 1;
      }
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = '#291008';
      ctx.strokeText(t.text, 0, 0);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, 0, 0);
      ctx.restore();
    }

    // Close camera-shake transform BEFORE drawing HUD bars so HP & Timer stay rock-solid!
    ctx.restore();

    // 8. Carved Pixel-Wood & Brass HP Bar + Countdown Bar (anchored cleanly, never shakes!)
    const barW = Math.min(width - 36, 296);
    const barX = Math.floor((width - barW) / 2);
    const hpBarY = 14;
    const hpBarH = 22;

    // Carved wood outer frame + corner brass rivets
    ctx.fillStyle = this.hpBarFlash > 0.25 ? '#ffe79e' : '#261208';
    ctx.fillRect(barX - 4, hpBarY - 4, barW + 8, hpBarH + 8);
    ctx.fillStyle = '#633c20';
    ctx.fillRect(barX - 2, hpBarY - 2, barW + 4, hpBarH + 4);
    ctx.fillStyle = '#e8b34a';
    ctx.fillRect(barX - 3, hpBarY - 3, 2, 2);
    ctx.fillRect(barX + barW + 1, hpBarY - 3, 2, 2);
    ctx.fillRect(barX - 3, hpBarY + hpBarH + 1, 2, 2);
    ctx.fillRect(barX + barW + 1, hpBarY + hpBarH + 1, 2, 2);

    ctx.fillStyle = '#1c0c07';
    ctx.fillRect(barX, hpBarY, barW, hpBarH);

    const delayedW = Math.round(barW * Math.max(actualHpRatio, this.delayedHpRatio));
    if (delayedW > 0) {
      ctx.fillStyle = '#ffd257';
      ctx.fillRect(barX, hpBarY, delayedW, hpBarH);
    }

    const fillW = Math.round(barW * actualHpRatio);
    if (fillW > 0) {
      const hpGrad = ctx.createLinearGradient(barX, hpBarY, barX, hpBarY + hpBarH);
      hpGrad.addColorStop(0, '#ff6d59');
      hpGrad.addColorStop(0.5, '#e03628');
      hpGrad.addColorStop(1, '#a81c14');
      ctx.fillStyle = hpGrad;
      ctx.fillRect(barX, hpBarY, fillW, hpBarH);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fillRect(barX, hpBarY + 1, fillW, 4);
    }

    ctx.font = '900 12px "SF Pro Rounded", "Nunito", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1f0b06';
    const hpLabel = `${formatFrenchNumber(Number(snap.hp.toFixed(1)))} / ${snap.maxHp} PV`;
    ctx.strokeText(hpLabel, barX + 8, hpBarY + hpBarH / 2 + 0.5);
    ctx.fillStyle = '#fff8eb';
    ctx.fillText(hpLabel, barX + 8, hpBarY + hpBarH / 2 + 0.5);

    ctx.textAlign = 'right';
    const regenLabel = `+${formatFrenchNumber(snap.regenPerSecond)}/s`;
    ctx.strokeText(regenLabel, barX + barW - 8, hpBarY + hpBarH / 2 + 0.5);
    ctx.fillStyle = '#8ef59b';
    ctx.fillText(regenLabel, barX + barW - 8, hpBarY + hpBarH / 2 + 0.5);

    // Sleek Brass Countdown Bar
    const tBarY = hpBarY + hpBarH + 8;
    const tBarH = 11;
    const timeRatio =
      snap.durationSeconds > 0 ? Math.max(0, Math.min(1, snap.timeLeft / snap.durationSeconds)) : 0;
    ctx.fillStyle = '#261208';
    ctx.fillRect(barX - 2, tBarY - 2, barW + 4, tBarH + 4);
    ctx.fillStyle = '#1a1008';
    ctx.fillRect(barX, tBarY, barW, tBarH);
    const tFillW = Math.round(barW * timeRatio);
    if (tFillW > 0) {
      ctx.fillStyle = snap.timeLeft < 6 ? '#ff5942' : '#f5b832';
      ctx.fillRect(barX, tBarY, tFillW, tBarH);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fillRect(barX, tBarY, tFillW, 3);
    }
    ctx.font = '900 10px "SF Pro Rounded", "Nunito", system-ui, sans-serif';
    ctx.textAlign = 'center';
    const timeLabel = `${snap.timeLeft.toFixed(1).replace('.', ',')} s`;
    ctx.strokeText(timeLabel, barX + barW / 2, tBarY + tBarH / 2 + 0.5);
    ctx.fillStyle = '#fff6db';
    ctx.fillText(timeLabel, barX + barW / 2, tBarY + tBarH / 2 + 0.5);
  }
}
