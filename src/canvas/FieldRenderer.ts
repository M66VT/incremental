import { BEE_ORDER, GRID_SIZE, getWaveConfig, getWaveCropShare } from '../engine/config';
import { getScytheSweepRadiusPx, isItemActive } from '../engine/simulation';
import type { ButterflyState, FieldEvent, GameState } from '../engine/types';
import { PastoralBackdrop, type FieldLayout } from './backdrop';
import { TactileEffects } from './effects';
import { BeeCompanion, drawButterflies } from './field/companions';
import { drawLandmarks, getBarrelRect, getLandmarks, type LandmarkId } from './field/landmarks';
import { computeLayout, getTileCenter } from './field/layout';
import { drawPlot } from './field/plots';

/** Draws the field and answers touch hit tests against the last drawn layout. */
export class FieldRenderer {
  private readonly backdrop = new PastoralBackdrop();
  private readonly effects = new TactileEffects();
  private readonly bees = BEE_ORDER.map((id) => new BeeCompanion(id));
  private elapsed = 0;

  private layout: FieldLayout = {
    width: 0,
    height: 0,
    horizonH: 70,
    gridX: 0,
    gridY: 0,
    gridTotal: 250,
    tileSize: 48,
    tileGap: 6,
    stride: 54,
    fenceX: 0,
    fenceY: 0,
    fenceW: 270,
    fenceH: 270,
    pathCx: 135,
  };

  public setOnOrbArrive(fn: () => void): void {
    this.effects.setOnOrbArrive(fn);
  }

  public addTrailPoint(
    x: number,
    y: number,
    mode: 'water' | 'scythe',
    hot: boolean,
    reduced: boolean,
  ): void {
    this.effects.addTrailPoint(x, y, mode, hot, reduced);
  }

  public pushEvents(
    events: FieldEvent[],
    reduced: boolean,
    pointerPos: { x: number; y: number } | null = null,
  ): void {
    for (const bee of this.bees) bee.pushEvents(events, this.layout, reduced);
    const barrel = getBarrelRect(this.layout);
    this.effects.pushEvents(events, {
      barrel: { cx: barrel.x + barrel.w / 2, cy: barrel.y + barrel.h / 2 },
      getCenter: (idx) => this.getTileCenter(idx),
      tileSize: this.layout.tileSize,
      reduced,
      pointerPos,
    });
  }

  public getTileCenter(index: number): { cx: number; cy: number } {
    return getTileCenter(this.layout, index);
  }

  /** Closest butterfly under the finger. */
  public hitTestButterfly(
    localX: number,
    localY: number,
    state: GameState,
  ): ButterflyState | null {
    let best: ButterflyState | null = null;
    let bestDist = 32;
    for (const b of state.butterflies) {
      const dist = Math.hypot(localX - b.x * this.layout.width, localY - b.y * this.layout.height);
      if (dist <= bestDist) {
        best = b;
        bestDist = dist;
      }
    }
    return best;
  }

  public hitTestLandmark(localX: number, localY: number, state: GameState): LandmarkId | null {
    const landmarks = getLandmarks(this.layout, state);
    for (const lm of landmarks) {
      if (
        localX >= lm.x - 4 &&
        localX <= lm.x + lm.w + 4 &&
        localY >= lm.y - 4 &&
        localY <= lm.y + lm.h + 4
      ) {
        return lm.id;
      }
    }
    return null;
  }

  /**
   * Returns all unlocked tile indices touched by a thumb point (or sweep segment)
   * using the player's current scythe/water feel radius so fast 1-thumb sweeps never miss!
   */
  public hitTestTiles(localX: number, localY: number, state: GameState): number[] {
    const { gridX, gridY, tileSize, stride } = this.layout;
    const hitRadius = getScytheSweepRadiusPx(state, tileSize);
    const hits: { index: number; dist: number }[] = [];

    for (let i = 0; i < state.plots.length; i++) {
      const plot = state.plots[i];
      if (!plot.unlocked) continue;
      const col = i % GRID_SIZE;
      const row = Math.floor(i / GRID_SIZE);
      const cx = gridX + col * stride + tileSize / 2;
      const cy = gridY + row * stride + tileSize / 2;
      const dx = localX - cx;
      const dy = localY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist <= hitRadius) {
        hits.push({ index: i, dist });
      }
    }

