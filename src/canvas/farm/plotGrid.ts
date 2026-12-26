// Plot tile grid (16 tiles), onboarding hint pill, and Bee helpers + Eternal Sap aura.

import { GRID_SIZE } from '../../engine/config';
import type { GameState } from '../../engine/types';
import { getSpriteCanvas, type SpriteId } from '../sprites';
import { drawContactShadow, drawTextPill, drawTileProgressBar } from './drawPrimitives';
import { getTileCenter } from './layout';
import type { BiomeVisualTheme, FarmLayout, TileFeedback } from './types';

export function renderPlotGrid(
  ctx: CanvasRenderingContext2D,
  layout: FarmLayout,
  state: GameState,
  getTileFx: (index: number) => TileFeedback,
  theme: BiomeVisualTheme,
  elapsed: number,
  reduced: boolean,
): void {
  const { gridX, gridY, tileSize, stride } = layout;

  for (const tile of state.currentRun.tiles) {
    const col = tile.index % GRID_SIZE;
    const row = Math.floor(tile.index / GRID_SIZE);
    const tx = gridX + col * stride;
    const ty = gridY + row * stride;
    const fxState = getTileFx(tile.index);

    if (tile.locked) {
      // Lush wild fallow patch waiting to be cleared
      ctx.fillStyle = theme.fallowDark;
      ctx.fillRect(tx, ty, tileSize, tileSize);
      ctx.fillStyle = theme.fallowMid;
      ctx.fillRect(tx + 2, ty + 2, tileSize - 4, tileSize - 5);
      // Subtle sunlit top lip
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(tx + 2, ty + 2, tileSize - 4, 2);
      // Grass tufts, clovers & pebbles
      ctx.fillStyle = theme.fallowTuft;
      const tuftOff = (tile.index * 7) % 10;
      ctx.fillRect(tx + 8 + tuftOff, ty + 12, 3, 6);
      ctx.fillRect(tx + 12 + tuftOff, ty + 14, 3, 4);
      ctx.fillRect(tx + tileSize - 16 - (tuftOff >> 1), ty + tileSize - 14, 3, 5);
      if (tile.index % 3 === 0) {
        ctx.fillStyle = '#aba08e';
        ctx.fillRect(tx + tileSize - 15, ty + 10, 6, 4);
        ctx.fillStyle = '#ccc2b0';
        ctx.fillRect(tx + tileSize - 14, ty + 10, 3, 2);
      } else if (tile.index % 4 === 1) {
        ctx.fillStyle = theme.flowerColors[tile.index % 3];
        ctx.fillRect(tx + 10, ty + tileSize - 14, 3, 3);
      }
      continue;
    }

    // Unlocked 2.5D beveled tilled soil bed (darkens dynamically when watered)
    const wet = fxState.wetness;
    const bedBorder = '#402514';
    const bedSoil =
      tile.stage === 'harvested' ? '#633d23' : wet > 0.15 ? '#59331a' : '#7c4e2c';
    const bedFurrow = wet > 0.15 ? '#472712' : '#663d20';
    const bedHighlight =
      wet > 0.15 ? 'rgba(130, 210, 245, 0.22)' : 'rgba(255, 224, 178, 0.14)';

    ctx.fillStyle = bedBorder;
    ctx.fillRect(tx, ty, tileSize, tileSize);
    ctx.fillStyle = bedSoil;
    ctx.fillRect(tx + 2, ty + 2, tileSize - 4, tileSize - 4);
    // Bevel top highlight & bottom shade
    ctx.fillStyle = bedHighlight;
    ctx.fillRect(tx + 2, ty + 2, tileSize - 4, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(tx + 2, ty + tileSize - 4, tileSize - 4, 2);

    // Textured horizontal furrows
    ctx.fillStyle = bedFurrow;
    const furrowStep = Math.floor((tileSize - 8) / 3);
    for (let f = 1; f <= 2; f++) {
      ctx.fillRect(tx + 5, ty + 4 + f * furrowStep, tileSize - 10, 2);
    }

    if (tile.stage !== 'harvested') {
      const ratio = tile.growth / tile.maxGrowth;
      const spriteId: SpriteId =
        tile.stage === 'mature'
          ? tile.cropId
          : ratio < 0.3
            ? 'seed'
            : ratio < 0.65
              ? 'sprout'
              : (`bud_${tile.cropId}` as SpriteId);

      // Special glowing aura behind mature golden or giant crops
      if (tile.stage === 'mature' && (tile.golden || tile.giant)) {
        const pulse = reduced ? 0.38 : 0.26 + 0.16 * Math.sin(elapsed * 5 + tile.index);
        ctx.fillStyle =
          tile.golden && tile.giant
            ? `rgba(255, 215, 95, ${pulse + 0.14})`
            : tile.golden
              ? `rgba(255, 224, 102, ${pulse})`
              : `rgba(145, 235, 110, ${pulse})`;
        ctx.fillRect(tx + 3, ty + 3, tileSize - 6, tileSize - 6);
      }

      // Ground contact shadow beneath the plant
      drawContactShadow(
        ctx,
        tx + tileSize / 2,
        ty + tileSize - 11,
        tileSize * (tile.stage === 'mature' ? 0.34 : 0.24),
        4,
      );

      const sway =
        !reduced && tile.stage === 'mature'
          ? Math.sin(elapsed * 3.1 + tile.index * 0.75) * 1.5
          : 0;
      const giantScale = tile.giant && tile.stage === 'mature' ? 1.18 : 1;
      // Elastic squash & stretch on hit/water + cascade pop-in on new wave
      const popScale =
        fxState.spawnPop > 0 && fxState.spawnPop <= 1
          ? Math.max(0.25, 1 - fxState.spawnPop * 0.65)
          : 1;
      const squashX = 1 + fxState.bounce * 0.16;
      const stretchY = 1 - fxState.bounce * 0.08 + Math.sin(fxState.bounce * Math.PI) * 0.22;
      const baseDraw = (tileSize - 4) * giantScale * popScale;
      const drawW = Math.floor(baseDraw * squashX);
      const drawH = Math.floor(baseDraw * stretchY);
      const dx = Math.floor(tx + (tileSize - drawW) / 2 + sway);
      const dy = Math.floor(ty + tileSize - 9 - drawH - fxState.bounce * 4);

      ctx.drawImage(getSpriteCanvas(spriteId), dx, dy, drawW, drawH);

      // Subtle animated sparkle on ready-to-harvest mature crops
      if (tile.stage === 'mature' && !reduced) {
        const sparkPhase = (elapsed * 2.2 + tile.index * 0.9) % 3.2;
        if (sparkPhase < 0.8) {
          const alpha = Math.sin((sparkPhase / 0.8) * Math.PI);
          const sx = tx + 8 + ((tile.index * 13) % Math.max(8, tileSize - 18));
          const sy = ty + 8;
          ctx.fillStyle = `rgba(255, 250, 210, ${alpha * 0.9})`;
          ctx.fillRect(sx, sy - 2, 2, 6);
          ctx.fillRect(sx - 2, sy, 6, 2);
        }
      }

      // Crisp mini badge on mature Giant / Golden crops
      if (tile.stage === 'mature' && (tile.giant || tile.golden)) {
        const badgeText = tile.golden && tile.giant ? '★12' : tile.golden ? '★×4' : '×3';
        const badgeW = badgeText.length > 2 ? 23 : 18;
        ctx.fillStyle = tile.golden ? '#7a4b12' : '#2f541d';
        ctx.fillRect(tx + tileSize - badgeW - 3, ty + 3, badgeW, 12);
        ctx.strokeStyle = tile.golden ? '#ffe066' : '#a8e878';
        ctx.lineWidth = 1;
        ctx.strokeRect(tx + tileSize - badgeW - 3, ty + 3, badgeW, 12);
        ctx.font = '800 9px ui-rounded, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = tile.golden ? '#fff2b2' : '#e0ffbd';
        ctx.fillText(badgeText, tx + tileSize - badgeW / 2 - 3, ty + 9.5);
      }

      // Hit flash
      if (fxState.flash > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${fxState.flash * 0.55})`;
        ctx.fillRect(tx + 3, ty + 3, tileSize - 6, tileSize - 6);
      }

      // Clean mini progress bar (blue-cyan growth / golden HP)
      const barW = tileSize - 10;
      const barX = tx + 5;
      const barY = ty + tileSize - 8;
      if (tile.stage === 'growing') {
        drawTileProgressBar(ctx, barX, barY, barW, ratio, '#57c4e5', '#b8f0ff');
      } else if (tile.hp < tile.maxHp) {
        drawTileProgressBar(ctx, barX, barY, barW, tile.hp / tile.maxHp, '#f4c84b', '#fff5bf', 2);
      }
    }
  }

  // Gentle onboarding hint for brand-new players (< 3 harvests)
  if (state.allRun.totalLifetimeHarvests < 3) {
    const firstUnlocked = state.currentRun.tiles.find((t) => !t.locked);
    if (firstUnlocked) {
      const { cx, cy } = getTileCenter(layout, firstUnlocked.index);
      const bob = reduced ? 0 : Math.sin(elapsed * 5) * 3;
      const hint =
        firstUnlocked.stage === 'mature' ? 'Maintiens pour faucher !' : 'Maintiens pour arroser';
      const pillY = cy - tileSize * 0.72 + bob;
      drawTextPill(ctx, {
        x: cx,
        y: pillY,
        text: hint,
        font: '800 11px ui-rounded, system-ui, sans-serif',
        textColor: '#fff6d6',
        bg: 'rgba(58, 38, 24, 0.92)',
        borderColor: '#f4c84b',
        borderWidth: 1.5,
        padX: 18,
        height: 22,
      });
    }
  }
}

export function renderBeeHelpers(
  ctx: CanvasRenderingContext2D,
  layout: FarmLayout,
  state: GameState,
  eternalSap: boolean,
  elapsed: number,
  reduced: boolean,
): void {
  const { gridX, gridY, stride, tileGap, tileSize } = layout;

  for (const helper of state.currentRun.helpers) {
    const hx = gridX + helper.x * stride - tileGap / 2;
    const baseHy = gridY + helper.y * stride - tileGap / 2;
    const bob = reduced ? 0 : Math.sin(elapsed * 8 + helper.x) * 3;
    const beeSize = Math.floor(tileSize * 0.64);
    drawContactShadow(ctx, hx, baseHy + beeSize * 0.45, 7, 2.5);
    if (eternalSap && !reduced) {
      ctx.fillStyle = 'rgba(186, 242, 255, 0.35)';
      ctx.beginPath();
      ctx.arc(hx, baseHy + bob, beeSize * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.drawImage(
      getSpriteCanvas('bee'),
      Math.floor(hx - beeSize / 2),
      Math.floor(baseHy + bob - beeSize / 2),
      beeSize,
      beeSize,
    );
  }
}
