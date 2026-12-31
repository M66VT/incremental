/** Boss arena effects: slashes, rings, particles, damage numbers and swipe trail. */
import {
  drawParticles,
  stepDriftingTexts,
  stepLifetimes,
  stepParticles,
  type Particle,
  type Ring,
} from '../vfx';
import type { StrikeKind } from '../../engine/bossFight';
import { formatDecimal } from '../../engine/format';

interface BossSlash {
  x: number;
  y: number;
  angle: number;
  radius: number;
  crit: boolean;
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

export interface BossHit {
  x: number;
  y: number;
  dx: number;
  dy: number;
  damage: number;
  crit: boolean;
  on: StrikeKind;
}

/** Colour of the damage number, by what the scythe touched. */
const HIT_COLORS: Record<StrikeKind, string> = {
  body: '#ffab99',
  guard: '#a9c4d6',
  decoy: '#c79be0',
  weak: '#ffe14d',
  rupture: '#fff6a8',
};

export class BossVfx {
  private particles: Particle[] = [];
  private slashes: BossSlash[] = [];
  private rings: Ring[] = [];
  private texts: BossFloatText[] = [];
  private trail: BossTrailNode[] = [];

  public clear(): void {
    this.particles = [];
    this.slashes = [];
    this.rings = [];
    this.texts = [];
    this.trail = [];
  }

  public addTrailPoint(x: number, y: number): void {
    const prev = this.trail[this.trail.length - 1];
    if (prev && Math.hypot(x - prev.x, y - prev.y) < 5) return;
    this.trail.push({ x, y, life: 0.18, maxLife: 0.18 });
    if (this.trail.length > 18) this.trail.shift();
  }

  /** Plain hits stay small: they come five times a second, and must not hide the mechanics. */
  public spawnHitBurst({ x, y, dx, dy, crit, on }: BossHit): void {
    const plain = !crit && (on === 'body' || on === 'guard');
    const ang = Math.atan2(dy, dx);
    this.slashes.push({
      x,
      y,
      angle: ang,
      radius: crit ? 62 : plain ? 30 : 44,
      crit,
      life: crit ? 0.22 : 0.16,
      maxLife: crit ? 0.22 : 0.16,
    });
    if (this.slashes.length > 18) this.slashes.shift();

    if (!plain) this.rings.push({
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
    const count = crit ? 18 : plain ? 4 : 9;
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

  public spawnDamageNumber({ x, y, dx, damage, crit, on }: BossHit): void {
    const label = formatDecimal(damage, 1);
    const strong = crit || on === 'weak' || on === 'rupture';
    // Long numbers are written smaller and keep further apart
    const width = Math.max(34, label.length * 11);
    const fit = Math.min(1, 80 / width);
    let tx = x + (Math.random() - 0.5) * 12;
    let ty = y - 34;
    for (let pass = 0; pass < 4; pass++) {
      const clash = this.texts.find(
        (other) => Math.abs(other.x - tx) < width && Math.abs(other.y - ty) < 18,
      );
      if (!clash) break;
      ty -= 18;
      tx += pass % 2 === 0 ? 14 : -14;
    }
    this.pushText({
      x: tx,
      y: ty,
      vx: (Math.random() - 0.5) * 34 + dx * 18,
      vy: strong ? -68 : -46,
      drag: 3.4,
      text: crit ? `${label}!` : label,
      color: crit ? '#ff332b' : HIT_COLORS[on],
      glow: crit ? 'rgba(255, 36, 28, 0.78)' : 'rgba(40, 14, 6, 0.5)',
      scale: fit * (strong ? 1.36 : on === 'body' ? 0.96 : 0.82),
      life: strong ? 0.7 : 0.48,
      maxLife: strong ? 0.7 : 0.48,
    });
  }

  /** Short word over the arena: what has just happened. */
  public spawnCallout(text: string, x: number, y: number, color: string, scale = 1.3): void {
    this.pushText({
      x,
      y,
      vx: 0,
      vy: -34,
      drag: 2.6,
      text,
      color,
      glow: 'rgba(30, 10, 4, 0.7)',
      scale,
      life: 1.1,
      maxLife: 1.1,
    });
  }

  private pushText(text: BossFloatText): void {
    this.texts.push(text);
    if (this.texts.length > 28) this.texts.shift();
  }

  /** Coloured burst: weak point broken, morsel caught, guard shattered… */
  public spawnBurst(x: number, y: number, colors: readonly string[], radius: number, count: number): void {
    this.rings.push({ x, y, maxRadius: radius, color: colors[0], lineWidth: 5, life: 0.4, maxLife: 0.4 });
    if (this.rings.length > 18) this.rings.shift();
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = radius * (1.6 + Math.random() * 1.6);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 40,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 16,
        w: 7,
        h: 5,
        color: colors[i % colors.length],
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        gravity: 260,
      });
    }
    if (this.particles.length > 220) this.particles.splice(0, this.particles.length - 220);
  }

  public spawnVictoryBurst(bossCx: number, bossCy: number): void {
    this.rings.push({
      x: bossCx,
      y: bossCy,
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
        x: bossCx,
        y: bossCy,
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

  /** Green spark rising while the boss regenerates. */
  public spawnRegenSpark(bossCx: number, bossCy: number, bossSize: number): void {
    this.particles.push({
      x: bossCx + (Math.random() - 0.5) * bossSize * 0.72,
      y: bossCy + (Math.random() - 0.2) * bossSize * 0.45,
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

  /** Sweat drop once the boss is in trouble. */
  public spawnPanicSweat(bossCx: number, bossCy: number, bossSize: number): void {
    const side = Math.random() > 0.5 ? 1 : -1;
    this.particles.push({
      x: bossCx + side * bossSize * 0.24,
      y: bossCy - bossSize * 0.26,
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

  /** Dust thrown up when the boss dives back into its burrow. */
  public spawnFleeDust(bossCx: number, bossCy: number, bossSize: number): void {
    const bx = bossCx - 24;
    const by = bossCy + bossSize * 0.3;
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

  public step(dt: number): void {
    stepParticles(this.particles, dt);
    stepLifetimes(this.slashes, dt);
    stepLifetimes(this.rings, dt);
    stepLifetimes(this.trail, dt);
    stepDriftingTexts(this.texts, dt);
  }

  public draw(ctx: CanvasRenderingContext2D): void {
    // Expanding impact rings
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

    // Curved scythe slash crescents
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

    // Thumb swipe trail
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

    drawParticles(ctx, this.particles);

    // Smooth frameless rounded floating damage numbers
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
  }
}
