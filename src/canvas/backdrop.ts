import { drawAmbience } from './backdrop/ambience';
import { paintTerrain } from './backdrop/terrain';
import { getZoneTheme, type ZoneTheme } from './backdrop/themes';
import { getMillBox, type FieldLayout } from './field/layout';
import { getSprite } from './sprites';
import { drawGlow } from './sprites/recolor';

const FADE_SECONDS = 1.2;

interface BackdropFrame {
  wave: number;
  dt: number;
  elapsed: number;
  reduced: boolean;
  combo: number;
  /** Strength of the Harvest Frenzy, from 0 to 1. */
  frenzy: number;
}

/** Landscape around the field: a cached still layer per zone, then what moves in it. */
export class PastoralBackdrop {
  private terrain: HTMLCanvasElement | null = null;
  private terrainKey = '';
  private sizeKey = '';
  private leaving: HTMLCanvasElement | null = null; // Last zone, fading out over the new one
  private leavingAlpha = 0;
  private windmillAngle = 0;

  /** Returns the theme in use, which also colours the soil and the wild plants. */
  public render(ctx: CanvasRenderingContext2D, layout: FieldLayout, frame: BackdropFrame): ZoneTheme {
    const { dt, elapsed, reduced, combo, frenzy } = frame;
    const theme = getZoneTheme(frame.wave);
    const terrain = this.getTerrain(layout, theme, reduced);
    ctx.drawImage(terrain, 0, 0);
    if (this.leaving) {
      this.leavingAlpha -= dt / FADE_SECONDS;
      if (this.leavingAlpha > 0) {
        ctx.globalAlpha = this.leavingAlpha;
        ctx.drawImage(this.leaving, 0, 0);
        ctx.globalAlpha = 1;
      } else {
        this.leaving = null;
      }
    }
    drawAmbience(ctx, layout, theme, elapsed, reduced);

    if (!reduced) this.windmillAngle += dt * (0.65 + Math.min(2.4, combo * 0.25) + frenzy * 5);
    this.drawWindmill(ctx, layout, combo > 0);
    this.drawLanterns(ctx, layout, elapsed, reduced, combo, frenzy);
    return theme;
  }

  private getTerrain(layout: FieldLayout, theme: ZoneTheme, reduced: boolean): HTMLCanvasElement {
    const width = Math.ceil(layout.width);
    const height = Math.ceil(layout.height);
    const sizeKey = `${width}x${height}`;
    const key = `${sizeKey}:${theme.key}`;
    if (this.terrain && this.terrainKey === key) return this.terrain;

    this.leaving = this.sizeKey === sizeKey && !reduced ? this.terrain : null;
    this.leavingAlpha = 1;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (ctx) paintTerrain(ctx, layout, theme);
    this.terrain = canvas;
    this.terrainKey = key;
    this.sizeKey = sizeKey;
    return canvas;
  }

  /** Copper lanterns on the corners of the fence: they brighten with the combo. */
  private drawLanterns(
    ctx: CanvasRenderingContext2D,
    { fenceX, fenceY, fenceW, fenceH }: FieldLayout,
    elapsed: number,
    reduced: boolean,
    combo: number,
    frenzy: number,
  ): void {
    const heat = Math.min(8, combo * 1.2) + frenzy * 14;
    for (const x of [fenceX, fenceX + fenceW]) {
      for (const y of [fenceY, fenceY + fenceH]) {
        const pulse = reduced ? 1 : 0.88 + 0.12 * Math.sin(elapsed * (3.4 + frenzy * 6) + x * 0.1);
        const strength = Math.max(combo >= 3 ? 0.75 : 0.5, frenzy);
        drawGlow(ctx, x, y - 5, (15 + heat) * pulse, frenzy > 0.3 ? '255, 150, 50' : '255, 206, 92', strength);
        ctx.fillStyle = '#2a170f';
        ctx.fillRect(x - 3, y - 9, 7, 6);
        ctx.fillStyle = '#ffd866';
        ctx.fillRect(x - 2, y - 8, 5, 4);
        ctx.fillStyle = '#fff9d6';
        ctx.fillRect(x - 1, y - 7, 2, 2);
        ctx.fillStyle = '#b85c28';
        ctx.fillRect(x - 3, y - 10, 7, 2);
      }
    }
  }

  private drawWindmill(ctx: CanvasRenderingContext2D, layout: FieldLayout, active: boolean): void {
    const { x, y, size } = getMillBox(layout);
    ctx.fillStyle = 'rgba(26, 16, 8, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x + size * 0.5, y + size - 5, 21, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(getSprite(active ? 'windmill_active' : 'windmill'), x, y, size, size);

    const radius = 23;
    ctx.save();
    ctx.translate(Math.floor(x + size * 0.5), Math.floor(y + size * 0.36));
    ctx.rotate(this.windmillAngle);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#332014';
      ctx.fillRect(-2, 0, 5, radius + 1);
      ctx.fillStyle = '#f7ebd4';
      ctx.fillRect(2, 5, 6, radius - 6);
      ctx.fillStyle = '#dec9a4';
      ctx.fillRect(6, 5, 2, radius - 6);
      ctx.fillStyle = '#8f5b34';
      ctx.fillRect(2, 10, 6, 1);
      ctx.fillRect(2, 16, 6, 1);
      ctx.fillRect(-1, 1, 3, radius - 1);
    }
    ctx.fillStyle = '#332014';
    ctx.fillRect(-4, -4, 8, 8);
    ctx.fillStyle = '#e8b14a';
    ctx.fillRect(-3, -3, 6, 6);
    ctx.fillStyle = '#fff2b2';
    ctx.fillRect(-2, -2, 2, 2);
    ctx.restore();
  }
}
