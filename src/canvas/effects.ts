import { CROPS, PLOT_COUNT, getWaveConfig } from '../engine/config';
import type { CropId, FieldEvent } from '../engine/types';
import { getSprite } from './sprites';

export interface PlotSpring {
  scaleX: number;
  scaleY: number;
  velX: number;
  velY: number;
  tilt: number;
  tiltVel: number;
  flash: number; // 0..1 white/gold impact flash
  delayedHpRatio: number; // smoothly trails behind actual hp ratio
}

interface Particle {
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

interface RippleRing {
  x: number;
  y: number;
  maxRadius: number;
  color: string;
  lineWidth: number;
  life: number;
  maxLife: number;
}

interface SlashArc {
  x: number;
  y: number;
  angle: number;
  radius: number;
  crit: boolean;
  golden: boolean;
  life: number;
  maxLife: number;
}

interface SplashArc {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  life: number;
  maxLife: number;
}

interface WheatOrb {
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  tx: number;
  ty: number;
  t: number;
  duration: number;
  color: string;
  size: number;
}

type FloatingTextKind = 'damage' | 'crit' | 'harvest' | 'callout';

interface FloatingText {
  kind: FloatingTextKind;
  crop?: CropId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  drag: number; // smooth exponential deceleration (no jerky bounce)
  text: string;
  color: string;
  glowColor?: string;
  scale: number;
  life: number;
  maxLife: number;
}

interface TrailNode {
  x: number;
  y: number;
  mode: 'water' | 'scythe';
  hot: boolean;
  life: number;
  maxLife: number;
}

const MAX_PARTICLES = 260;
const MAX_RINGS = 32;
const MAX_SLASHES = 28;
const MAX_SPLASHES = 24;
const MAX_ORBS = 44;
const MAX_TEXTS = 40;
const MAX_TRAIL = 20;

function pushCapped<T>(arr: T[], item: T, cap: number): void {
  arr.push(item);
  if (arr.length > cap) arr.shift();
}

export class TactileEffects {
  public readonly springs: PlotSpring[] = Array.from({ length: PLOT_COUNT }, () => ({
    scaleX: 1,
    scaleY: 1,
    velX: 0,
    velY: 0,
    tilt: 0,
    tiltVel: 0,
    flash: 0,
    delayedHpRatio: 1,
  }));

  private particles: Particle[] = [];
  private rings: RippleRing[] = [];
  private slashes: SlashArc[] = [];
  private splashes: SplashArc[] = [];
  private orbs: WheatOrb[] = [];
  private texts: FloatingText[] = [];
  private trail: TrailNode[] = [];

  private shakeMag = 0;
  private shakeX = 0;
  private shakeY = 0;
  private hitstop = 0;

  public onOrbArrive?: () => void;

  public getShakeOffset(): { x: number; y: number } {
    return { x: this.shakeX, y: this.shakeY };
  }

  private pushFloatingText(item: FloatingText): void {
    // Anti-overlap fan-out: nudge away from any nearby active text so numbers never stack!
    let { x, y } = item;
    for (let pass = 0; pass < 4; pass++) {
      const clash = this.texts.find(
        (other) => Math.abs(other.x - x) < 34 && Math.abs(other.y - y) < 18,
      );
      if (!clash) break;
      y -= 17;
      x += pass % 2 === 0 ? 12 : -14;
    }
    item.x = x;
    item.y = y;
    pushCapped(this.texts, item, MAX_TEXTS);
  }

  public addTrailPoint(
    x: number,
    y: number,
    mode: 'water' | 'scythe',
    hot: boolean,
    reduced: boolean,
  ): void {
    if (reduced) return;
    const prev = this.trail[this.trail.length - 1];
    if (prev && Math.hypot(x - prev.x, y - prev.y) < 5) return;
    pushCapped(
      this.trail,
      { x, y, mode, hot, life: 0.19, maxLife: 0.19 },
      MAX_TRAIL,
    );
  }

