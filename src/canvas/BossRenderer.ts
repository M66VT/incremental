import type { BossFight, BossFightEvent, Point } from '../engine/bossFight';
import { BOSS_FIGHTS, STUN_SECONDS } from '../engine/config/bossFights';
import { formatNumber } from '../engine/format';
import type { BossId, BossLessonId } from '../engine/types';
import { ARENA_TARGET_PX } from './aim';
import { ArenaCamera } from './boss/camera';
import { drawBossHud } from './boss/hud';
import { getArenaLayout, toArena, toScreen, type ArenaLayout } from './boss/layout';
import { drawLessonCard, drawPraiseCard } from './boss/lessonCard';
import { drawLessonHand, drawSpotlight, getLessonView, type LessonView } from './boss/lessons';
import { drawDizzyStars, drawGuard, drawMorsels, drawWeakPoints, drawZones } from './boss/mechanics';
import { drawBossScenery } from './boss/scenery';
import { BossVfx, type BossHit } from './boss/vfx';
import { getBossSpriteCanvas, type BossPose } from './bossSprites';
import { HeldTool } from './heldTool';

export interface BossRenderSnapshot {
  bossId: BossId;
  fight: BossFight;
  phase: 'idle' | 'fighting' | 'victory' | 'defeat';
  reducedMotion: boolean;
  lesson: BossLessonId | null;
  /** Real seconds left to congratulate the player after a lesson. */
  praiseLeft: number;
  /** Where the blade strikes, on the screen. */
  thumb: Point;
  /** How far above the thumb that is: 0 with a mouse. */
  lift: number;
  holding: boolean;
  /** Speed of the fight: under 1 during a lesson or a change of phase. */
  speed: number;
}

const PHASE_ZOOM = 1.22;
const CALLOUT_TOP = 196; // Under the card of a lesson
/** Dark edge, then white: seen on any background. */
const BLADE_MARK: readonly [string, number][] = [
  ['rgba(36, 14, 6, 0.8)', 5],
  ['#ffffff', 2.5],
];
const LESSON_FADE = 7;

const GOLD = ['#ffe14d', '#fff8d6', '#ff9b42'];
const ICE = ['#c9eeff', '#8fd6ff', '#ffffff'];
const LEAF = ['#8dff9e', '#43d466', '#e2ffe4'];
const VIOLET = ['#c79be0', '#7b3fa0', '#3a1650'];
const EMBER = ['#ff9b42', '#ff5a3c', '#ffe3b0'];

