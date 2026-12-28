/** Draws the pooled field effects above the plots. */
import { getSprite } from '../sprites';
import { drawParticles } from '../vfx';
import type { EffectPools, FloatingText } from './pools';

/** Smooth, frameless rounded floating texts (sub-pixel silky glide + rounded warm stroke) */
function drawFloatingTexts(ctx: CanvasRenderingContext2D, texts: FloatingText[]): void {
  for (const t of texts) {
    const p = 1 - t.life / t.maxLife;
    // Soft elastic pop-in during first 14%, then serene glide & smooth fade on final 35%
    const pop =
      p < 0.14
        ? 0.72 + Math.sin((p / 0.14) * (Math.PI * 0.5)) * 0.36
        : 1.08 - (p - 0.14) * 0.12;
    const alpha = p > 0.65 ? Math.max(0, 1 - (p - 0.65) / 0.35) : 1;

    ctx.save();
    ctx.globalAlpha = alpha * alpha * (3 - 2 * alpha); // smoothstep fade!
    ctx.translate(t.x, t.y);
    ctx.scale(t.scale * pop, t.scale * pop);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.textBaseline = 'middle';

    if (t.glowColor) {
      ctx.shadowColor = t.glowColor;
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 1;
    } else {
      ctx.shadowColor = 'rgba(26, 12, 4, 0.35)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 1.5;
    }

    if (t.kind === 'harvest') {
      ctx.font = '800 14px "SF Pro Rounded", "Nunito", ui-rounded, system-ui, sans-serif';
      const textW = ctx.measureText(t.text).width;
      const iconSize = 14;
      const gap = 3;
      const totalW = iconSize + gap + textW;
      const leftX = -totalW / 2;

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        getSprite(t.crop === 'apple' ? 'apple' : 'wheat'),
        leftX,
        -iconSize / 2 - 0.5,
        iconSize,
        iconSize,
      );

      ctx.textAlign = 'left';
      ctx.lineWidth = 3.4;
      ctx.strokeStyle = 'rgba(48, 25, 10, 0.88)';
      ctx.strokeText(t.text, leftX + iconSize + gap, 0);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, leftX + iconSize + gap, 0);
    } else if (t.kind === 'callout') {
      ctx.font = '800 12px "SF Pro Rounded", "Nunito", ui-rounded, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = 'rgba(42, 22, 8, 0.85)';
      ctx.strokeText(t.text, 0, 0);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, 0, 0);
    } else if (t.kind === 'crit') {
      ctx.font = '900 18px "SF Pro Rounded", "Nunito", ui-rounded, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4.4;
      ctx.strokeStyle = 'rgba(62, 6, 6, 0.94)';
      ctx.strokeText(t.text, 0, 0);
      ctx.fillStyle = '#ff2929';
      ctx.fillText(t.text, 0, 0.6);
      ctx.fillStyle = '#ff7b54';
      ctx.fillText(t.text, 0, -0.8);
    } else {
      ctx.font = '700 11px "SF Pro Rounded", "Nunito", ui-rounded, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = 'rgba(46, 14, 10, 0.78)';
      ctx.strokeText(t.text, 0, 0);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, 0, 0);
    }

    ctx.restore();
  }
}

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

  // 5. Physical rotating particles (water drops, straw, golden chaff)
  drawParticles(ctx, fx.particles);

  // 6. Magnetic golden wheat orbs flying to the HUD
  for (const o of fx.orbs) {
    const t = Math.min(1, o.t);
    const ease = t * t * (3 - 2 * t);
    const inv = 1 - ease;
    const x = inv * inv * o.x0 + 2 * inv * ease * o.cx + ease * ease * o.tx;
    const y = inv * inv * o.y0 + 2 * inv * ease * o.cy + ease * ease * o.ty;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 224, 92, 0.35)';
    ctx.beginPath();
    ctx.arc(x, y, o.size * 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3b2108';
    ctx.fillRect(x - o.size / 2 - 1, y - o.size / 2 - 1, o.size + 2, o.size + 2);
    ctx.fillStyle = o.color;
    ctx.fillRect(x - o.size / 2, y - o.size / 2, o.size, o.size);
    ctx.fillStyle = '#fffce0';
    ctx.fillRect(x - o.size / 2, y - o.size / 2, 2, 2);
    ctx.restore();
  }

  drawFloatingTexts(ctx, fx.texts);
}