  public pushEvents(
    events: FieldEvent[],
    getCenter: (idx: number) => { cx: number; cy: number },
    tileSize: number,
    reduced: boolean,
    pointerPos: { x: number; y: number } | null = null,
  ): void {
    for (const ev of events) {
      if (ev.kind === 'water') {
        const { cx, cy } = getCenter(ev.tileIndex);
        const sp = this.springs[ev.tileIndex];
        // Joyful buoyant upward stretch when watered (clamped so accelerated bursts never stack!)
        sp.velX = Math.max(-7, sp.velX - 4.2);
        sp.velY = Math.min(8.5, sp.velY + 5.4);
        if (!reduced) {
          pushCapped(
            this.rings,
            {
              x: cx,
              y: cy + tileSize * 0.15,
              maxRadius: tileSize * (ev.splash ? 0.36 : 0.5),
              color: '#73e4ff',
              lineWidth: ev.splash ? 2 : 2.8,
              life: 0.34,
              maxLife: 0.34,
            },
            MAX_RINGS,
          );
          const count = ev.splash ? 4 : 8;
          for (let i = 0; i < count; i++) {
            const ang = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
            const spd = 45 + Math.random() * 65;
            pushCapped(
              this.particles,
              {
                x: cx + (Math.random() - 0.5) * tileSize * 0.35,
                y: cy + tileSize * 0.1,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 20,
                rot: 0,
                vrot: 0,
                w: 3.5,
                h: 4.5,
                color: i % 2 === 0 ? '#69dcff' : '#d6f7ff',
                life: 0.38 + Math.random() * 0.14,
                maxLife: 0.5,
                gravity: 270,
              },
              MAX_PARTICLES,
            );
          }
        }
      } else if (ev.kind === 'bloom') {
        const { cx, cy } = getCenter(ev.tileIndex);
        const sp = this.springs[ev.tileIndex];
        sp.scaleX = 1.32;
        sp.scaleY = 0.72;
        sp.velX = -3.5;
        sp.velY = 9.5;
        sp.flash = 0.75;
        sp.delayedHpRatio = 1;

        const cropCfg = CROPS[ev.crop];
        const isApple = ev.crop === 'apple';
        const isGiant = ev.giant;
        if (isGiant) {
          sp.scaleX = 1.46;
          sp.scaleY = 0.64;
          sp.velY = 12;
        }
        if (!reduced) {
          pushCapped(
            this.rings,
            {
              x: cx,
              y: cy,
              maxRadius: tileSize * (isGiant ? 0.95 : isApple ? 0.78 : 0.65),
              color: isGiant ? '#7ef268' : isApple ? '#ff8573' : '#aef788',
              lineWidth: isGiant ? 3.8 : isApple ? 3 : 2.5,
              life: isGiant ? 0.52 : 0.45,
              maxLife: isGiant ? 0.52 : 0.45,
            },
            MAX_RINGS,
          );
          const count = isGiant ? 18 : isApple ? 13 : 10;
          for (let i = 0; i < count; i++) {
            const ang = (Math.PI * 2 * i) / count + Math.random() * 0.2;
            const spd = (isGiant ? 64 : 48) + Math.random() * 68;
            pushCapped(
              this.particles,
              {
                x: cx,
                y: cy,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 26,
                rot: Math.random() * Math.PI,
                vrot: (Math.random() - 0.5) * 9,
                w: isGiant ? 5 : 4,
                h: isGiant ? 4 : 3.5,
                color:
                  isGiant && i % 3 === 0
                    ? '#7be35b'
                    : cropCfg.particleColors[i % cropCfg.particleColors.length],
                life: isGiant ? 0.6 : 0.52,
                maxLife: isGiant ? 0.6 : 0.52,
                gravity: 120,
              },
              MAX_PARTICLES,
            );
          }

          for (const nIdx of ev.splashedNeighbors) {
            const target = getCenter(nIdx);
            pushCapped(
              this.splashes,
              { x0: cx, y0: cy, x1: target.cx, y1: target.cy, life: 0.32, maxLife: 0.32 },
              MAX_SPLASHES,
            );
          }
        }
      } else if (ev.kind === 'hit') {
        const { cx, cy } = getCenter(ev.tileIndex);
        const sp = this.springs[ev.tileIndex];
        // Directional recoil & spring squash
        sp.scaleX = ev.crit ? 1.32 : 1.18;
        sp.scaleY = ev.crit ? 0.72 : 0.84;
        sp.tilt = ev.dx * (ev.crit ? 0.42 : 0.25);
        sp.tiltVel = ev.dx * (ev.crit ? 4.5 : 2.5);
        sp.flash = ev.crit ? 1.0 : 0.72;

        if (ev.crit && !reduced) {
          this.hitstop = Math.max(this.hitstop, 0.028);
          this.shakeMag = Math.max(this.shakeMag, 4.2);
        } else if (!reduced) {
          this.shakeMag = Math.max(this.shakeMag, 1.4);
        }

        if (!reduced) {
          const angle = Math.atan2(ev.dy, ev.dx);
          pushCapped(
            this.slashes,
            {
              x: cx,
              y: cy,
              angle,
              radius: tileSize * (ev.crit ? 0.66 : 0.52),
              crit: ev.crit,
              golden: ev.combo >= 4,
              life: ev.crit ? 0.22 : 0.16,
              maxLife: ev.crit ? 0.22 : 0.16,
            },
            MAX_SLASHES,
          );

          // Sliced bits colored by crop (golden straw for Wheat, ember-red & leaf for Apple!)
          const cropCfg = CROPS[ev.crop];
          const strawCount = ev.crit ? 12 : 6;
          for (let i = 0; i < strawCount; i++) {
            const spread = (Math.random() - 0.5) * 1.1;
            const ang = angle + spread;
            const spd = (ev.crit ? 105 : 68) + Math.random() * 80;
            pushCapped(
              this.particles,
              {
                x: cx + (Math.random() - 0.5) * tileSize * 0.25,
                y: cy + (Math.random() - 0.5) * tileSize * 0.25,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 45,
                rot: Math.random() * Math.PI,
                vrot: (Math.random() - 0.5) * 16,
                w: ev.crit ? 6 : 5,
                h: 2.5,
                color: cropCfg.particleColors[i % cropCfg.particleColors.length],
                life: 0.42 + Math.random() * 0.2,
                maxLife: 0.62,
                gravity: 310,
              },
              MAX_PARTICLES,
            );
          }
        }

        // Anchor damage numbers directly at the click/finger impact point (clamped inside the tile)
        // so they sit naturally under the blade while Harvest gains rise from the top edge!
        const half = tileSize * 0.42;
        const clickX = pointerPos
          ? Math.max(cx - half, Math.min(cx + half, pointerPos.x))
          : cx + (ev.dx >= 0 ? 1 : -1) * (tileSize * 0.16);
        const clickY = pointerPos
          ? Math.max(cy - half * 0.4, Math.min(cy + half, pointerPos.y))
          : cy + tileSize * 0.14;

        // Show normal damage only on non-lethal hits; ALWAYS show big crimson Crit right at click!
        if (ev.hpRatio > 0 || ev.crit) {
          const sideSign = ev.dx >= 0 ? 1 : -1;
          const dmgText = Number.isInteger(ev.damage)
            ? String(ev.damage)
            : ev.damage.toFixed(1).replace('.', ',');
          this.pushFloatingText({
            kind: ev.crit ? 'crit' : 'damage',
            x: clickX,
            y: clickY,
            vx: ev.dx * (ev.crit ? 26 : 22) + sideSign * (ev.crit ? 10 : 8),
            vy: ev.crit ? -28 : -16,
            drag: 3.8,
            text: ev.crit ? `-${dmgText}!` : `-${dmgText}`,
            color: ev.crit ? '#ff332b' : '#ff9c8a',
            glowColor: ev.crit ? 'rgba(255, 36, 28, 0.72)' : undefined,
            scale: ev.crit ? 1.32 : 0.86,
            life: ev.crit ? 0.62 : 0.38,
            maxLife: ev.crit ? 0.62 : 0.38,
          });
        }
      } else if (ev.kind === 'reap') {
        const { cx, cy } = getCenter(ev.tileIndex);
        const sp = this.springs[ev.tileIndex];
        sp.scaleX = 1.25;
        sp.scaleY = 0.65;
        sp.flash = 0.9;
        sp.delayedHpRatio = 0;

        const cropCfg = CROPS[ev.crop];
        const isApple = ev.crop === 'apple';
        const isGiant = ev.giant;
        if (!reduced) {
          this.shakeMag = Math.max(this.shakeMag, isGiant ? 4.8 : isApple ? 4.2 : 2.6);
          if (isApple || isGiant) this.hitstop = Math.max(this.hitstop, 0.03);

          pushCapped(
            this.rings,
            {
              x: cx,
              y: cy,
              maxRadius: tileSize * (isGiant ? 1.05 : isApple ? 0.9 : 0.72),
              color: isGiant ? '#9af788' : isApple ? '#ff8e75' : '#fff0b3',
              lineWidth: isGiant ? 3.8 : isApple ? 3.2 : 2.6,
              life: isGiant ? 0.48 : 0.42,
              maxLife: isGiant ? 0.48 : 0.42,
            },
            MAX_RINGS,
          );

          const burstCount = isGiant ? 22 : isApple ? 16 : 12;
          for (let i = 0; i < burstCount; i++) {
            const ang = (Math.PI * 2 * i) / burstCount + Math.random() * 0.3;
            const spd = (isGiant ? 95 : isApple ? 82 : 65) + Math.random() * 88;
            pushCapped(
              this.particles,
              {
                x: cx,
                y: cy,
                vx: Math.cos(ang) * spd + ev.dx * 40,
                vy: Math.sin(ang) * spd - (isGiant ? 70 : 55),
                rot: Math.random() * Math.PI,
                vrot: (Math.random() - 0.5) * 18,
                w: isGiant ? 7.5 : 6,
                h: isGiant ? 3.5 : 3,
                color:
                  isGiant && i % 4 === 0
                    ? '#7be35b'
                    : cropCfg.particleColors[i % cropCfg.particleColors.length],
                life: 0.55 + Math.random() * 0.25,
                maxLife: 0.8,
                gravity: 280,
              },
              MAX_PARTICLES,
            );
          }

          const orbCount = isGiant ? 3 : isApple ? 2 : ev.combo >= 4 ? 2 : 1;
          for (let i = 0; i < orbCount; i++) {
            pushCapped(
              this.orbs,
              {
                x0: cx + (Math.random() - 0.5) * 16,
                y0: cy + (Math.random() - 0.5) * 10,
                cx: cx + (Math.random() - 0.5) * 110,
                cy: Math.max(24, cy - 70 - Math.random() * 55),
                tx: isApple ? 120 : 48,
                ty: 14,
                t: 0,
                duration: 0.48 + i * 0.07,
                color: cropCfg.orbColor,
                size: isGiant ? 6.5 : isApple ? 6 : 5,
              },
              MAX_ORBS,
            );
          }
        } else {
          this.onOrbArrive?.();
        }

        // Harvest quantity rises smoothly right from the TOP edge of the tile (larger on Giant!)
        this.pushFloatingText({
          kind: 'harvest',
          crop: ev.crop,
          x: cx,
          y: cy - tileSize * (isGiant ? 0.72 : 0.6),
          vx: 0,
          vy: isGiant ? -68 : -60,
          drag: 2.7,
          text: `+${ev.amount}`,
          color: cropCfg.textColor,
          glowColor: cropCfg.glowColor,
          scale: isGiant ? 1.28 : isApple ? 1.12 : 1.04,
          life: isGiant ? 1.05 : 0.92,
          maxLife: isGiant ? 1.05 : 0.92,
        });
      } else if (ev.kind === 'wave_unlock') {
        const { cx, cy } = getCenter(12); // Center of the 5x5 courtyard
        const wCfg = getWaveConfig(ev.wave);
        if (!reduced) {
          pushCapped(
            this.rings,
            {
              x: cx,
              y: cy,
              maxRadius: tileSize * 2.6,
              color: wCfg.appleChance > 0 ? '#ff9c66' : '#ffe066',
              lineWidth: 4,
              life: 0.72,
              maxLife: 0.72,
            },
            MAX_RINGS,
          );
        }
        this.pushFloatingText({
          kind: 'callout',
          x: cx,
          y: cy - tileSize * 0.4,
          vx: 0,
          vy: -26,
          drag: 2.2,
          text:
            ev.wave === 8
              ? 'Lisière du Verger — Vague 8 !'
              : ev.wave === 10
                ? 'Porte du Verger — Vague 10 !'
                : `Vague ${ev.wave} débloquée !`,
          color: wCfg.appleChance > 0 ? '#ffd0a6' : '#fff3a8',
          glowColor: 'rgba(255, 198, 72, 0.55)',
          scale: 1.12,
          life: 1.45,
          maxLife: 1.45,
        });
      } else if (ev.kind === 'level_up') {
        const { cx, cy } = getCenter(12);
        const isMilestone = ev.level % 5 === 0;
        if (!reduced && isMilestone) {
          pushCapped(
            this.rings,
            {
              x: cx,
              y: cy,
              maxRadius: tileSize * 2.1,
              color: '#c99cff',
              lineWidth: 3.5,
              life: 0.62,
              maxLife: 0.62,
            },
            MAX_RINGS,
          );
        }
        this.pushFloatingText({
          kind: 'callout',
          x: cx,
          y: cy - tileSize * 0.8,
          vx: 0,
          vy: -30,
          drag: 2.4,
          text: isMilestone ? `Niveau ${ev.level} — Établi débloqué !` : `Niveau ${ev.level} !`,
          color: isMilestone ? '#f0d6ff' : '#fff3b8',
          glowColor: isMilestone ? 'rgba(176, 112, 255, 0.65)' : 'rgba(255, 212, 84, 0.5)',
          scale: isMilestone ? 1.12 : 0.98,
          life: isMilestone ? 1.35 : 0.95,
          maxLife: isMilestone ? 1.35 : 0.95,
        });
      } else if (ev.kind === 'replant') {
        const sp = this.springs[ev.tileIndex];
        sp.scaleX = 0.65;
        sp.scaleY = 1.3;
        sp.delayedHpRatio = 1;
      } else if (ev.kind === 'unlock_plots') {
        for (const idx of ev.indices) {
          const { cx, cy } = getCenter(idx);
          const sp = this.springs[idx];
          sp.scaleX = 1.35;
          sp.scaleY = 0.7;
          sp.flash = 0.85;
          if (!reduced) {
            pushCapped(
              this.rings,
              {
                x: cx,
                y: cy,
                maxRadius: tileSize * 0.85,
                color: '#9cf578',
                lineWidth: 3,
                life: 0.5,
                maxLife: 0.5,
              },
              MAX_RINGS,
            );
          }
        }
      }
    }
  }

