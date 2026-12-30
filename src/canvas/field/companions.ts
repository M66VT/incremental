/** The four Hive bees at work above the field, with their pollen. */
import { isBeeActive } from '../../engine/simulation';
import type { BeeId, FieldEvent, GameState } from '../../engine/types';
import { getSprite } from '../sprites';
import { drawGlow } from '../sprites/recolor';
import { getTileCenter, type FieldLayout } from './layout';

interface PollenDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

const MAX_POLLEN = 24;
const POLLEN_COLOR: Record<BeeId, string> = {
  reaper: '#ffe36e',
  waterer: '#9ef4ff',
  gleaner: '#c9f78e',
  queen: '#ffd0f4',
};
/** Offset from the plot in tiles, so that bees sharing one stay visible. */
const SIDE: Record<BeeId, number> = { reaper: 0, waterer: -0.26, gleaner: 0.28, queen: 0 };

export class BeeCompanion {
  private pos: { x: number; y: number } | null = null;
  private facing: 1 | -1 = 1;
  private dip = 0;
  private pollen: PollenDot[] = [];
  private pollenAcc = 0;
  private gleanedTile = 12; // The Gleaner follows the last harvest

  public constructor(private readonly id: BeeId) {}

  public pushEvents(events: FieldEvent[], layout: FieldLayout, reduced: boolean): void {
    for (const ev of events) {
      const acts =
        ev.kind === 'bee_act'
          ? this.id === (ev.mode === 'water' ? 'waterer' : 'reaper')
          : ev.kind === 'reap' && this.id === 'gleaner' && this.pos !== null;
      if (!acts || !('tileIndex' in ev)) continue;
      if (this.id === 'gleaner') this.gleanedTile = ev.tileIndex;
      this.dip = 1;
      if (reduced) continue;
      const { cx, cy } = getTileCenter(layout, ev.tileIndex);
      for (let i = 0; i < 5; i++) {
        const angle = (Math.PI * 2 * i) / 5 + Math.random() * 0.6;
        const speed = 22 + Math.random() * 26;
        this.addPollen(
          cx + (Math.random() - 0.5) * 8,
          cy - layout.tileSize * 0.2,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed - 12,
        );
      }
    }
  }

  private addPollen(x: number, y: number, vx: number, vy: number): void {
    this.pollen.push({ x, y, vx, vy, life: 0.45, maxLife: 0.45 });
    if (this.pollen.length > MAX_POLLEN) this.pollen.shift();
  }

  private getGoal(layout: FieldLayout, elapsed: number, state: GameState): { x: number; y: number } {
    if (this.id === 'queen') {
      // She reigns above the gate rather than hiding the crops
      return {
        x: layout.pathCx + Math.cos(elapsed * 0.4) * layout.fenceW * 0.3,
        y: layout.fenceY - 30 + Math.sin(elapsed * 0.8) * 8,
      };
    }
    const tile =
      this.id === 'gleaner' ? this.gleanedTile : this.id === 'waterer' ? state.watererTargetTile : state.beeTargetTile;
    const { cx, cy } = getTileCenter(layout, tile ?? 12);
    return { x: cx + layout.tileSize * SIDE[this.id], y: cy - layout.tileSize * 0.28 };
  }

  private drawPollen(ctx: CanvasRenderingContext2D, dt: number): void {
    ctx.fillStyle = POLLEN_COLOR[this.id];
    for (let i = this.pollen.length - 1; i >= 0; i--) {
      const p = this.pollen[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.pollen.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = p.life / p.maxLife;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 2.5, 2.5);
    }
    ctx.globalAlpha = 1;
  }

  public updateAndDraw(
    ctx: CanvasRenderingContext2D,
    layout: FieldLayout,
    elapsed: number,
    state: GameState,
    dt: number,
    reduced: boolean,
  ): void {
    this.drawPollen(ctx, dt);
    if (!isBeeActive(state, this.id)) {
      this.pos = null;
      return;
    }

    const goal = this.getGoal(layout, reduced ? 0 : elapsed, state);
    if (!this.pos) {
      this.pos = goal;
    } else {
      const dx = goal.x - this.pos.x;
      const dy = goal.y - this.pos.y;
      if (Math.abs(dx) > 2) this.facing = dx >= 0 ? 1 : -1;
      const lerp = Math.min(1, dt * (this.id === 'gleaner' ? 4.5 : 6.5));
      this.pos.x += dx * lerp;
      this.pos.y += dy * lerp;
    }
    this.dip = Math.max(0, this.dip - dt * 4.5);

    if (!reduced) {
      this.pollenAcc += dt;
      if (this.pollenAcc >= 0.18) {
        this.pollenAcc = 0;
        this.addPollen(
          this.pos.x - this.facing * 5,
          this.pos.y + 2,
          -this.facing * 8 + (Math.random() - 0.5) * 8,
          6 + Math.random() * 6,
        );
      }
    }

    const queen = this.id === 'queen';
    const hover = reduced ? 0 : Math.sin(elapsed * (queen ? 5 : 9)) * 3;
    const size = Math.round(Math.max(22, layout.tileSize * 0.56) * (queen ? 1.3 : 1));
    ctx.save();
    ctx.translate(Math.round(this.pos.x), Math.round(this.pos.y + hover + this.dip * 6));
    if (queen) drawGlow(ctx, 0, 0, size * 0.8, '255, 206, 120', 0.5);
    // Sprites face left: flip when moving right
    ctx.scale(-this.facing, 1);
    ctx.fillStyle = 'rgba(20, 12, 6, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, Math.round(size * 0.55 - hover * 0.4), 7, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(getSprite(`bee_${this.id}`), -size / 2, -size / 2, size, size);
    ctx.restore();
  }
}
