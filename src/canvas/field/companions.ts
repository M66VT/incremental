/** The Hive bees with their pollen, and the field butterfly. */
import { isBeeActive } from '../../engine/simulation';
import type { BeeId, ButterflyState, FieldEvent, GameState } from '../../engine/types';
import type { FieldLayout } from '../backdrop';
import { getSprite } from '../sprites';
import { getTileCenter } from './layout';

interface PollenDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

export class BeeCompanion {
  private pos: { x: number; y: number } | null = null;
  private facing: 1 | -1 = 1;
  private dip = 0;
  private pollen: PollenDot[] = [];
  private pollenAcc = 0;

  public constructor(private readonly id: BeeId) {}

  public pushEvents(events: FieldEvent[], layout: FieldLayout, reduced: boolean): void {
    for (const ev of events) {
      if (ev.kind === 'butterfly_catch' && this.id === 'reaper' && !reduced) {
        const bx = ev.x * layout.width;
        const by = ev.y * layout.height;
        for (let i = 0; i < 10; i++) {
          const ang = (Math.PI * 2 * i) / 10 + Math.random() * 0.4;
          const spd = 30 + Math.random() * 35;
          this.pollen.push({
            x: bx,
            y: by,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 16,
            life: 0.55,
            maxLife: 0.55,
            color: i % 2 === 0 ? '#a8ecff' : '#fff8e3',
          });
        }
      } else if (ev.kind === 'bee_act' && (ev.mode === 'water') === (this.id === 'waterer')) {
        this.dip = 1;
        if (!reduced) {
          const { cx, cy } = getTileCenter(layout, ev.tileIndex);
          for (let i = 0; i < 5; i++) {
            const ang = (Math.PI * 2 * i) / 5 + Math.random() * 0.6;
            const spd = 22 + Math.random() * 26;
            this.pollen.push({
              x: cx + (Math.random() - 0.5) * 8,
              y: cy - layout.tileSize * 0.2,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 12,
              life: 0.42,
              maxLife: 0.42,
              color: ev.mode === 'water' ? '#9ef4ff' : '#ffe36e',
            });
          }
          if (this.pollen.length > 28) {
            this.pollen.splice(0, this.pollen.length - 28);
          }
        }
      }
    }
  }

  public updateAndDraw(
    ctx: CanvasRenderingContext2D,
    layout: FieldLayout,
    elapsed: number,
    state: GameState,
    dt: number,
    reduced: boolean,
  ): void {
    // Update & render pollen dots even if bee briefly pauses
    for (let i = this.pollen.length - 1; i >= 0; i--) {
      const p = this.pollen[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.pollen.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const a = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 2.5, 2.5);
      ctx.restore();
    }

    if (!isBeeActive(state, this.id)) {
      this.pos = null;
      return;
    }

    const waters = this.id === 'waterer';
    const targetIdx = (waters ? state.watererTargetTile : state.beeTargetTile) ?? 12;
    const target = getTileCenter(layout, targetIdx);
    // Slightly to the side, so both bees stay visible on the same plot
    const goalX = target.cx + (waters ? -layout.tileSize * 0.26 : 0);
    const goalY = target.cy - layout.tileSize * 0.28;

    if (!this.pos) {
      this.pos = { x: goalX, y: goalY };
    } else {
      const dx = goalX - this.pos.x;
      const dy = goalY - this.pos.y;
      if (Math.abs(dx) > 2) this.facing = dx >= 0 ? 1 : -1;
      const lerp = Math.min(1, dt * 6.5);
      this.pos.x += dx * lerp;
      this.pos.y += dy * lerp;
    }

    if (this.dip > 0) {
      this.dip = Math.max(0, this.dip - dt * 4.5);
    }

    if (!reduced) {
      this.pollenAcc += dt;
      if (this.pollenAcc >= 0.18) {
        this.pollenAcc = 0;
        this.pollen.push({
          x: this.pos.x - this.facing * 5,
          y: this.pos.y + 2,
          vx: -this.facing * 8 + (Math.random() - 0.5) * 8,
          vy: 6 + Math.random() * 6,
          life: 0.45,
          maxLife: 0.45,
          color: waters ? '#9ef4ff' : '#ffe57f',
        });
      }
    }

    const hover = reduced ? 0 : Math.sin(elapsed * 9) * 3;
    const dipY = this.dip * 6;
    const bx = Math.round(this.pos.x);
    const by = Math.round(this.pos.y + hover + dipY);
    const beeSprite = getSprite(waters ? 'bee_waterer' : 'bee');
    const size = Math.max(22, Math.round(layout.tileSize * 0.56));

    ctx.save();
    ctx.translate(bx, by);
    // Sprite faces left by default -> flip when moving right
    ctx.scale(-this.facing, 1);

    // Soft ground shadow
    ctx.fillStyle = 'rgba(20, 12, 6, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, Math.round(size * 0.55 - hover * 0.4), 7, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(beeSprite, -size / 2, -size / 2, size, size);

    ctx.restore();
  }
}

export function drawButterflies(
  ctx: CanvasRenderingContext2D,
  layout: FieldLayout,
  elapsed: number,
  state: GameState,
  reduced: boolean,
): void {
  if (layout.width <= 0 || layout.height <= 0) return;
  // Shifted in time so that several do not flap together
  state.butterflies.forEach((b, i) => drawButterfly(ctx, layout, elapsed + i * 0.37, b, reduced));
}

function drawButterfly(
  ctx: CanvasRenderingContext2D,
  layout: FieldLayout,
  elapsed: number,
  b: ButterflyState,
  reduced: boolean,
): void {

  const x = Math.round(b.x * layout.width);
  const y = Math.round(b.y * layout.height);
  const flap = reduced ? 0.85 : 0.35 + Math.abs(Math.sin(elapsed * 14)) * 0.65;
  const wingW = Math.max(3, Math.round(8 * flap));
  const fade = !b.waiting && b.timeLeft < 1.5 ? Math.max(0.25, b.timeLeft / 1.5) : 1;

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(x, y);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(20, 12, 6, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 13, 6, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Luminous pastel cyan-gold pixel wings
  ctx.fillStyle = '#5cd9ff';
  ctx.fillRect(-wingW - 1, -5, wingW, 6);
  ctx.fillRect(2, -5, wingW, 6);
  ctx.fillStyle = '#c8f6ff';
  ctx.fillRect(-wingW, -4, Math.max(2, wingW - 2), 3);
  ctx.fillRect(3, -4, Math.max(2, wingW - 2), 3);
  ctx.fillStyle = '#ffe680';
  ctx.fillRect(-wingW + 1, 1, Math.max(2, wingW - 2), 3);
  ctx.fillRect(2, 1, Math.max(2, wingW - 2), 3);

  // Crisp body & antennae
  ctx.fillStyle = '#261409';
  ctx.fillRect(-1, -4, 3, 9);
  ctx.fillRect(-3, -6, 1, 2);
  ctx.fillRect(3, -6, 1, 2);

  ctx.restore();
}