  public update(dt: number, actualHpRatios: number[], reduced: boolean): void {
    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
      if (this.hitstop > 0) {
        // Keep tiny shake jitter alive during micro-hitstop for crisp impact feel
        this.shakeX = (Math.random() - 0.5) * this.shakeMag;
        this.shakeY = (Math.random() - 0.5) * this.shakeMag;
        return;
      }
    }

    // Sub-stepped spring-damper physics (max 1/60s per step) so x3/x10/x25 speed boosts
    // NEVER destabilize scales or spin plants around!
    const stiffness = 210;
    const damping = 16;
    const springSteps = Math.max(1, Math.min(16, Math.ceil(dt / 0.016)));
    const sdt = dt / springSteps;

    for (let i = 0; i < this.springs.length; i++) {
      const sp = this.springs[i];
      for (let s = 0; s < springSteps; s++) {
        const ax = (1 - sp.scaleX) * stiffness - sp.velX * damping;
        const ay = (1 - sp.scaleY) * stiffness - sp.velY * damping;
        sp.velX = Math.max(-10, Math.min(10, sp.velX + ax * sdt));
        sp.velY = Math.max(-10, Math.min(10, sp.velY + ay * sdt));
        sp.scaleX = Math.max(0.62, Math.min(1.42, sp.scaleX + sp.velX * sdt));
        sp.scaleY = Math.max(0.62, Math.min(1.42, sp.scaleY + sp.velY * sdt));

        const at = (0 - sp.tilt) * 180 - sp.tiltVel * 14;
        sp.tiltVel = Math.max(-9, Math.min(9, sp.tiltVel + at * sdt));
        sp.tilt = Math.max(-0.45, Math.min(0.45, sp.tilt + sp.tiltVel * sdt));
      }

      if (sp.flash > 0) sp.flash = Math.max(0, sp.flash - dt * 5.8);

      const targetHp = actualHpRatios[i] ?? 1;
      if (targetHp > sp.delayedHpRatio) {
        sp.delayedHpRatio = targetHp;
      } else {
        sp.delayedHpRatio += (targetHp - sp.delayedHpRatio) * Math.min(1, dt * 7.5);
      }
    }

