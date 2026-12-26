// Thin orchestrator composing the modular farm rendering layers while preserving
// the exact public API expected by FarmCanvas.tsx.

import {
  getCurrentSeason,
  getWeather,
  isAbundantWave,
  isWaveMechanicUnlocked,
} from '../engine/simulation';
import type { GameState, VisualEvent } from '../engine/types';
import { renderAtmosphere } from './farm/atmosphere';
import { FarmBackdrop } from './farm/backdrop';
import { BIOME_THEMES } from './farm/biomes';
import { FarmEffects } from './farm/effects';
import { FarmLandmarks } from './farm/landmarks';
import {
  computeFarmLayout,
  createDefaultFarmLayout,
  hitTestRect,
  hitTestTile,
} from './farm/layout';
import { renderBeeHelpers, renderPlotGrid } from './farm/plotGrid';
import type { FarmLayout } from './farm/types';

export class FarmRenderer {
  private readonly backdrop = new FarmBackdrop();
  private readonly landmarks = new FarmLandmarks();
  private readonly effects = new FarmEffects();

  private layout: FarmLayout = createDefaultFarmLayout();
  private elapsed = 0;

  public addTrailPoint(localX: number, localY: number, reducedMotion: boolean): void {
    this.effects.addTrailPoint(localX, localY, reducedMotion);
  }

  public pushEvents(events: VisualEvent[], reducedMotion: boolean): void {
    this.effects.pushEvents(events, reducedMotion, this.layout, () =>
      this.landmarks.catchButterfly(),
    );
  }

  public hitTestButterfly(localX: number, localY: number): boolean {
    return this.landmarks.hitTestButterfly(localX, localY);
  }

  public hitTestWindmill(localX: number, localY: number): boolean {
    return hitTestRect(localX, localY, this.layout.millRect, {
      left: 6,
      right: 6,
      top: 18,
      bottom: 4,
    });
  }

  public hitTestMotherTree(localX: number, localY: number): boolean {
    return hitTestRect(localX, localY, this.layout.treeRect, {
      left: 4,
      right: 4,
      top: 12,
      bottom: 4,
    });
  }

  public hitTestTile(localX: number, localY: number): number | null {
    return hitTestTile(this.layout, localX, localY);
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
    this.effects.update(dt);

    // Compute responsive 4x4 grid & landmark geometry
    this.layout = computeFarmLayout(width, height);

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    if (this.effects.shakeTime > 0 && !reduced) {
      const mag = 3.2 * Math.min(1, this.effects.shakeTime / 0.16);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    const weather = getWeather(state);
    const seasonId = getCurrentSeason(state.currentRun);
    const theme = BIOME_THEMES[seasonId];
    const eternalSap = isWaveMechanicUnlocked(state, 'eternal_sap');
    const abundant = isAbundantWave(state.currentRun, eternalSap);
    const isSanctuary = state.currentRun.currentWave === 100;

    // 1-2. Scenic sky, cached mountains/hills/village/meadow/footpath, swaying grass & wildflowers
    this.backdrop.renderSkyAndTerrain(
      ctx,
      this.layout,
      seasonId,
      theme,
      weather,
      this.elapsed,
      reduced,
    );

    // 3-4. Mother Tree (+ Night Owl) & Animated Windmill (+ Mill Fox)
    this.landmarks.renderTopLandmarks(
      ctx,
      this.layout,
      state,
      seasonId,
      dt,
      this.elapsed,
      this.effects.treeShake,
      reduced,
      (leaf) => this.effects.pushLeaf(leaf),
      (p) => this.effects.pushParticle(p),
    );

    // 5. Fenced courtyard, animated corner lanterns, gate, and Sheepdog companion
    this.backdrop.renderFenceCourtyard(
      ctx,
      this.layout,
      seasonId,
      theme,
      isSanctuary,
      abundant,
      state.allRun.isRadiantSeason,
      this.elapsed,
      reduced,
    );
    this.landmarks.renderSheepdog(ctx, this.layout, state, this.elapsed, reduced);

    // 6. Plot tiles & new-player onboarding hint
    renderPlotGrid(
      ctx,
      this.layout,
      state,
      (idx) => this.effects.getTileFx(idx),
      theme,
      this.elapsed,
      reduced,
    );

    // 7-8. Ground VFX (ripple rings, scythe slash arcs, chain lightning arcs)
    this.effects.renderGroundFx(ctx);

    // 9. Bee helpers + Eternal Sap aura
    renderBeeHelpers(ctx, this.layout, state, eternalSap, this.elapsed, reduced);

    // 10. Living ambient weather, 4-season calendar particles, fireflies & Golden Butterfly
    renderAtmosphere(
      ctx,
      this.layout,
      state,
      weather,
      seasonId,
      eternalSap,
      this.elapsed,
      reduced,
    );
    this.landmarks.updateAndRenderButterfly(
      ctx,
      this.layout,
      state,
      dt,
      this.elapsed,
      reduced,
      (p) => this.effects.pushParticle(p),
    );

    // 11-14. Spell overlays, falling leaves, swipe trail, orbs, particles, floating texts, banner
    this.effects.renderOverlayAndForeground(ctx, this.layout, this.elapsed, reduced);

    ctx.restore();
  }
}
