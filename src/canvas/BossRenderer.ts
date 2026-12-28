import type { BossId } from '../engine/types';
import { drawBossHud, type BossHudView } from './boss/hud';
import { drawBossScenery } from './boss/scenery';
import { BossVfx, type BossHit } from './boss/vfx';
import { getBossSpriteCanvas, type BossPose } from './bossSprites';

export interface BossRenderSnapshot extends BossHudView {
  bossId: BossId;
  phase: 'idle' | 'fighting' | 'victory' | 'defeat';
  reducedMotion: boolean;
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

  private readonly vfx = new BossVfx();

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
    this.vfx.clear();
  }

  public addTrailPoint(x: number, y: number, reduced: boolean): void {
    if (reduced) return;
    this.vfx.addTrailPoint(x, y);
  }

  public triggerHit(hit: BossHit, reduced: boolean): void {
    const { x, crit } = hit;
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
      this.vfx.spawnHitBurst(hit);
    }

    this.vfx.spawnDamageNumber(hit);
  }

  public triggerVictoryBurst(reduced: boolean): void {
    this.scaleX = 1.4;
    this.scaleY = 0.6;
    this.flash = 1;
    if (reduced) return;
    this.shakeMag = 8;
    this.vfx.spawnVictoryBurst(this.bossCx, this.bossCy);
  }

  private step(snap: BossRenderSnapshot, actualHpRatio: number, dt: number): void {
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
          this.vfx.spawnRegenSpark(this.bossCx, this.bossCy, this.bossSize);
        }

        // Flying panic sweat drops when Marmotte drops below 35% HP!
        if (actualHpRatio <= 0.35) {
          this.panicSweatAcc += dt;
          if (this.panicSweatAcc >= 0.22) {
            this.panicSweatAcc = 0;
            this.vfx.spawnPanicSweat(this.bossCx, this.bossCy, this.bossSize);
          }
        }
      }

      // Animated burrow-dive escape when timer expires!
      if (snap.phase === 'defeat') {
        this.fleeProgress = Math.min(1, this.fleeProgress + dt * 2.1);
        if (!this.fleeDustSpawned && this.fleeProgress >= 0.45 && !snap.reducedMotion) {
          this.fleeDustSpawned = true;
          this.vfx.spawnFleeDust(this.bossCx, this.bossCy, this.bossSize);
        }
      } else {
        this.fleeProgress = 0;
        this.fleeDustSpawned = false;
      }

      this.vfx.step(dt);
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

    this.step(snap, actualHpRatio, dt);

    ctx.save();
    ctx.translate(this.shakeX, this.shakeY);

    // 1. Rich Neo-Pixel Art Clearing Scenery
    drawBossScenery(ctx, {
      width,
      height,
      elapsed: this.elapsed,
      bossCx: this.bossCx,
      bossCy: this.bossCy,
      bossSize: this.bossSize,
      bossId: snap.bossId,
      reduced: snap.reducedMotion,
    });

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

    // 3. Impact rings, slashes, swipe trail, particles and damage numbers
    this.vfx.draw(ctx);

    // Close camera-shake transform BEFORE drawing HUD bars so HP & Timer stay rock-solid!
    ctx.restore();

    drawBossHud(ctx, width, snap, actualHpRatio, this.delayedHpRatio, this.hpBarFlash);
  }
}