    // Camera shake decay
    if (this.shakeMag > 0.1 && !reduced) {
      this.shakeMag *= Math.pow(0.001, dt);
      this.shakeX = (Math.random() - 0.5) * this.shakeMag * 2;
      this.shakeY = (Math.random() - 0.5) * this.shakeMag * 2;
    } else {
      this.shakeMag = 0;
      this.shakeX = 0;
      this.shakeY = 0;
    }

    // Update particles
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

    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life -= dt;
      if (this.rings[i].life <= 0) this.rings.splice(i, 1);
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }

    for (let i = this.splashes.length - 1; i >= 0; i--) {
      this.splashes[i].life -= dt;
      if (this.splashes[i].life <= 0) this.splashes.splice(i, 1);
    }

    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      o.t += dt / o.duration;
      if (o.t >= 1) {
        this.orbs.splice(i, 1);
        this.onOrbArrive?.();
      }
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.texts.splice(i, 1);
        continue;
      }
      // Smooth silky ease-out deceleration (no abrupt fall or pixel jitter)
      const damp = Math.exp(-t.drag * dt);
      t.vx *= damp;
      t.vy *= damp;
      t.x += t.vx * dt;
      t.y += t.vy * dt;
    }

    // Gentle vertical repulsion between any remaining close floating texts
    for (let i = 0; i < this.texts.length; i++) {
      const a = this.texts[i];
      for (let j = i + 1; j < this.texts.length; j++) {
        const b = this.texts[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        if (Math.abs(dx) < 30 && Math.abs(dy) < 16) {
          const push = (16 - Math.abs(dy)) * dt * 5.5;
          if (dy >= 0) {
            a.y -= push;
            b.y += push * 0.4;
          } else {
            b.y -= push;
            a.y += push * 0.4;
          }
        }
      }
    }

    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].life -= dt;
      if (this.trail[i].life <= 0) this.trail.splice(i, 1);
    }
  }

  public renderForeground(ctx: CanvasRenderingContext2D): void {
    // 1. Expanding ripple rings (water / bloom / reap)
    for (const r of this.rings) {
      const p = 1 - r.life / r.maxLife;
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth * (1 - p * 0.5);
      ctx.beginPath();
      ctx.arc(r.x, r.y, Math.max(2, r.maxRadius * (0.25 + p * 0.75)), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Domino bloom water-splash arcs jumping to neighboring tiles
    for (const s of this.splashes) {
      const p = 1 - s.life / s.maxLife;
      const midX = (s.x0 + s.x1) * 0.5;
      const midY = (s.y0 + s.y1) * 0.5 - 20;
      const inv = 1 - p;
      const bx = inv * inv * s.x0 + 2 * inv * p * midX + p * p * s.x1;
      const by = inv * inv * s.y0 + 2 * inv * p * midY + p * p * s.y1;
      ctx.save();
      ctx.globalAlpha = 1 - p * 0.5;
      ctx.strokeStyle = 'rgba(115, 228, 255, 0.7)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(s.x0, s.y0);
      ctx.quadraticCurveTo(midX, midY, bx, by);
      ctx.stroke();
      ctx.fillStyle = '#e0fbff';
      ctx.beginPath();
      ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Curved glowing scythe slash arcs
    for (const sl of this.slashes) {
      const p = 1 - sl.life / sl.maxLife;
      ctx.save();
      ctx.translate(sl.x, sl.y);
      ctx.rotate(sl.angle);
      ctx.globalAlpha = Math.max(0, 1 - p);
      // Outer metallic/golden crescent
      ctx.strokeStyle = sl.crit ? '#ffe14d' : sl.golden ? '#ffd266' : '#e8f4fc';
      ctx.lineWidth = (sl.crit ? 7.5 : 5) * (1 - p * 0.55);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, sl.radius * (0.78 + p * 0.28), -0.95, 0.95);
      ctx.stroke();
      // Inner hot white core edge
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = (sl.crit ? 3 : 2) * (1 - p * 0.6);
      ctx.beginPath();
      ctx.arc(0, 0, sl.radius * (0.82 + p * 0.25), -0.75, 0.75);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Dynamic thumb sweep ribbon (water stream vs scythe gleam!)
    if (this.trail.length >= 2) {
      for (let i = 1; i < this.trail.length; i++) {
        const a = this.trail[i - 1];
        const b = this.trail[i];
        const alpha = (b.life / b.maxLife) * 0.72;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle =
          b.mode === 'water' ? '#70e4ff' : b.hot ? '#ffe055' : '#f2f8ff';
        ctx.lineWidth = (b.mode === 'water' ? 6 : b.hot ? 7 : 5) * (b.life / b.maxLife);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 5. Physical rotating particles (water drops, straw, golden chaff)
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

    // 6. Magnetic golden wheat orbs flying to the HUD
    for (const o of this.orbs) {
      const t = Math.min(1, o.t);
      const ease = t * t * (3 - 2 * t);
      const inv = 1 - ease;
      const x = inv * inv * o.x0 + 2 * inv * ease * o.cx + ease * ease * o.tx;
      const y = inv * inv * o.y0 + 2 * inv * ease * o.cy + ease * ease * o.ty;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 224, 92, 0.35)';
      ctx.beginPath();
      ctx.arc(x, y, o.size * 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3b2108';
      ctx.fillRect(x - o.size / 2 - 1, y - o.size / 2 - 1, o.size + 2, o.size + 2);
      ctx.fillStyle = o.color;
      ctx.fillRect(x - o.size / 2, y - o.size / 2, o.size, o.size);
      ctx.fillStyle = '#fffce0';
      ctx.fillRect(x - o.size / 2, y - o.size / 2, 2, 2);
      ctx.restore();
    }

    // 7. Smooth, frameless rounded floating texts (sub-pixel silky glide + rounded warm stroke)
    for (const t of this.texts) {
      const p = 1 - t.life / t.maxLife;
      // Soft elastic pop-in during first 14%, then serene glide & smooth fade on final 35%
      const pop =
        p < 0.14
          ? 0.72 + Math.sin((p / 0.14) * (Math.PI * 0.5)) * 0.36
          : 1.08 - (p - 0.14) * 0.12;
      const alpha = p > 0.65 ? Math.max(0, 1 - (p - 0.65) / 0.35) : 1;

      ctx.save();
      ctx.globalAlpha = alpha * alpha * (3 - 2 * alpha); // smoothstep fade!
      ctx.translate(t.x, t.y);
      ctx.scale(t.scale * pop, t.scale * pop);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.textBaseline = 'middle';

      if (t.glowColor) {
        ctx.shadowColor = t.glowColor;
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 1;
      } else {
        ctx.shadowColor = 'rgba(26, 12, 4, 0.35)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetY = 1.5;
      }

      if (t.kind === 'harvest') {
        ctx.font = '800 14px "SF Pro Rounded", "Nunito", ui-rounded, system-ui, sans-serif';
        const textW = ctx.measureText(t.text).width;
        const iconSize = 14;
        const gap = 3;
        const totalW = iconSize + gap + textW;
        const leftX = -totalW / 2;

        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          getSprite(t.crop === 'apple' ? 'apple' : 'wheat'),
          leftX,
          -iconSize / 2 - 0.5,
          iconSize,
          iconSize,
        );

        ctx.textAlign = 'left';
        ctx.lineWidth = 3.4;
        ctx.strokeStyle = 'rgba(48, 25, 10, 0.88)';
        ctx.strokeText(t.text, leftX + iconSize + gap, 0);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, leftX + iconSize + gap, 0);
      } else if (t.kind === 'callout') {
        ctx.font = '800 12px "SF Pro Rounded", "Nunito", ui-rounded, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = 'rgba(42, 22, 8, 0.85)';
        ctx.strokeText(t.text, 0, 0);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, 0, 0);
      } else if (t.kind === 'crit') {
        ctx.font = '900 18px "SF Pro Rounded", "Nunito", ui-rounded, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4.4;
        ctx.strokeStyle = 'rgba(62, 6, 6, 0.94)';
        ctx.strokeText(t.text, 0, 0);
        ctx.fillStyle = '#ff2929';
        ctx.fillText(t.text, 0, 0.6);
        ctx.fillStyle = '#ff7b54';
        ctx.fillText(t.text, 0, -0.8);
      } else {
        ctx.font = '700 11px "SF Pro Rounded", "Nunito", ui-rounded, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = 'rgba(46, 14, 10, 0.78)';
        ctx.strokeText(t.text, 0, 0);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, 0, 0);
      }

      ctx.restore();
    }
  }
}