    hits.sort((a, b) => a.dist - b.dist);
    return hits.map((h) => h.index);
  }

  public hitTestPrimaryTile(localX: number, localY: number): number | null {
    const { gridX, gridY, tileSize, stride } = this.layout;
    const rx = localX - gridX;
    const ry = localY - gridY;
    if (rx < 0 || ry < 0) return null;
    const col = Math.floor(rx / stride);
    const row = Math.floor(ry / stride);
    if (col < 0 || col >= GRID_SIZE || row < 0 || row >= GRID_SIZE) return null;
    if (rx - col * stride > tileSize || ry - row * stride > tileSize) return null;
    return row * GRID_SIZE + col;
  }

  public render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    state: GameState,
    dt: number,
    activePointer: { x: number; y: number } | null = null,
  ): void {
    if (width < 20 || height < 20) return;

    this.elapsed += dt;
    const reduced = state.settings.reducedMotion;
    this.layout = computeLayout(width, height);

    const hpRatios = state.plots.map((p) => (p.maxHp > 0 ? p.hp / p.maxHp : 1));
    this.effects.update(dt, hpRatios, reduced);

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    const shake = this.effects.getShakeOffset();
    if (!reduced && (shake.x !== 0 || shake.y !== 0)) {
      ctx.translate(shake.x, shake.y);
    }

    // 1. Scenic Pastoral Backdrop + Courtyard (warms naturally on waves with orchard crops!)
    const wCfg = getWaveConfig(state.currentWave);
    this.backdrop.render(
      ctx,
      this.layout,
      dt,
      this.elapsed,
      reduced,
      state.harvestCombo,
      getWaveCropShare(state.currentWave, 'wheat') < 1,
      wCfg.isGate,
    );

    // 1.5. Interactive Scenic Landmarks (Hive, Market Stall, Amber Stone + action dots)
    drawLandmarks(ctx, this.layout, this.elapsed, state, reduced);

    // 2. Living 5x5 Plot Grid
    for (let i = 0; i < state.plots.length; i++) {
      drawPlot(
        ctx,
        this.layout,
        state.plots[i],
        i,
        this.effects.springs[i],
        this.elapsed,
        reduced,
      );
    }

    // 2.5. Idle Companion: Hive Bee flying cleanly from plot to plot
    for (const bee of this.bees) bee.updateAndDraw(ctx, this.layout, this.elapsed, state, dt, reduced);

    // 2.6. Field Butterflies (tap to catch +1 Satchel item!)
    drawButterflies(ctx, this.layout, this.elapsed, state, reduced);

    // 2.75. Active Item Visual: Glowing Wide-Scythe Sweep Range Halo!
    if (isItemActive(state, 'wide_scythe')) {
      const auraPos = activePointer ?? {
        x: this.layout.gridX + this.layout.gridTotal / 2,
        y: this.layout.gridY + this.layout.gridTotal / 2,
      };
      const r = getScytheSweepRadiusPx(state, this.layout.tileSize);
      const pulse = reduced ? 1 : 0.94 + Math.sin(this.elapsed * 9) * 0.06;
      const drawR = r * pulse;
      ctx.save();
      ctx.fillStyle = activePointer ? 'rgba(255, 224, 102, 0.14)' : 'rgba(255, 224, 102, 0.06)';
      ctx.beginPath();
      ctx.arc(auraPos.x, auraPos.y, drawR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = activePointer ? 'rgba(255, 234, 128, 0.85)' : 'rgba(255, 224, 102, 0.42)';
      ctx.lineWidth = activePointer ? 2.5 : 1.8;
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = reduced ? 0 : -this.elapsed * 28;
      ctx.beginPath();
      ctx.arc(auraPos.x, auraPos.y, drawR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Foreground Juicy VFX (ripples, splash arcs, scythe arcs, trails, particles, orbs, numbers)
    this.effects.renderForeground(ctx);

    ctx.restore();
  }
}
