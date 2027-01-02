import type { FieldEvent } from '../engine/types';
import {
  spawnButterflyCatch,
  spawnComboStep,
  spawnFrenzyStart,
  spawnLevelUp,
  spawnPrestige,
  spawnCloverFound,
  spawnWaveUnlock,
} from './effects/callouts';
import { drawEffects } from './effects/draw';
import { spawnBloom, spawnUnlockPlots, spawnWater, springReplant } from './effects/growth';
import { spawnHit, spawnReap } from './effects/harvest';
import { MAX_TRAIL, createEffectPools, pushCapped, type PlotSpring } from './effects/pools';
import type { SpawnView } from './effects/spawnTypes';
import { stepDriftingTexts, stepLifetimes, stepParticles } from './vfx';

const CUT_GRAVITY = 620;

/** Field effects: turns simulation events into springs, particles, rings and floating texts. */
export class TactileEffects {
  private readonly pools = createEffectPools();
  private shakeX = 0;
  private shakeY = 0;

  public get springs(): readonly PlotSpring[] {
    return this.pools.springs;
  }

  public setOnOrbArrive(fn: () => void): void {
    this.pools.onOrbArrive = fn;
  }

  public getShakeOffset(): { x: number; y: number } {
    return { x: this.shakeX, y: this.shakeY };
  }

  public addTrailPoint(
    x: number,
    y: number,
    mode: 'water' | 'scythe',
    hot: boolean,
    reduced: boolean,
  ): void {
    if (reduced) return;
    const prev = this.pools.trail[this.pools.trail.length - 1];
    if (prev && Math.hypot(x - prev.x, y - prev.y) < 5) return;
    pushCapped(
      this.pools.trail,
      { x, y, mode, hot, life: 0.19, maxLife: 0.19 },
      MAX_TRAIL,
    );
  }

  public pushEvents(events: FieldEvent[], view: SpawnView): void {
    for (const ev of events) {
      switch (ev.kind) {
        case 'water':
          spawnWater(this.pools, ev, view);
          break;
        case 'bloom':
          spawnBloom(this.pools, ev, view);
          break;
        case 'hit':
          spawnHit(this.pools, ev, view);
          break;
        case 'reap':
          spawnReap(this.pools, ev, view);
          spawnComboStep(this.pools, ev, view);
          break;
        case 'wave_unlock':
          spawnWaveUnlock(this.pools, ev, view);
          break;
        case 'level_up':
          spawnLevelUp(this.pools, ev, view);
          break;
        case 'prestige':
          spawnPrestige(this.pools, ev, view);
          break;
        case 'frenzy_start':
          spawnFrenzyStart(this.pools, view);
          break;
        case 'butterfly_catch':
          spawnButterflyCatch(this.pools, ev, view);
          break;
        case 'clover_found':
          spawnCloverFound(this.pools, ev, view);
          break;
        case 'replant':
          springReplant(this.pools, ev);
          break;
        case 'unlock_plots':
          spawnUnlockPlots(this.pools, ev, view);
          break;
      }
    }
  }

  public update(dt: number, actualHpRatios: number[], reduced: boolean): void {
    this.pools.hitstopRest = Math.max(0, this.pools.hitstopRest - dt);
    if (this.pools.hitstop > 0) {
      this.pools.hitstop = Math.max(0, this.pools.hitstop - dt);
      if (this.pools.hitstop > 0) {
        // Keep tiny shake jitter alive during micro-hitstop for crisp impact feel
        this.shakeX = (Math.random() - 0.5) * this.pools.shakeMag;
        this.shakeY = (Math.random() - 0.5) * this.pools.shakeMag;
        return;
      }
    }

    // Sub-stepped spring-damper physics (max 1/60s per step) so x3/x10/x25 speed boosts
    // NEVER destabilize scales or spin plants around!
    const stiffness = 210;
    const damping = 16;
    const springSteps = Math.max(1, Math.min(16, Math.ceil(dt / 0.016)));
    const sdt = dt / springSteps;

    for (let i = 0; i < this.pools.springs.length; i++) {
      const sp = this.pools.springs[i];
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
    if (this.pools.shakeMag > 0.1 && !reduced) {
      this.pools.shakeMag *= Math.pow(0.001, dt);
      this.shakeX = (Math.random() - 0.5) * this.pools.shakeMag * 2;
      this.shakeY = (Math.random() - 0.5) * this.pools.shakeMag * 2;
    } else {
      this.pools.shakeMag = 0;
      this.shakeX = 0;
      this.shakeY = 0;
    }

    stepParticles(this.pools.particles, dt);
    stepLifetimes(this.pools.rings, dt);
    stepLifetimes(this.pools.slashes, dt);
    stepLifetimes(this.pools.splashes, dt);
    for (const c of this.pools.cuts) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += CUT_GRAVITY * dt;
      c.rot += c.vrot * dt;
    }
    stepLifetimes(this.pools.cuts, dt);

    for (let i = this.pools.orbs.length - 1; i >= 0; i--) {
      const o = this.pools.orbs[i];
      o.t += dt / o.duration;
      if (o.t >= 1) {
        this.pools.orbs.splice(i, 1);
        this.pools.onOrbArrive?.();
      }
    }

    stepDriftingTexts(this.pools.texts, dt);

    // Gentle vertical repulsion between any remaining close floating texts
    for (let i = 0; i < this.pools.texts.length; i++) {
      const a = this.pools.texts[i];
      for (let j = i + 1; j < this.pools.texts.length; j++) {
        const b = this.pools.texts[j];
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

    stepLifetimes(this.pools.trail, dt);
  }

  public renderForeground(ctx: CanvasRenderingContext2D): void {
    drawEffects(ctx, this.pools);
  }
}
