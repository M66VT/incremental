import { GRID_SIZE, getWaveConfig } from '../engine/config';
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
    const horizonH = Math.max(66, Math.min(112, Math.floor(height * 0.19)));
    // Symmetric horizontal margins so all 25 plots, fence & footpath are DEAD-CENTERED on screen
    // while keeping comfortable clearance for the slim right-edge Wave signpost!
    const sideMargin = 38;
    const padTop = horizonH + 22;
    const padBottom = 34;
    const availW = Math.max(180, width - sideMargin * 2);
    const availH = Math.max(180, height - padTop - padBottom);
    const tileGap = 6;
    const maxTile = Math.floor((Math.min(availW, availH) - tileGap * (GRID_SIZE - 1)) / GRID_SIZE);
    const tileSize = Math.max(36, Math.min(68, maxTile));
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

    // 1. Scenic Pastoral Backdrop + Courtyard (warms naturally on Orchard-Edge Waves 8-10!)
    const wCfg = getWaveConfig(state.currentWave);
    this.backdrop.render(
      ctx,
      this.layout,
      dt,
      this.elapsed,
      reduced,
      state.harvestCombo,
      wCfg.appleChance > 0,
      wCfg.isGate,
    );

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

    if (!plot.unlocked) {
      // Seamless wild terrain-vague props (NO visible grid borders — blends naturally into the meadow!)
      this.drawWildMeadowProp(ctx, x, y, tileSize, index, reduced);
      return;
    }

    // Cultivated garden bed: subtle warm grass-edge transition + carved dark soil border!
    const wet = plot.wetness;
    const soilOuter = wet > 0.35 ? '#2e170a' : '#472814';
    const soilMain = wet > 0.55 ? '#593319' : wet > 0.2 ? '#734424' : '#8c5832';
    const soilFurrow = wet > 0.45 ? '#422410' : '#6e4021';

    // Soft earthy shadow rim so cultivated beds rise warmly from the wild meadow
    ctx.fillStyle = 'rgba(28, 18, 8, 0.28)';
    ctx.fillRect(x - 1, y + 2, tileSize + 2, tileSize + 1);
    // Warm timber garden-bed curb around tilled soil
    ctx.fillStyle = soilOuter;
    ctx.fillRect(x - 1, y - 1, tileSize + 2, tileSize + 2);
    ctx.fillStyle = '#9c6838';
    ctx.fillRect(x, y, tileSize, tileSize);
    ctx.fillStyle = soilMain;
    ctx.fillRect(x + 2, y + 2, tileSize - 4, tileSize - 4);
    // Tiny corner wooden stakes anchoring the garden plot
    ctx.fillStyle = '#c99357';
    ctx.fillRect(x, y, 3, 3);
    ctx.fillRect(x + tileSize - 3, y, 3, 3);
    ctx.fillRect(x, y + tileSize - 3, 3, 3);
    ctx.fillRect(x + tileSize - 3, y + tileSize - 3, 3, 3);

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

    const sp = this.effects.springs[index];
    const growthRatio = plot.maxGrowth > 0 ? Math.min(1, plot.growth / plot.maxGrowth) : 1;

    // Select crisp Neo-Pixel sprite + continuous organic scale (Wheat vs Pomme-Braise!)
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
        spriteId = plot.crop === 'apple' ? 'bud_apple' : 'bud_wheat';
        baseScale = 0.78 + (growthRatio - 0.62) * 0.55;
      }
    } else {
      spriteId = plot.crop === 'apple' ? 'apple' : 'wheat';
      const giantScale = plot.giant ? 1.34 : 1;
      baseScale = (plot.crop === 'apple' ? 1.04 : 0.96) * giantScale;
    }

    // Gentle living breeze sway on growing & mature plants (Giant plants sway slightly slower & heavier!)
    const breeze =
      reduced || plot.stage === 'stubble'
        ? 0
        : Math.sin(this.elapsed * (plot.giant ? 2.0 : 2.6) + index * 0.7) *
          (plot.stage === 'mature' ? (plot.giant ? 0.04 : 0.055) : 0.035);

    const spriteSize = Math.floor(tileSize * 0.88 * baseScale);
    const pivotY = y + tileSize - 6;

    // Heavier, wider contact shadow beneath Giant crops (NO golden halo — reserved for Golden crops!)
    ctx.fillStyle = plot.giant ? 'rgba(18, 10, 4, 0.42)' : 'rgba(20, 10, 4, 0.28)';
    ctx.beginPath();
    ctx.ellipse(
      cx,
      pivotY + 1,
      spriteSize * (plot.giant ? 0.4 : 0.34),
      plot.giant ? 5.5 : 4,
      0,
      0,
      Math.PI * 2,
    );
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

    // Subtle rising verdant leaf motes around mature Giant crops (pure lush vitality, ZERO gold!)
    if (plot.stage === 'mature' && plot.giant && !reduced) {
      for (let m = 0; m < 3; m++) {
        const phase = (this.elapsed * 0.85 + index * 0.37 + m * 0.33) % 1;
        const mx = cx + Math.sin(this.elapsed * 2.4 + m * 2.1 + index) * (tileSize * 0.34);
        const my = pivotY - 8 - phase * (spriteSize * 0.82);
        const alpha = Math.sin(phase * Math.PI) * 0.85;
        ctx.fillStyle =
          m % 2 === 0
            ? `rgba(116, 224, 88, ${alpha.toFixed(2)})`
            : `rgba(182, 247, 138, ${alpha.toFixed(2)})`;
        ctx.fillRect(Math.round(mx), Math.round(my), 3, 3);
      }
    }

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

    // Crisp damage HP bar with trailing damage fill when a mature plant has been struck!
    if (plot.stage === 'mature' && plot.hp < plot.maxHp) {
      const barW = tileSize - 10;
      const barX = x + 5;
      const barH = plot.giant ? 4 : 3;
      const barY = y + tileSize - (plot.giant ? 8 : 7);
      const hpFrac = Math.max(0, plot.hp / plot.maxHp);
      const trailFrac = Math.max(hpFrac, sp.delayedHpRatio);
      ctx.fillStyle = plot.giant ? '#163310' : '#241108';
      ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
      ctx.fillStyle = '#ff9838';
      ctx.fillRect(barX, barY, Math.round(barW * trailFrac), barH);
      ctx.fillStyle =
        sp.flash > 0.25 ? '#ffffff' : plot.giant ? '#82eb68' : '#ffe052';
      ctx.fillRect(barX, barY, Math.round(barW * hpFrac), barH);
    }
  }

  /**
   * Renders varied, organic wild-meadow scenery (brush, boulders, mossy logs, wildflowers,
   * hay bales, fern clusters) over uncultivated spots so the homestead looks like a real
   * living meadow rather than an empty 5x5 grid waiting to be unlocked!
   */
  private drawWildMeadowProp(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    tileSize: number,
    index: number,
    reduced: boolean,
  ): void {
    // Keep the top-center footpath entry (index 2 & 7) airy with only tiny verge grasses
    if (index === 2 || index === 7) {
      const sway = reduced ? 0 : Math.sin(this.elapsed * 2.1 + index) * 1;
      ctx.fillStyle = '#4f7a2c';
      ctx.fillRect(Math.round(x + 5 + sway), y + Math.floor(tileSize * 0.4), 2, 5);
      ctx.fillRect(Math.round(x + tileSize - 8 + sway), y + Math.floor(tileSize * 0.55), 2, 5);
      ctx.fillStyle = '#fff0a8';
      ctx.fillRect(Math.round(x + 5 + sway), y + Math.floor(tileSize * 0.4) - 2, 3, 2);
      return;
    }

    // Deterministic organic jitter so props never align into a rigid grid!
    const jx = (((index * 19 + 7) % 13) - 6) * (tileSize / 48);
    const jy = (((index * 29 + 11) % 13) - 6) * (tileSize / 48);
    const cx = Math.round(x + tileSize * 0.5 + jx);
    const cy = Math.round(y + tileSize * 0.54 + jy);
    const sway = reduced ? 0 : Math.sin(this.elapsed * 2.2 + index * 1.1) * 1.1;

    // 7 distinct wild-nature prop archetypes distributed organically around the homestead
    const variant = (index * 5 + 3) % 7;

    if (variant === 0) {
      // Wild leafy berry bush / hedgerow shrub
      ctx.fillStyle = 'rgba(26, 46, 14, 0.25)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 7, 13, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#316122';
      ctx.beginPath();
      ctx.arc(cx - 5, cy + 2, 7, 0, Math.PI * 2);
      ctx.arc(cx + 5, cy + 3, 6.5, 0, Math.PI * 2);
      ctx.arc(cx, cy - 2, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#539432';
      ctx.beginPath();
      ctx.arc(cx - 4, cy, 5.5, 0, Math.PI * 2);
      ctx.arc(cx + 4, cy + 1, 5, 0, Math.PI * 2);
      ctx.arc(cx, cy - 3, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8ad452';
      ctx.fillRect(cx - 4, cy - 7, 5, 2);
      ctx.fillStyle = '#ff6b57'; // wild meadow berries
      ctx.fillRect(cx - 5, cy + 1, 2, 2);
      ctx.fillRect(cx + 3, cy - 2, 2, 2);
      ctx.fillRect(cx + 5, cy + 3, 2, 2);
    } else if (variant === 1) {
      // Mossy field boulder + companion pebbles + grass tuft
      ctx.fillStyle = 'rgba(26, 46, 14, 0.24)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 6, 12, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#615d56';
      ctx.fillRect(cx - 9, cy - 2, 16, 9);
      ctx.fillRect(cx - 7, cy - 5, 11, 4);
      ctx.fillStyle = '#8f8b82';
      ctx.fillRect(cx - 8, cy - 2, 13, 6);
      ctx.fillRect(cx - 6, cy - 4, 8, 3);
      ctx.fillStyle = '#b8b4aa';
      ctx.fillRect(cx - 6, cy - 4, 5, 2);
      ctx.fillStyle = '#5ea334'; // green moss cap
      ctx.fillRect(cx - 1, cy - 5, 5, 2);
      ctx.fillRect(cx + 3, cy - 3, 4, 2);
      // Small pebble beside it
      ctx.fillStyle = '#757168';
      ctx.fillRect(cx + 8, cy + 3, 4, 3);
    } else if (variant === 2) {
      // Weathered mossy tree stump + tiny red-cap mushroom
      ctx.fillStyle = 'rgba(26, 46, 14, 0.24)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 7, 10, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#57331a';
      ctx.fillRect(cx - 6, cy - 2, 12, 9);
      ctx.fillRect(cx - 8, cy + 4, 3, 3);
      ctx.fillRect(cx + 5, cy + 4, 3, 3);
      ctx.fillStyle = '#85522c';
      ctx.fillRect(cx - 5, cy - 1, 9, 7);
      ctx.fillStyle = '#d4aa72'; // sawn wood rings top
      ctx.fillRect(cx - 5, cy - 3, 10, 3);
      ctx.fillStyle = '#a87c47';
      ctx.fillRect(cx - 2, cy - 2, 4, 1);
      // Cute pixel toadstool right beside stump
      ctx.fillStyle = '#f5ecd8';
      ctx.fillRect(cx + 7, cy + 3, 2, 3);
      ctx.fillStyle = '#e04838';
      ctx.fillRect(cx + 6, cy + 1, 4, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx + 7, cy + 1, 1, 1);
    } else if (variant === 3) {
      // Swaying wildflower & clover meadow patch
      const flowers = ['#fff4b8', '#ff9982', '#ffe066', '#b8ebff'];
      const blades: Array<[number, number]> = [
        [-9, 3],
        [-3, -2],
        [4, 4],
        [9, -1],
        [-5, 6],
      ];
      for (let b = 0; b < blades.length; b++) {
        const [bx, by] = blades[b];
        const tip = Math.round(sway * (b % 2 === 0 ? 1 : 0.7));
        ctx.fillStyle = '#477829';
        ctx.fillRect(cx + bx, cy + by, 2, 6);
        ctx.fillRect(cx + bx + 2 + tip, cy + by - 2, 2, 5);
        if (b < 3) {
          ctx.fillStyle = flowers[(index + b) % flowers.length];
          ctx.fillRect(cx + bx + tip, cy + by - 4, 3, 3);
        }
      }
    } else if (variant === 4) {
      // Fallen weathered log & fern fronds
      ctx.fillStyle = 'rgba(26, 46, 14, 0.22)';
      ctx.fillRect(cx - 11, cy + 4, 22, 4);
      ctx.fillStyle = '#4d2b14';
      ctx.fillRect(cx - 11, cy - 1, 21, 6);
      ctx.fillStyle = '#7d4a26';
      ctx.fillRect(cx - 10, cy, 19, 4);
      ctx.fillStyle = '#b58452';
      ctx.fillRect(cx + 8, cy, 2, 4);
      ctx.fillStyle = '#6db842'; // moss & fern
      ctx.fillRect(cx - 5, cy - 2, 7, 2);
      ctx.fillRect(cx - 3 + Math.round(sway), cy - 5, 4, 3);
    } else if (variant === 5) {
      // Tall golden-green wild grass & dry wheat reeds
      for (let g = -2; g <= 2; g++) {
        const gx = cx + g * 4;
        const gh = 7 + ((g + 3) % 3) * 3;
        const tip = Math.round(sway * 1.2);
        ctx.fillStyle = g % 2 === 0 ? '#4d822d' : '#659c3c';
        ctx.fillRect(gx, cy + 5 - gh, 2, gh);
        if (g === 0 || g === -1) {
          ctx.fillStyle = '#dec266'; // wild golden reed tip
          ctx.fillRect(gx + tip, cy + 3 - gh, 2, 3);
        }
      }
    } else {
      // Cozy rolled hay bale or wild clover mound on outer meadow
      if (index === 0 || index === 4 || index === 20 || index === 24) {
        ctx.fillStyle = 'rgba(26, 46, 14, 0.25)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 7, 11, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#b57f24';
        ctx.fillRect(cx - 9, cy - 4, 18, 11);
        ctx.fillStyle = '#e0a938';
        ctx.fillRect(cx - 8, cy - 3, 16, 8);
        ctx.fillStyle = '#f7d265';
        ctx.fillRect(cx - 7, cy - 2, 13, 3);
        ctx.fillStyle = '#8c5616'; // twine bands
        ctx.fillRect(cx - 4, cy - 4, 2, 11);
        ctx.fillRect(cx + 3, cy - 4, 2, 11);
      } else {
        // Gentle wild clover & tiny pebble
        ctx.fillStyle = '#548533';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 2, 9, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#73ab46';
        ctx.fillRect(cx - 5 + Math.round(sway * 0.5), cy - 2, 3, 4);
        ctx.fillRect(cx + 2 + Math.round(sway * 0.5), cy - 1, 3, 4);
        ctx.fillStyle = '#fff5c2';
        ctx.fillRect(cx - 4 + Math.round(sway * 0.5), cy - 3, 2, 2);
      }
    }
  }
}