/** Boss arena: clearing, spring-loaded sprite, mechanics, effects and bars. */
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
  /** Coloured veil over the arena: new phase, Rupture or stun. */
  private veil = { color: '255, 255, 255', strength: 0 };

  private readonly vfx = new BossVfx();
  private layout: ArenaLayout = getArenaLayout(390, 700);
  private bossX = 0;
  private readonly camera = new ArenaCamera();
  private readonly tool = new HeldTool();
  /** Kept while it fades away. */
  private lesson: { id: BossLessonId; age: number; strength: number; view: LessonView } | null = null;

  public reset(): void {
    this.scaleX = 1;
    this.scaleY = 1;
    this.velX = 0;
    this.velY = 0;
    this.tilt = 0;
    this.tiltVel = 0;
    this.flash = 0;
    this.hpBarFlash = 0;
    this.delayedHpRatio = 1;
    this.shakeMag = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.hitstop = 0;
    this.panicSweatAcc = 0;
    this.fleeProgress = 0;
    this.fleeDustSpawned = false;
    this.veil.strength = 0;
    this.vfx.clear();
    this.camera.reset();
    this.lesson = null;
  }

  /** The world holds its breath for a few hundredths of a second after a heavy blow. */
  public get frozen(): boolean {
    return this.hitstop > 0;
  }

  /** Where the thumb is in the arena, in boss widths, whatever the camera does. */
  public locate(thumb: Point): Point {
    return toArena(this.layout, this.camera.unproject(thumb));
  }

  public addTrailPoint(x: number, y: number, reduced: boolean): void {
    if (reduced) return;
    const at = this.camera.unproject({ x, y });
    this.vfx.addTrailPoint(at.x, at.y);
  }

  /** Turns what happened in the fight into effects. `swipe` is the direction of the thumb. */
  public handleEvent(
    event: BossFightEvent,
    fight: BossFight,
    swipe: { dx: number; dy: number },
    reduced: boolean,
  ): void {
    const body = toScreen(this.layout, fight.body);
    const head = body.y - this.layout.unit * 0.62;
    switch (event.kind) {
      case 'strike': {
        this.tool.strike();
        const at = toScreen(this.layout, event);
        return this.triggerHit({ ...at, ...swipe, damage: event.damage, crit: event.crit, on: event.on }, reduced);
      }
      case 'weak_break':
        return this.impact(event, GOLD, 70, 16, 0.05, 6, reduced);
      case 'series_done':
        return this.callout('Parfait !', body.x, head, '#fff3a8');
      case 'decoy_break':
        this.callout('Raté !', ...this.above(event), '#d9a8f0');
        return this.impact(event, VIOLET, 56, 12, 0, 3, reduced);
      case 'zone_blow': {
        this.shake(5, reduced);
        const { shape } = event.zone;
        if (shape.kind !== 'circle') return;
        return this.impact(event.zone, EMBER, shape.radius * this.layout.unit, 14, 0, 5, reduced);
      }
      case 'stun':
        this.callout('Étourdi !', ...this.above(event), '#ffb3a0');
        this.setVeil('200, 24, 16', 0.45);
        return this.shake(11, reduced);
      case 'guard_up':
        return this.callout('Garde !', body.x, head, '#c9eeff');
      case 'guard_break':
        this.callout('Brisée !', body.x, head, '#c9eeff');
        return this.impact(fight.body, ICE, this.layout.unit * 0.7, 26, 0.07, 9, reduced);
      case 'morsel_caught':
        return this.impact(event, LEAF, 40, 10, 0, 0, reduced);
      case 'morsel_eaten':
        this.callout(`+${formatNumber(event.healed)} PV`, body.x, head, '#8dff9e', 1.6);
        this.setVeil('70, 220, 100', 0.3);
        this.scaleX = 1.16;
        return;
      case 'rupture':
        this.callout('RUPTURE !', body.x, head, '#ffe14d', 2);
        this.callout(`×${BOSS_FIGHTS[fight.bossId].rupture.multiplier}`, body.x, head + 34, '#fffbe0', 1.8);
        this.setVeil('255, 240, 170', 0.6);
        return this.impact(fight.body, GOLD, this.layout.unit * 0.95, 34, 0.12, 13, reduced);
      case 'phase':
        this.callout('Colère !', body.x, head, '#ff8a5c', 1.7);
        this.setVeil('255, 80, 30', 0.5);
        return this.impact(fight.body, EMBER, this.layout.unit, 28, 0.1, 12, reduced);
      case 'victory':
        return this.triggerVictoryBurst(body, reduced);
      case 'zone_warn':
      case 'rupture_end':
      case 'defeat':
        return;
    }
  }

  private above(at: { x: number; y: number }): [number, number] {
    const { x, y } = toScreen(this.layout, at);
    return [Math.max(60, Math.min(this.layout.cx * 2 - 60, x)), y - 66];
  }

  private callout(text: string, x: number, y: number, color: string, scale?: number): void {
    this.vfx.spawnCallout(text, x, Math.max(CALLOUT_TOP, y), color, scale);
  }

  private setVeil(color: string, strength: number): void {
    this.veil = { color, strength };
  }

  private shake(magnitude: number, reduced: boolean): void {
    if (!reduced) this.shakeMag = Math.max(this.shakeMag, magnitude);
  }

  /** Burst at a place of the arena, with its shake and its freeze. */
  private impact(
    at: { x: number; y: number },
    colors: readonly string[],
    radius: number,
    count: number,
    freeze: number,
    shake: number,
    reduced: boolean,
  ): void {
    if (reduced) return;
    const { x, y } = toScreen(this.layout, at);
    this.vfx.spawnBurst(x, y, colors, radius, count);
    this.hitstop = Math.max(this.hitstop, freeze);
    this.shake(shake, reduced);
  }

  private triggerHit(hit: BossHit, reduced: boolean): void {
    const strong = hit.crit || hit.on === 'weak' || hit.on === 'rupture';
    const side = hit.x >= this.bossX ? -1 : 1;
    this.vfx.spawnDamageNumber(hit);
    this.hpBarFlash = 1;
    if (hit.on === 'guard') {
      this.flash = 0.3;
      if (!reduced) this.vfx.spawnHitBurst(hit);
      return;
    }
    this.scaleX = strong ? 1.24 : 1.1;
    this.scaleY = strong ? 0.79 : 0.91;
    this.velX = strong ? -4.5 : -2;
    this.velY = strong ? 6.4 : 3;
    this.tilt = side * (strong ? 0.22 : 0.1);
    this.tiltVel = side * (strong ? 3.2 : 1.4);
    this.flash = strong ? 0.62 : 0.36;
    if (reduced) return;
    if (hit.crit) this.hitstop = Math.max(this.hitstop, 0.032);
    if (strong) this.shake(hit.crit ? 6.2 : 3.4, reduced);
    this.vfx.spawnHitBurst(hit);
  }

  private triggerVictoryBurst(body: { x: number; y: number }, reduced: boolean): void {
    this.scaleX = 1.4;
    this.scaleY = 0.6;
    this.flash = 1;
    if (reduced) return;
    this.shakeMag = 8;
    this.vfx.spawnVictoryBurst(body.x, body.y);
  }

  private step(snap: BossRenderSnapshot, actualHpRatio: number, dt: number): void {
    const { unit, cy } = this.layout;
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
      this.veil.strength = Math.max(0, this.veil.strength - dt * 1.6);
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

      if (snap.phase === 'fighting' && actualHpRatio > 0 && actualHpRatio < 1 && !snap.reducedMotion) {
        this.regenSparkAcc += dt;
        if (this.regenSparkAcc >= 0.24) {
          this.regenSparkAcc = 0;
          this.vfx.spawnRegenSpark(this.bossX, cy, unit);
        }

        if (actualHpRatio <= 0.35) {
          this.panicSweatAcc += dt;
          if (this.panicSweatAcc >= 0.22) {
            this.panicSweatAcc = 0;
            this.vfx.spawnPanicSweat(this.bossX, cy, unit);
          }
        }
      }

      // The boss gets away once the timer is over
      if (snap.phase === 'defeat') {
        this.fleeProgress = Math.min(1, this.fleeProgress + dt * 2.1);
        if (!this.fleeDustSpawned && this.fleeProgress >= 0.45 && !snap.reducedMotion) {
          this.fleeDustSpawned = true;
          this.vfx.spawnFleeDust(this.bossX, cy, unit);
        }
      } else {
        this.fleeProgress = 0;
        this.fleeDustSpawned = false;
      }

      this.vfx.step(dt);
    }
  }

  /** Follows the lesson under way and moves the camera. `dt` is real time: the lesson is not slowed. */
  private stepLesson(snap: BossRenderSnapshot, width: number, height: number, dt: number): void {
    const { fight, phase, reducedMotion } = snap;
    const id = phase === 'fighting' ? snap.lesson : null;
    const thumb = this.locate(snap.thumb);
    if (id) {
      const known = this.lesson?.id === id ? this.lesson : null;
      this.lesson = {
        id,
        age: known ? known.age + dt : 0,
        strength: Math.min(1, (known?.strength ?? 0) + dt * LESSON_FADE),
        view: getLessonView(id, fight, thumb),
      };
    } else if (this.lesson) {
      this.lesson.strength -= dt * LESSON_FADE;
      if (this.lesson.strength <= 0) this.lesson = null;
    }
    const beat = phase === 'fighting' && !id && snap.speed < 0.9;
    const zoom = reducedMotion ? 1 : id ? (this.lesson?.view.zoom ?? 1) : beat ? PHASE_ZOOM : 1;
    const focus = toScreen(this.layout, id && this.lesson ? this.lesson.view.focus : fight.body);
    this.camera.step(focus, zoom, width, height, dt);
  }

  /** `dt` is real time. */
  public render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    snap: BossRenderSnapshot,
    dt: number,
  ): void {
    const { fight, bossId, phase, reducedMotion: reduced } = snap;
    const slowed = dt * snap.speed;
    this.elapsed += slowed;
    this.layout = getArenaLayout(width, height, BOSS_FIGHTS[bossId].size);
    const { cx, cy, unit } = this.layout;
    this.bossX = toScreen(this.layout, fight.body).x;
    const hpRatio = Math.max(0, Math.min(1, fight.hp / fight.maxHp));
    const fighting = phase === 'fighting';

    this.step(snap, hpRatio, slowed);
    this.stepLesson(snap, width, height, dt);

    ctx.save();
    ctx.translate(this.shakeX, this.shakeY);
    this.camera.apply(ctx);
    drawBossScenery(ctx, {
      width,
      height,
      elapsed: this.elapsed,
      bossCx: cx,
      bossCy: cy,
      bossSize: unit,
      bossId,
      reduced,
    });
    if (phase !== 'victory' && this.fleeProgress < 0.98) this.drawBoss(ctx, snap, hpRatio);
    if (fighting) {
      if (this.lesson) drawSpotlight(ctx, this.lesson.view, this.layout, { width, height }, this.lesson.strength);
      if (fight.guard) drawGuard(ctx, fight.guard, this.bossX, cy, unit, reduced ? 0 : this.elapsed);
      drawZones(ctx, fight.zones, this.layout, { width, height });
      drawWeakPoints(ctx, fight, this.layout, this.elapsed, reduced);
      drawMorsels(ctx, fight.morsels, this.layout, reduced ? 0 : this.elapsed);
      if (fight.dazedLeft > 0) {
        drawDizzyStars(ctx, this.bossX, cy - unit * 0.52, unit * 0.34, reduced ? 0 : this.elapsed, '#ffe14d');
      }
    }
    this.vfx.draw(ctx);
    if (fighting && snap.lesson && this.lesson) {
      drawLessonHand(ctx, this.lesson.view, this.layout, this.lesson.age, reduced, snap.lift, this.tool);
    }
    ctx.restore();

    if (this.veil.strength > 0) {
      ctx.fillStyle = `rgba(${this.veil.color}, ${this.veil.strength * (reduced ? 0.4 : 0.7)})`;
      ctx.fillRect(0, 0, width, height);
    }
    if (fighting && snap.lift > 0 && snap.holding) this.drawBlade(ctx, snap.thumb, slowed, reduced);
    drawBossHud(ctx, width, fight, this.delayedHpRatio, this.hpBarFlash, this.elapsed);
    if (fighting && snap.praiseLeft > 0) drawPraiseCard(ctx, width, snap.praiseLeft, reduced);
    else if (fighting && this.lesson) drawLessonCard(ctx, { ...this.lesson, fight, width, reduced });
  }

  /** The blade above the thumb, and the exact point it strikes: what must leave the danger zones. */
  private drawBlade(ctx: CanvasRenderingContext2D, at: Point, dt: number, reduced: boolean): void {
    for (const [color, width] of BLADE_MARK) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(at.x, at.y, 9, 0, Math.PI * 2);
      ctx.stroke();
    }
    this.tool.updateAndDraw(ctx, at, 'scythe', ARENA_TARGET_PX, dt, reduced);
  }

  /** A stunned thumb: dark vignette, stars turning around it and the time left. */
  public drawStun(ctx: CanvasRenderingContext2D, x: number, y: number, stunLeft: number, reduced: boolean): void {
    if (stunLeft <= 0) return;
    ctx.save();
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(40, 10, 6, 0.7)';
    ctx.beginPath();
    ctx.arc(x, y, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#ff7a5c';
    ctx.beginPath();
    ctx.arc(x, y, 46, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * stunLeft) / STUN_SECONDS);
    ctx.stroke();
    ctx.restore();
    drawDizzyStars(ctx, x, y - 52, 34, reduced ? 0 : this.elapsed, '#ffd0c0');
  }

  private getPose(snap: BossRenderSnapshot, hpRatio: number): BossPose {
    if (snap.phase === 'fighting') {
      return snap.fight.dazedLeft > 0 || hpRatio <= 0.35 ? 'panic' : 'normal';
    }
    const nibbles = Math.sin(this.elapsed * 2.1) > 0.35 && Math.sin(this.elapsed * 14) > 0;
    return snap.phase === 'idle' && nibbles && !snap.reducedMotion ? 'nibble' : 'normal';
  }

  private drawBoss(ctx: CanvasRenderingContext2D, snap: BossRenderSnapshot, hpRatio: number): void {
    const { bossId, fight, phase, reducedMotion: reduced } = snap;
    const { cy, unit } = this.layout;
    const pose = this.getPose(snap, hpRatio);
    const dazed = phase === 'fighting' && fight.dazedLeft > 0;
    const panicking = pose === 'panic' && !dazed;
    const jitter = panicking && !reduced ? Math.sin(this.elapsed * 42) * 2.2 : 0;
    const pace = phase !== 'fighting' ? 3.2 : dazed ? 2 : panicking ? 14 : 7;
    const bob = reduced ? 0 : Math.sin(this.elapsed * pace) * (phase === 'fighting' ? 3 : 2.2);

    const ft = this.fleeProgress;
    const flee = ft * ft * (3 - 2 * ft);
    const fleeScale = 1 - flee * 0.78;

    // The shadow stays on the ground: it neither tilts nor flashes
    ctx.save();
    ctx.globalAlpha = (1 - Math.max(0, (ft - 0.45) / 0.55)) * 0.42;
    ctx.fillStyle = '#241106';
    ctx.beginPath();
    ctx.ellipse(
      this.bossX - flee * 24,
      cy + unit * 0.33,
      unit * 0.31 * fleeScale * (2 - this.scaleY) * 0.52 + unit * 0.14 * fleeScale,
      unit * 0.075 * fleeScale,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 1 - Math.max(0, (ft - 0.55) / 0.45);
    ctx.translate(this.bossX + jitter - flee * 24, cy + unit * 0.36 + bob + flee * 16);
    const daze = dazed && !reduced ? Math.sin(this.elapsed * 3) * 0.12 : 0;
    ctx.rotate(this.tilt + daze - flee * 0.85);
    ctx.scale(this.scaleX * fleeScale, this.scaleY * fleeScale);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(getBossSpriteCanvas(bossId, false, pose), -unit / 2, -unit * 0.88, unit, unit);
    if (this.flash > 0.04) {
      ctx.globalAlpha = Math.min(reduced ? 0.35 : 0.8, this.flash);
      ctx.drawImage(getBossSpriteCanvas(bossId, true, pose), -unit / 2, -unit * 0.88, unit, unit);
    }
    ctx.restore();
  }
}
