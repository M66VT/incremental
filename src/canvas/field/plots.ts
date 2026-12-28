/** Draws one plot: soil, crop, growth bar and HP bar, or wild meadow while it is locked. */
import { GRID_SIZE } from '../../engine/config';
import type { PlotState } from '../../engine/types';
import type { FieldLayout } from '../backdrop';
import type { PlotSpring } from '../effects/pools';
import { getFlashSprite, getSprite, type SpriteId } from '../sprites';
import { drawWildMeadowProp } from './meadowProps';

export function drawPlot(
  ctx: CanvasRenderingContext2D,
  layout: FieldLayout,
  plot: PlotState,
  index: number,
  sp: PlotSpring,
  elapsed: number,
  reduced: boolean,
): void {
  const { gridX, gridY, tileSize, stride } = layout;
  const col = index % GRID_SIZE;
  const row = Math.floor(index / GRID_SIZE);
  const x = gridX + col * stride;
  const y = gridY + row * stride;
  const cx = x + tileSize / 2;

  if (!plot.unlocked) {
    // Seamless wild terrain-vague props (NO visible grid borders — blends naturally into the meadow!)
    drawWildMeadowProp(ctx, x, y, tileSize, index, elapsed, reduced);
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
    const glint = reduced ? 0.6 : 0.4 + 0.6 * Math.abs(Math.sin(elapsed * 4 + index));
    ctx.fillStyle = `rgba(215, 248, 255, ${(wet * 0.55 * glint).toFixed(3)})`;
    ctx.fillRect(x + 6, y + 6, 4, 2);
    ctx.fillRect(x + tileSize - 11, y + tileSize - 9, 3, 2);
  }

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
      : Math.sin(elapsed * (plot.giant ? 2.0 : 2.6) + index * 0.7) *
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
      const phase = (elapsed * 0.85 + index * 0.37 + m * 0.33) % 1;
      const mx = cx + Math.sin(elapsed * 2.4 + m * 2.1 + index) * (tileSize * 0.34);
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
