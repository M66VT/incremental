import { GRID_SIZE } from '../engine/config';
import { getScytheSweepRadiusPx } from '../engine/simulation';
import type { FieldEvent, GameState, PlotState } from '../engine/types';
import { PastoralBackdrop, type FieldLayout } from './backdrop';
import { TactileEffects } from './effects';
import { getFlashSprite, getSprite, type SpriteId } from './sprites';

export class FieldRenderer {
  private readonly backdrop = new PastoralBackdrop();
  private readonly effects = new TactileEffects();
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
    this.effects.onOrbArrive = fn;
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
    this.effects.pushEvents(
      events,
      (idx) => this.getTileCenter(idx),
      this.layout.tileSize,
      reduced,
      pointerPos,
    );
  }

  public getTileCenter(index: number): { cx: number; cy: number } {
    const col = index % GRID_SIZE;
    const row = Math.floor(index / GRID_SIZE);
    return {
      cx: this.layout.gridX + col * this.layout.stride + this.layout.tileSize / 2,
      cy: this.layout.gridY + row * this.layout.stride + this.layout.tileSize / 2,
    };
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

  private computeLayout(width: number, height: number): FieldLayout {
    const horizonH = Math.max(56, Math.min(104, Math.floor(height * 0.17)));
    const padSide = 16;
    const padTop = horizonH + 26;
    const padBottom = 38;
    const availW = width - padSide * 2;
    const availH = height - padTop - padBottom;
    const tileGap = 6;
    const maxTile = Math.floor((Math.min(availW, availH) - tileGap * (GRID_SIZE - 1)) / GRID_SIZE);
    const tileSize = Math.max(42, Math.min(72, maxTile));
    const stride = tileSize + tileGap;
    const gridTotal = tileSize * GRID_SIZE + tileGap * (GRID_SIZE - 1);
    const gridX = Math.floor((width - gridTotal) / 2);
    const gridY = Math.floor(padTop + (availH - gridTotal) / 2);
    const pad = 10;

    return {
      width,
      height,
      horizonH,
      gridX,
      gridY,
      gridTotal,
      tileSize,
      tileGap,
      stride,
      fenceX: gridX - pad,
      fenceY: gridY - pad,
      fenceW: gridTotal + pad * 2,
      fenceH: gridTotal + pad * 2,
      pathCx: Math.floor(gridX + gridTotal / 2),
    };
  }

  public render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    state: GameState,
    dt: number,
  ): void {
    if (width < 20 || height < 20) return;

    this.elapsed += dt;
    const reduced = state.settings.reducedMotion;
    this.layout = this.computeLayout(width, height);

    const hpRatios = state.plots.map((p) => (p.maxHp > 0 ? p.hp / p.maxHp : 1));
    this.effects.update(dt, hpRatios, reduced);

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    const shake = this.effects.getShakeOffset();
    if (!reduced && (shake.x !== 0 || shake.y !== 0)) {
      ctx.translate(shake.x, shake.y);
    }

    // 1. Scenic Pastoral Backdrop + Courtyard
    this.backdrop.render(ctx, this.layout, dt, this.elapsed, reduced, state.harvestCombo);

    // 2. Living 5x5 Plot Grid
    for (let i = 0; i < state.plots.length; i++) {
      this.drawPlot(ctx, state.plots[i], i, reduced);
    }

    // 3. Foreground Juicy VFX (ripples, splash arcs, scythe arcs, trails, particles, orbs, numbers)
    this.effects.renderForeground(ctx);

    ctx.restore();
  }

  private drawPlot(
    ctx: CanvasRenderingContext2D,
    plot: PlotState,
    index: number,
    reduced: boolean,
  ): void {
    const { gridX, gridY, tileSize, stride } = this.layout;
    const col = index % GRID_SIZE;
    const row = Math.floor(index / GRID_SIZE);
    const x = gridX + col * stride;
    const y = gridY + row * stride;
    const cx = x + tileSize / 2;
    const cy = y + tileSize / 2;

    if (!plot.unlocked) {
      // Cozy overgrown fallow meadow tile awaiting expansion
      ctx.fillStyle = '#4e7332';
      ctx.fillRect(x, y, tileSize, tileSize);
      ctx.fillStyle = '#628d40';
      ctx.fillRect(x + 2, y + 2, tileSize - 4, tileSize - 4);
      // Tiny grass tuft & pebble
      ctx.fillStyle = '#426329';
      ctx.fillRect(x + Math.floor(tileSize * 0.25), y + Math.floor(tileSize * 0.35), 3, 5);
      ctx.fillRect(x + Math.floor(tileSize * 0.65), y + Math.floor(tileSize * 0.58), 3, 4);
      ctx.fillStyle = '#8fa37a';
      ctx.fillRect(x + Math.floor(tileSize * 0.52), y + Math.floor(tileSize * 0.28), 4, 3);
      return;
    }

    // Soil color visibly darkens & glistens as wetness rises (0 -> 1)!
    const wet = plot.wetness;
    const soilOuter = wet > 0.35 ? '#361d0e' : '#57331a';
    const soilMain = wet > 0.55 ? '#593319' : wet > 0.2 ? '#734424' : '#8c5832';
    const soilFurrow = wet > 0.45 ? '#422410' : '#6e4021';

    ctx.fillStyle = soilOuter;
    ctx.fillRect(x, y, tileSize, tileSize);
    ctx.fillStyle = soilMain;
    ctx.fillRect(x + 2, y + 2, tileSize - 4, tileSize - 4);

    // Tilled soil furrows
    ctx.fillStyle = soilFurrow;
    const fStep = Math.max(8, Math.floor(tileSize / 4));
    for (let fy = y + 6; fy < y + tileSize - 5; fy += fStep) {
      ctx.fillRect(x + 4, fy, tileSize - 8, 2);
    }

    // Glistening moisture sheen on freshly watered soil!
    if (wet > 0.12) {
      ctx.fillStyle = `rgba(115, 224, 255, ${(wet * 0.22).toFixed(3)})`;
      ctx.fillRect(x + 3, y + 3, tileSize - 6, tileSize - 6);
      const glint = reduced ? 0.6 : 0.4 + 0.6 * Math.abs(Math.sin(this.elapsed * 4 + index));
      ctx.fillStyle = `rgba(215, 248, 255, ${(wet * 0.55 * glint).toFixed(3)})`;
      ctx.fillRect(x + 6, y + 6, 4, 2);
      ctx.fillRect(x + tileSize - 11, y + tileSize - 9, 3, 2);
    }

    // Golden / Giant plot ground aura when mature
    if (plot.stage === 'mature' && plot.variant !== 'normal') {
      const pulse = reduced ? 1 : 0.85 + 0.15 * Math.sin(this.elapsed * 4.5 + index);
      const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, tileSize * 0.56 * pulse);
      if (plot.variant === 'golden') {
        aura.addColorStop(0, 'rgba(255, 228, 92, 0.55)');
        aura.addColorStop(1, 'rgba(255, 210, 60, 0)');
      } else {
        aura.addColorStop(0, 'rgba(155, 245, 110, 0.45)');
        aura.addColorStop(1, 'rgba(120, 220, 80, 0)');
      }
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, tileSize * 0.56 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    const sp = this.effects.springs[index];
    const growthRatio = plot.maxGrowth > 0 ? Math.min(1, plot.growth / plot.maxGrowth) : 1;

    // Select crisp Neo-Pixel sprite + continuous organic scale
    let spriteId: SpriteId = 'seed';
    let baseScale = 0.72;
    if (plot.stage === 'stubble') {
      spriteId = 'stubble';
      baseScale = 0.82;
    } else if (plot.stage === 'growing') {
      if (growthRatio < 0.22) {
        spriteId = 'seed';
        baseScale = 0.58 + growthRatio * 0.9;
      } else if (growthRatio < 0.62) {
        spriteId = 'sprout';
        baseScale = 0.62 + (growthRatio - 0.22) * 0.75;
      } else {
        spriteId = 'bud_wheat';
        baseScale = 0.78 + (growthRatio - 0.62) * 0.55;
      }
    } else {
      spriteId = plot.variant === 'golden' ? 'wheat_golden' : 'wheat';
      baseScale = plot.variant === 'giant' ? 1.16 : 0.96;
    }

    // Gentle living breeze sway on growing & mature plants
    const breeze =
      reduced || plot.stage === 'stubble'
        ? 0
        : Math.sin(this.elapsed * 2.6 + index * 0.7) * (plot.stage === 'mature' ? 0.055 : 0.035);

    const spriteSize = Math.floor(tileSize * 0.88 * baseScale);
    const pivotY = y + tileSize - 6;

    // Ground contact shadow beneath plant
    ctx.fillStyle = 'rgba(20, 10, 4, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, pivotY + 1, spriteSize * 0.34, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Draw plant pivoted at its roots with spring squash/stretch + directional hit tilt!
    ctx.save();
    ctx.translate(cx, pivotY);
    ctx.rotate(sp.tilt + breeze);
    ctx.scale(sp.scaleX, sp.scaleY);
    ctx.drawImage(
      getSprite(spriteId),
      -spriteSize / 2,
      -spriteSize + 3,
      spriteSize,
      spriteSize,
    );

    // Pixel-perfect warm-white silhouette flash on hit / bloom (zero background bleed!)
    if (sp.flash > 0.08) {
      ctx.globalAlpha = Math.min(1, sp.flash * 0.9);
      ctx.drawImage(
        getFlashSprite(spriteId),
        -spriteSize / 2,
        -spriteSize + 3,
        spriteSize,
        spriteSize,
      );
    }
    ctx.restore();

    // Subtle, ultra-readable growth bar on growing plots (turns glowing cyan when wet!)
    if (plot.stage === 'growing') {
      const barW = tileSize - 10;
      const barX = x + 5;
      const barY = y + tileSize - 6;
      ctx.fillStyle = 'rgba(20, 10, 4, 0.65)';
      ctx.fillRect(barX, barY, barW, 3);
      ctx.fillStyle = wet > 0.2 ? '#6ee6ff' : '#8ed95b';
      ctx.fillRect(barX, barY, Math.max(2, Math.round(barW * growthRatio)), 3);
    }

    // Crisp damage HP bar with trailing amber damage fill when a mature plant has been struck!
    if (plot.stage === 'mature' && plot.hp < plot.maxHp) {
      const barW = tileSize - 10;
      const barX = x + 5;
      const barY = y + tileSize - 7;
      const hpFrac = Math.max(0, plot.hp / plot.maxHp);
      const trailFrac = Math.max(hpFrac, sp.delayedHpRatio);
      ctx.fillStyle = '#241108';
      ctx.fillRect(barX - 1, barY - 1, barW + 2, 5);
      // Trailing amber bar (catches up smoothly -> huge hit satisfaction!)
      ctx.fillStyle = '#ff9838';
      ctx.fillRect(barX, barY, Math.round(barW * trailFrac), 3);
      // Current HP bar
      ctx.fillStyle = sp.flash > 0.25 ? '#ffffff' : '#ffe052';
      ctx.fillRect(barX, barY, Math.round(barW * hpFrac), 3);
    }
  }
}
