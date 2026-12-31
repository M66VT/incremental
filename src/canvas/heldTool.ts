/** Scythe or watering can held above the thumb: it swings with every action of the player. */
import type { FieldEvent } from '../engine/types';
import { INK, PixelPainter } from './pixelPainter';

export type ToolMode = 'water' | 'scythe';

const TOOL_PX = 26;
const TOOL_SIZE = 46;
const SWING_SECONDS = 0.18;
/** Rotation around the grip: at rest, then at the end of a swing. */
const SCYTHE_REST = 0.42;
const SCYTHE_SWING = -1.15;
const CAN_REST = 0.12;
const CAN_SWING = -0.5;

function bakeScythe(): HTMLCanvasElement {
  const p = new PixelPainter(TOOL_PX, TOOL_PX);
  for (let i = 0; i < 2; i++) p.line(20 + i, 23, 16 + i, 4, i === 0 ? '#c68b4c' : '#8a5428');
  p.rect(16, 13, 3, 2, '#6b3d1c');
  // Curved blade, thick at the handle and thin at its tip
  const blade: readonly [number, number, number][] = [
    [15, 3, 4], [13, 2, 4], [11, 2, 4], [9, 3, 3], [7, 4, 3], [5, 6, 2], [4, 8, 2],
  ];
  for (const [x, y, h] of blade) {
    p.rect(x, y, 2, h, '#c3d3de');
    p.rect(x, y + h - 1, 2, 1, '#ffffff');
  }
  p.outline(INK);
  return p.canvas;
}

function bakeCan(): HTMLCanvasElement {
  const p = new PixelPainter(TOOL_PX, TOOL_PX);
  p.rect(12, 10, 10, 11, '#3f9fce');
  p.rect(12, 10, 3, 11, '#8fdcf7');
  p.rect(12, 18, 10, 3, '#2a769f');
  p.line(11, 17, 5, 10, '#3f9fce');
  p.line(11, 16, 5, 9, '#8fdcf7');
  p.rect(3, 7, 4, 3, '#c9f1ff');
  p.line(14, 9, 17, 5, '#2a769f');
  p.line(17, 5, 22, 9, '#2a769f');
  p.outline(INK);
  return p.canvas;
}

export class HeldTool {
  private sprites: Record<ToolMode, HTMLCanvasElement> | null = null;
  private swing = 0; // From 1 at the strike down to 0 at rest

  public strike(): void {
    this.swing = 1;
  }

  public pushEvents(events: readonly FieldEvent[]): void {
    for (const ev of events) {
      if (ev.kind === 'hit' && ev.source === 'player') this.strike();
      else if (ev.kind === 'water' && ev.source === 'player' && !ev.splash) this.strike();
    }
  }

  public updateAndDraw(
    ctx: CanvasRenderingContext2D,
    at: { x: number; y: number },
    mode: ToolMode,
    targetSize: number, // Pixels across what is being worked on: the grip stays beside it
    dt: number,
    reduced: boolean,
  ): void {
    this.swing = Math.max(0, this.swing - dt / SWING_SECONDS);
    this.draw(ctx, at, mode, targetSize, reduced ? 0 : this.swing * this.swing);
  }

  /** `reach`: 0 at rest, 1 at the end of a swing. */
  public draw(
    ctx: CanvasRenderingContext2D,
    at: { x: number; y: number },
    mode: ToolMode,
    targetSize: number,
    reach: number,
  ): void {
    this.sprites ??= { scythe: bakeScythe(), water: bakeCan() };
    const angle =
      mode === 'scythe' ? SCYTHE_REST + SCYTHE_SWING * reach : CAN_REST + CAN_SWING * reach;
    const px = TOOL_SIZE / TOOL_PX;
    ctx.save();
    ctx.translate(at.x + targetSize * 0.5, at.y + targetSize * 0.42);
    ctx.rotate(angle);
    ctx.drawImage(this.sprites[mode], -21 * px, -23 * px, TOOL_SIZE, TOOL_SIZE);
    ctx.restore();
  }
}
