/** Tappable field landmarks (Mill, Hive, Market, Amber Stone, Dew Barrel): placement, badges and drawing. */
import {
  getBarrelFillFraction,
  getBarrelPearls,
  hasAnyHiveAction,
  hasAnyMillAction,
  hasAnyPrestigeAction,
  isBarrelFull,
  isHiveUnlocked,
  isMarketUnlocked,
  isMillUnlocked,
  isPrestigeUnlocked,
  isShopUnlocked,
} from '../../engine/simulation';
import type { GameState, MenuIconId } from '../../engine/types';
import type { FieldLayout } from '../backdrop';

/** A landmark opens its menu screen, except the Barrel, which is emptied on the spot. */
export type LandmarkId = MenuIconId | 'barrel';

interface Landmark {
  id: LandmarkId;
  x: number;
  y: number;
  w: number;
  h: number;
  badge: boolean;
}

export function getLandmarks(layout: FieldLayout, state: GameState): Landmark[] {
  const { width, height, fenceX, fenceY, fenceW, fenceH } = layout;
  if (width <= 0 || height <= 0) return [];
  const list: Landmark[] = [];

  // 1. Windmill (top-right — already in scenic backdrop, always tappable!)
  const millSize = 66;
  const millX = Math.min(width - millSize - 4, fenceX + fenceW - millSize + 10);
  const millY = Math.max(2, fenceY - 58);
  list.push({
    id: 'mill',
    x: millX,
    y: millY,
    w: millSize,
    h: millSize,
    badge: isMillUnlocked(state) && hasAnyMillAction(state),
  });

  // 2. Straw Beehive (top-left beside Mother Tree, appears once Hive unlocked)
  if (isHiveUnlocked(state)) {
    const treeX = Math.max(4, fenceX - 10);
    const treeY = Math.max(4, fenceY - 56);
    list.push({
      id: 'hive',
      x: treeX + 46,
      y: treeY + 34,
      w: 28,
      h: 30,
      badge: hasAnyHiveAction(state),
    });
  }

  const southY = Math.min(height - 52, fenceY + fenceH + 6);

  // 3. Village Market Stall (bottom-left of footpath, appears once Market unlocked)
  if (isMarketUnlocked(state)) {
    list.push({
      id: 'market',
      x: Math.max(10, fenceX + 2),
      y: southY,
      w: 40,
      h: 34,
      badge: false, // Something is nearly always for sale: a dot would never go out,
    });
  }

  // 4. Amber Obelisk Stone (bottom-right of footpath, appears once Prestige unlocked)
  if (isPrestigeUnlocked(state)) {
    list.push({
      id: 'prestige',
      x: Math.min(width - 46, fenceX + fenceW - 38),
      y: southY - 2,
      w: 32,
      h: 36,
      badge: hasAnyPrestigeAction(state),
    });
  }

  // 5. Dew Barrel (right of the footpath, near the vial, appears once the Dew Shop is unlocked)
  if (isShopUnlocked(state)) {
    list.push({
      id: 'barrel',
      ...getBarrelRect(layout),
      badge: isBarrelFull(state),
    });
  }

  return list;
}

export function getBarrelRect(layout: FieldLayout): { x: number; y: number; w: number; h: number } {
  const { height, fenceY, fenceH, pathCx } = layout;
  return { x: pathCx + 40, y: Math.min(height - 52, fenceY + fenceH + 6), w: 28, h: 34 };
}

function drawBarrel(ctx: CanvasRenderingContext2D, x: number, y: number, state: GameState): void {
  // Ground shadow
  ctx.fillStyle = 'rgba(20, 12, 6, 0.25)';
  ctx.fillRect(x + 2, y + 30, 25, 4);
  // Staves
  ctx.fillStyle = '#24140a';
  ctx.fillRect(x + 3, y + 5, 22, 27);
  ctx.fillRect(x + 1, y + 11, 26, 15);
  ctx.fillStyle = '#7d4d27';
  ctx.fillRect(x + 4, y + 6, 20, 25);
  ctx.fillRect(x + 2, y + 12, 24, 13);
  ctx.fillStyle = '#a86b38';
  ctx.fillRect(x + 6, y + 8, 5, 22);
  ctx.fillStyle = '#5c361a';
  ctx.fillRect(x + 19, y + 8, 5, 22);
  // Glass gauge: the dew rises with the wait
  const level = Math.round(16 * getBarrelFillFraction(state));
  ctx.fillStyle = '#24140a';
  ctx.fillRect(x + 10, y + 11, 8, 18);
  ctx.fillStyle = '#123a4d';
  ctx.fillRect(x + 11, y + 12, 6, 16);
  ctx.fillStyle = '#2cc0eb';
  ctx.fillRect(x + 11, y + 28 - level, 6, level);
  ctx.fillStyle = '#b9f6ff';
  if (level > 1) ctx.fillRect(x + 11, y + 28 - level, 6, 1);
  // Iron hoops and rim
  ctx.fillStyle = '#8d97a0';
  ctx.fillRect(x + 4, y + 8, 20, 2);
  ctx.fillRect(x + 4, y + 29, 20, 2);
  ctx.fillStyle = '#24140a';
  ctx.fillRect(x + 4, y + 3, 20, 3);
  ctx.fillStyle = '#c98a4b';
  ctx.fillRect(x + 5, y + 4, 18, 1);

  const pearls = getBarrelPearls(state);
  if (pearls <= 0) return;
  ctx.font = '800 12px "SF Pro Rounded", "Nunito", ui-rounded, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = 'rgba(10, 32, 46, 0.9)';
  ctx.strokeText(`+${pearls}`, x + 13, y);
  ctx.fillStyle = '#aef6ff';
  ctx.fillText(`+${pearls}`, x + 13, y);
}

