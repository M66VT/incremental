/** Draws one plot: soil, crop, growth bar and HP bar, or wild meadow while it is locked. */
import { GRID_SIZE } from '../../engine/config';
import type { PlotState } from '../../engine/types';
import { toneIn, type ZoneTheme } from '../backdrop/themes';
import type { PlotSpring } from '../effects/pools';
import { getFlashSprite, getGoldenSprite, getSprite, type SpriteId } from '../sprites';
import { GOLDEN_PAD, drawGlow } from '../sprites/recolor';
import { drawCutCrop, getRipeSpriteSize } from './cropCut';
import type { FieldLayout } from './layout';
import { drawWildMeadowProp } from './meadowProps';
import { drawSparkle } from './sparkle';

interface PlotLook {
  theme: ZoneTheme;
  elapsed: number;
  reduced: boolean;
  /** Golden plot chosen by the player. */
  gilded: boolean;
  /** Strength of the Harvest Frenzy, from 0 to 1. */
  frenzy: number;
}

/** The soil keeps most of its brown at night, so that every crop stands out from it. */
const SOIL_SHADE_SHARE = 0.45;

function drawBed(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  index: number,
  wet: number,
  { theme, elapsed, reduced, gilded }: PlotLook,
): void {
  const tone = (hex: string) => toneIn(theme, hex, SOIL_SHADE_SHARE);
  // Soft shadow, then the timber curb (gold leaf on golden plots)
  ctx.fillStyle = 'rgba(28, 18, 8, 0.28)';
  ctx.fillRect(x - 1, y + 2, size + 2, size + 1);
  ctx.fillStyle = gilded ? '#7a4608' : tone(wet > 0.35 ? '#2e170a' : '#472814');
  ctx.fillRect(x - 1, y - 1, size + 2, size + 2);
  ctx.fillStyle = gilded ? '#f0b52e' : tone('#9c6838');
  ctx.fillRect(x, y, size, size);
  if (gilded) {
    ctx.fillStyle = '#ffe588';
    ctx.fillRect(x, y, size, 1);
    ctx.fillRect(x, y, 1, size);
  }
  const rim = gilded ? 3 : 2;
  const soil = wet > 0.55 ? '#593319' : wet > 0.2 ? '#734424' : '#8c5832';
  ctx.fillStyle = gilded ? (wet > 0.55 ? '#6b430f' : wet > 0.2 ? '#875514' : '#a06a1c') : tone(soil);
  ctx.fillRect(x + rim, y + rim, size - rim * 2, size - rim * 2);
  // Corner stakes
  const stake = gilded ? 5 : 3;
  ctx.fillStyle = gilded ? '#fff0a0' : tone('#c99357');
  ctx.fillRect(x, y, stake, stake);
  ctx.fillRect(x + size - stake, y, stake, stake);
  ctx.fillRect(x, y + size - stake, stake, stake);
  ctx.fillRect(x + size - stake, y + size - stake, stake, stake);

  // Tilled furrows, with gold dust on golden plots
  ctx.fillStyle = gilded ? '#6e4308' : tone(wet > 0.45 ? '#422410' : '#6e4021');
  const step = Math.max(8, Math.floor(size / 4));
  for (let fy = y + 6; fy < y + size - 5; fy += step) ctx.fillRect(x + 4, fy, size - 8, 2);
  if (gilded) {
    ctx.fillStyle = '#ffd75a';
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(x + 7 + ((i * 17 + index * 5) % (size - 14)), y + 9 + ((i * 11 + index * 7) % (size - 18)), 2, 1);
    }
    // A gleam runs along the frame
    if (!reduced) {
      const p = ((elapsed * 0.45 + index * 0.13) % 1) * 2;
      const at = Math.round((p % 1) * (size - 8));
      ctx.fillStyle = '#ffffff';
      if (p < 1) ctx.fillRect(x + at, y, 8, 2);
      else ctx.fillRect(x + size - 2, y + at, 2, 8);
    }
  }

  // Sheen of freshly watered soil
  if (wet > 0.12) {
    ctx.fillStyle = `rgba(115, 224, 255, ${(wet * 0.22).toFixed(3)})`;
    ctx.fillRect(x + 3, y + 3, size - 6, size - 6);
    const glint = reduced ? 0.6 : 0.4 + 0.6 * Math.abs(Math.sin(elapsed * 4 + index));
    ctx.fillStyle = `rgba(215, 248, 255, ${(wet * 0.55 * glint).toFixed(3)})`;
    ctx.fillRect(x + 6, y + 6, 4, 2);
    ctx.fillRect(x + size - 11, y + size - 9, 3, 2);
  }
}

