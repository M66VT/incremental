/** Field butterflies: pearls hanging below, gold wings, and swarms. */
import type { ButterflyState, GameState } from '../../engine/types';
import { drawGlow } from '../sprites/recolor';
import type { FieldLayout } from './layout';
import { drawSparkle } from './sparkle';

interface Wings {
  main: string;
  light: string;
  tail: string;
  body: string;
}

const PLAIN: Wings = { main: '#5cd9ff', light: '#c8f6ff', tail: '#ffe680', body: '#261409' };
const GOLDEN: Wings = { main: '#ffb51f', light: '#fff3a8', tail: '#ffd84a', body: '#6b3a05' };

export function drawButterflies(
  ctx: CanvasRenderingContext2D,
  layout: FieldLayout,
  elapsed: number,
  state: GameState,
  reduced: boolean,
): void {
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
  const flap = reduced ? 0.85 : 0.35 + Math.abs(Math.sin(elapsed * 14)) * 0.65;
  const wingW = Math.max(3, Math.round(8 * flap));
  const colors = b.golden ? GOLDEN : PLAIN;

  ctx.save();
  ctx.globalAlpha = !b.waiting && b.timeLeft < 1.5 ? Math.max(0.25, b.timeLeft / 1.5) : 1;
  ctx.translate(Math.round(b.x * layout.width), Math.round(b.y * layout.height));

  // Ground shadow, then a halo so that it reads over any crop
  ctx.fillStyle = 'rgba(20, 12, 6, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 19, 7, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  drawGlow(ctx, 0, 0, b.golden ? 26 : 18, b.golden ? '255, 210, 70' : '150, 236, 255', b.golden ? 0.85 : 0.4);
  if (b.golden) ctx.scale(1.3, 1.3);

  ctx.fillStyle = colors.body;
  ctx.fillRect(-wingW - 2, -6, wingW + 1, 11);
  ctx.fillRect(2, -6, wingW + 1, 11);
  ctx.fillStyle = colors.main;
  ctx.fillRect(-wingW - 1, -5, wingW, 6);
  ctx.fillRect(2, -5, wingW, 6);
  ctx.fillStyle = colors.light;
  ctx.fillRect(-wingW, -4, Math.max(2, wingW - 2), 3);
  ctx.fillRect(3, -4, Math.max(2, wingW - 2), 3);
  ctx.fillStyle = colors.tail;
  ctx.fillRect(-wingW + 1, 1, Math.max(2, wingW - 2), 3);
  ctx.fillRect(2, 1, Math.max(2, wingW - 2), 3);

  // Body & antennae
  ctx.fillStyle = colors.body;
  ctx.fillRect(-1, -4, 3, 9);
  ctx.fillRect(-3, -7, 1, 3);
  ctx.fillRect(3, -7, 1, 3);

  // Dew Pearls hanging on a thread, as many as it carries
  if (b.pearls > 0) {
    const swing = reduced ? 0 : Math.round(Math.sin(elapsed * 5));
    ctx.fillStyle = 'rgba(230, 250, 255, 0.8)';
    ctx.fillRect(0, 5, 1, 3);
    const left = -Math.round((b.pearls * 6 - 1) / 2) + swing;
    for (let i = 0; i < b.pearls; i++) {
      const px = left + i * 6;
      const py = 8 + (i % 2);
      ctx.fillStyle = '#2a5a78';
      ctx.fillRect(px - 1, py, 7, 5);
      ctx.fillRect(px, py - 1, 5, 7);
      ctx.fillStyle = '#aef0ff';
      ctx.fillRect(px, py, 5, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px + 1, py + 1, 2, 2);
    }
  }

  if (b.golden && !reduced) {
    for (let i = 0; i < 2; i++) {
      const phase = (elapsed * 1.1 + i * 0.5) % 1;
      drawSparkle(ctx, (i === 0 ? -12 : 11) - Math.sign(b.vx) * phase * 8, -6 + i * 9, 4, Math.sin(phase * Math.PI));
    }
  }
  ctx.restore();
}
