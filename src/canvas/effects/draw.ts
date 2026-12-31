/** Draws the pooled field effects above the plots. */
import { getGoldenSprite, getSprite } from '../sprites';
import { CUT_LINE, drawSlice } from '../field/cropCut';
import { drawGlow } from '../sprites/recolor';
import { drawParticles } from '../vfx';
import type { EffectPools, FloatingText } from './pools';
import { getTextSprite } from './textSprites';

const ICON_SIZE = 16;
const ICON_GAP = 3;

/** Texts pop in, glide, then fade over their last third. Their letters come from `textSprites`. */
function drawFloatingTexts(ctx: CanvasRenderingContext2D, texts: FloatingText[]): void {
  for (const t of texts) {
    const p = 1 - t.life / t.maxLife;
    const pop =
      p < 0.14
        ? 0.72 + Math.sin((p / 0.14) * (Math.PI * 0.5)) * 0.36
        : 1.08 - (p - 0.14) * 0.12;
    const alpha = p > 0.65 ? Math.max(0, 1 - (p - 0.65) / 0.35) : 1;
    const { canvas, textWidth, width, height } = getTextSprite(t);

    ctx.save();
    ctx.globalAlpha = alpha * alpha * (3 - 2 * alpha);
    ctx.translate(t.x, t.y);
    ctx.scale(t.scale * pop, t.scale * pop);
    let textX = 0;
    if (t.icon) {
      const left = -(ICON_SIZE + ICON_GAP + textWidth) / 2;
      ctx.drawImage(t.icon, left, -ICON_SIZE / 2 - 0.5, ICON_SIZE, ICON_SIZE);
      textX = left + ICON_SIZE + ICON_GAP + textWidth / 2;
    }
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(canvas, textX - width / 2, -height / 2, width, height);
    ctx.restore();
  }
}

/** Harvested crops fly to their counter: they leap off the plot, then speed up and shrink. */
function drawOrbs(ctx: CanvasRenderingContext2D, fx: EffectPools): void {
  for (const o of fx.orbs) {
    const sprite = o.golden ? getGoldenSprite(o.crop) : getSprite(o.crop);
    for (const [lag, alpha] of ORB_GHOSTS) {
      const t = Math.min(1, o.t) - lag;
      if (t < 0) continue;
      const ease = t * t * (1.6 - 0.6 * t);
      const inv = 1 - ease;
      const x = inv * inv * o.x0 + 2 * inv * ease * o.cx + ease * ease * o.tx;
      const y = inv * inv * o.y0 + 2 * inv * ease * o.cy + ease * ease * o.ty;
      const size = o.size * (1 - ease * 0.4);
      if (lag === 0) drawGlow(ctx, x, y, size * 0.85, o.golden ? '255, 214, 74' : '255, 240, 190', 0.55);
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
  }
}

/** Two faint copies trail behind each flying crop: delay, then opacity. */
const ORB_GHOSTS: readonly [number, number][] = [
  [0.1, 0.22],
  [0.05, 0.42],
  [0, 1],
];

export function drawEffects(ctx: CanvasRenderingContext2D, fx: EffectPools): void {
  // 1. Expanding ripple rings (water / bloom / reap)
  for (const r of fx.rings) {
    const p = 1 - r.life / r.maxLife;
    ctx.save();
    ctx.globalAlpha = (1 - p) * 0.85;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = r.lineWidth * (1 - p * 0.5);
    ctx.beginPath();
    ctx.arc(r.x, r.y, Math.max(2, r.maxRadius * (0.25 + p * 0.75)), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 2. Domino bloom water-splash arcs jumping to neighboring tiles
  for (const s of fx.splashes) {
    const p = 1 - s.life / s.maxLife;
    const midX = (s.x0 + s.x1) * 0.5;
    const midY = (s.y0 + s.y1) * 0.5 - 20;
    const inv = 1 - p;
    const bx = inv * inv * s.x0 + 2 * inv * p * midX + p * p * s.x1;
    const by = inv * inv * s.y0 + 2 * inv * p * midY + p * p * s.y1;
    ctx.save();
    ctx.globalAlpha = 1 - p * 0.5;
    ctx.strokeStyle = 'rgba(115, 228, 255, 0.7)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(s.x0, s.y0);
    ctx.quadraticCurveTo(midX, midY, bx, by);
    ctx.stroke();
    ctx.fillStyle = '#e0fbff';
    ctx.beginPath();
    ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3. Curved glowing scythe slash arcs
  for (const sl of fx.slashes) {
    const p = 1 - sl.life / sl.maxLife;
    ctx.save();
    ctx.translate(sl.x, sl.y);
    ctx.rotate(sl.angle);
    ctx.globalAlpha = Math.max(0, 1 - p);
    // Outer metallic/golden crescent
    ctx.strokeStyle = sl.crit ? '#ffe14d' : sl.golden ? '#ffd266' : '#e8f4fc';
    ctx.lineWidth = (sl.crit ? 7.5 : 5) * (1 - p * 0.55);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, sl.radius * (0.78 + p * 0.28), -0.95, 0.95);
    ctx.stroke();
    // Inner hot white core edge
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = (sl.crit ? 3 : 2) * (1 - p * 0.6);
    ctx.beginPath();
    ctx.arc(0, 0, sl.radius * (0.82 + p * 0.25), -0.75, 0.75);
    ctx.stroke();
    ctx.restore();
  }

  // 4. Dynamic thumb sweep ribbon (water stream vs scythe gleam!)
  if (fx.trail.length >= 2) {
    for (let i = 1; i < fx.trail.length; i++) {
      const a = fx.trail[i - 1];
      const b = fx.trail[i];
      const alpha = (b.life / b.maxLife) * 0.72;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle =
        b.mode === 'water' ? '#70e4ff' : b.hot ? '#ffe055' : '#f2f8ff';
      ctx.lineWidth = (b.mode === 'water' ? 6 : b.hot ? 7 : 5) * (b.life / b.maxLife);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 4.5. Tops of the crops just cut
  for (const c of fx.cuts) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (c.life / c.maxLife) * 2);
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    drawSlice(ctx, c.sprite, -c.size / 2, (-c.size * CUT_LINE) / 2, c.size, 0, CUT_LINE);
    ctx.restore();
  }

  // 5. Physical rotating particles (water drops, straw, golden chaff)
  drawParticles(ctx, fx.particles);

  // 6. Crops flying to the HUD, then texts
  drawOrbs(ctx, fx);
  drawFloatingTexts(ctx, fx.texts);
}