export function drawLandmarks(
  ctx: CanvasRenderingContext2D,
  layout: FieldLayout,
  elapsed: number,
  state: GameState,
  reduced: boolean,
): void {
  const landmarks = getLandmarks(layout, state);
  const bob = reduced ? 0 : Math.round(Math.sin(elapsed * 4.5) * 1.5);

  for (const lm of landmarks) {
    if (lm.id === 'barrel') {
      drawBarrel(ctx, Math.round(lm.x), Math.round(lm.y), state);
    } else if (lm.id === 'hive') {
      const x = Math.round(lm.x);
      const y = Math.round(lm.y);
      // Ground shadow
      ctx.fillStyle = 'rgba(20, 12, 6, 0.25)';
      ctx.beginPath();
      ctx.ellipse(x + 14, y + 27, 11, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Wooden trestle legs
      ctx.fillStyle = '#4f2f18';
      ctx.fillRect(x + 6, y + 21, 3, 6);
      ctx.fillRect(x + 19, y + 21, 3, 6);
      ctx.fillStyle = '#7a4b26';
      ctx.fillRect(x + 4, y + 19, 20, 3);
      // Straw skep hive dome
      ctx.fillStyle = '#24140a';
      ctx.fillRect(x + 7, y + 4, 14, 16);
      ctx.fillRect(x + 5, y + 8, 18, 12);
      ctx.fillStyle = '#e0a938';
      ctx.fillRect(x + 8, y + 5, 12, 14);
      ctx.fillRect(x + 6, y + 9, 16, 10);
      // Straw coil bands
      ctx.fillStyle = '#b57b1b';
      ctx.fillRect(x + 6, y + 11, 16, 1.5);
      ctx.fillRect(x + 6, y + 15, 16, 1.5);
      ctx.fillStyle = '#ffdf78';
      ctx.fillRect(x + 8, y + 6, 8, 2);
      // Entrance hole
      ctx.fillStyle = '#24140a';
      ctx.fillRect(x + 12, y + 14, 4, 5);
    } else if (lm.id === 'market') {
      const x = Math.round(lm.x);
      const y = Math.round(lm.y);
      // Ground shadow
      ctx.fillStyle = 'rgba(20, 12, 6, 0.25)';
      ctx.fillRect(x + 2, y + 30, 36, 4);
      // Wooden counter & posts
      ctx.fillStyle = '#24140a';
      ctx.fillRect(x + 3, y + 10, 34, 21);
      ctx.fillStyle = '#7d4d27';
      ctx.fillRect(x + 5, y + 20, 30, 10);
      ctx.fillStyle = '#a86b38';
      ctx.fillRect(x + 5, y + 20, 30, 3);
      ctx.fillStyle = '#5c361a';
      ctx.fillRect(x + 5, y + 10, 3, 20);
      ctx.fillRect(x + 32, y + 10, 3, 20);
      // Little wheat & apple crates on counter
      ctx.fillStyle = '#f2c84b';
      ctx.fillRect(x + 10, y + 16, 7, 4);
      ctx.fillStyle = '#d94538';
      ctx.fillRect(x + 21, y + 16, 7, 4);
      // Striped red & cream awning
      ctx.fillStyle = '#24140a';
      ctx.fillRect(x + 1, y + 2, 38, 10);
      for (let s = 0; s < 6; s++) {
        ctx.fillStyle = s % 2 === 0 ? '#c43729' : '#f5ebd6';
        ctx.fillRect(x + 2 + s * 6, y + 3, 6, 8);
      }
    } else if (lm.id === 'prestige') {
      const x = Math.round(lm.x);
      const y = Math.round(lm.y);
      // Warm amber ground aura when ready
      if (lm.badge) {
        ctx.fillStyle = 'rgba(245, 185, 55, 0.28)';
        ctx.beginPath();
        ctx.ellipse(x + 16, y + 31, 16, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Stone plinth
      ctx.fillStyle = '#24140a';
      ctx.fillRect(x + 5, y + 25, 22, 9);
      ctx.fillStyle = '#736558';
      ctx.fillRect(x + 6, y + 26, 20, 7);
      ctx.fillStyle = '#99897a';
      ctx.fillRect(x + 6, y + 26, 20, 2);
      // Carved Amber Obelisk monolith
      ctx.fillStyle = '#24140a';
      ctx.fillRect(x + 9, y + 4, 14, 22);
      ctx.fillRect(x + 12, y + 1, 8, 4);
      ctx.fillStyle = '#c47112';
      ctx.fillRect(x + 10, y + 5, 12, 20);
      ctx.fillStyle = '#f2b233';
      ctx.fillRect(x + 11, y + 5, 6, 18);
      ctx.fillStyle = '#fff0a8';
      ctx.fillRect(x + 14, y + 8, 3, 9);
    }

    // Crisp bobbing green action dot when something is ready at this landmark!
    if (lm.badge) {
      const dotX = Math.round(lm.x + lm.w - 6);
      const dotY = Math.round(lm.y + 4 + bob);
      ctx.fillStyle = '#1a0d06';
      ctx.fillRect(dotX - 4, dotY - 4, 9, 9);
      ctx.fillStyle = '#5bd446';
      ctx.fillRect(dotX - 3, dotY - 3, 7, 7);
      ctx.fillStyle = '#d4ffbf';
      ctx.fillRect(dotX - 2, dotY - 2, 2, 2);
    }
  }
}