export function drawPlot(
  ctx: CanvasRenderingContext2D,
  layout: FieldLayout,
  plot: PlotState,
  index: number,
  sp: PlotSpring,
  look: PlotLook,
): void {
  const { theme, elapsed, reduced, frenzy } = look;
  const { gridX, gridY, tileSize, stride } = layout;
  const x = gridX + (index % GRID_SIZE) * stride;
  const y = gridY + Math.floor(index / GRID_SIZE) * stride;
  const cx = x + tileSize / 2;

  if (!plot.unlocked) {
    // No visible grid before the plot is cleared: it blends into the meadow
    drawWildMeadowProp(ctx, x, y, tileSize, index, elapsed, reduced, (hex) => toneIn(theme, hex));
    return;
  }

  const wet = plot.wetness;
  drawBed(ctx, x, y, tileSize, index, wet, look);

  const growthRatio = plot.maxGrowth > 0 ? Math.min(1, plot.growth / plot.maxGrowth) : 1;

  // Select crisp Neo-Pixel sprite + continuous organic scale for each crop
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
      spriteId = `bud_${plot.crop}`;
      baseScale = 0.78 + (growthRatio - 0.62) * 0.55;
    }
  } else {
    spriteId = plot.crop;
  }

  // Gentle living breeze sway on growing & mature plants (Giant plants sway slightly slower & heavier!)
  const breeze =
    reduced || plot.stage === 'stubble'
      ? 0
      : Math.sin(elapsed * (plot.giant ? 2.0 : 2.6) + index * 0.7) *
        (plot.stage === 'mature' ? (plot.giant ? 0.04 : 0.055) : 0.035);

  const ripe = plot.stage === 'mature';
  const spriteSize = ripe
    ? getRipeSpriteSize(plot.crop, plot.giant, tileSize)
    : Math.floor(tileSize * 0.88 * baseScale);
  const pivotY = y + tileSize - 6;
  const golden = ripe && plot.golden;

  // Halo behind ripe crops: gold for golden ones, embers during a Frenzy
  if (golden) {
    const pulse = reduced ? 0.8 : 0.72 + 0.18 * Math.sin(elapsed * 3.2 + index);
    drawGlow(ctx, cx, pivotY - spriteSize * 0.45, spriteSize * 0.82, '255, 214, 74', pulse);
  } else if (ripe && frenzy > 0) {
    const pulse = reduced ? 0.4 : 0.36 + 0.12 * Math.sin(elapsed * 8 + index * 0.9);
    drawGlow(ctx, cx, pivotY - spriteSize * 0.42, spriteSize * 0.72, '255, 158, 56', pulse * frenzy);
  }

  // Heavier, wider contact shadow beneath Giant crops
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
  const drawTop = -spriteSize + 3;
  // A struck crop opens at its stem and leans over, a little more with each hit
  const cut = ripe && plot.maxHp > 0 ? 1 - Math.max(0, plot.hp / plot.maxHp) : 0;
  const drawCrop = (sprite: HTMLCanvasElement, pad: number) => {
    const size = spriteSize + pad * 2;
    if (cut > 0) drawCutCrop(ctx, sprite, -size / 2, drawTop - pad, size, cut, index % 2 === 0 ? 1 : -1);
    else ctx.drawImage(sprite, -size / 2, drawTop - pad, size, size);
  };
  if (golden) {
    // The golden sprite is a little larger, to hold its bright rim
    const sprite = getGoldenSprite(spriteId);
    const pad = (spriteSize * GOLDEN_PAD) / (sprite.width - GOLDEN_PAD * 2);
    drawCrop(sprite, pad);
  } else {
    drawCrop(getSprite(spriteId), 0);
  }

  // Pixel-perfect warm-white silhouette flash on hit / bloom (zero background bleed!)
  if (sp.flash > 0.08) {
    ctx.globalAlpha = Math.min(1, sp.flash * 0.9);
    drawCrop(getFlashSprite(spriteId), 0);
  }
  ctx.restore();

  if (golden) {
    for (let m = 0; m < 3; m++) {
      const phase = reduced ? 0.5 : (elapsed * 0.7 + index * 0.29 + m / 3) % 1;
      const turn = Math.floor(elapsed * 0.7 + index * 0.29 + m / 3) * 1.7 + m * 2.2 + index;
      drawSparkle(
        ctx,
        cx + Math.cos(turn) * spriteSize * 0.42,
        pivotY - spriteSize * (0.5 + 0.4 * Math.sin(turn * 1.3)),
        5,
        Math.sin(phase * Math.PI),
      );
    }
  }

  // Subtle rising leaf motes around ripe Giant crops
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
      sp.flash > 0.25 || golden ? '#fffbe0' : plot.giant ? '#82eb68' : '#ffe052';
    ctx.fillRect(barX, barY, Math.round(barW * hpFrac), barH);
  }
}
