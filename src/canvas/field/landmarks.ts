/** Tappable field landmarks (Mill, Hive, Market, Amber Stone, Boss at the gate): placement, badges and drawing. */
import {
  hasAnyHiveAction,
  hasAnyMillAction,
  getBlockingBoss,
  getWaveQuota,
  hasAnyPrestigeAction,
  isHiveUnlocked,
  isMarketUnlocked,
  isMillUnlocked,
  isPrestigeUnlocked,
} from '../../engine/simulation';
import type { BossId, GameState, MenuIconId } from '../../engine/types';
import { getBossSpriteCanvas } from '../bossSprites';
import { drawGlow } from '../sprites/recolor';
import { getMillBox, getTreeBox, type FieldLayout } from './layout';

/** What a tap on a landmark opens: a menu screen, or the Boss arena. */
export type LandmarkTarget = MenuIconId | 'boss';

interface Landmark {
  screen: LandmarkTarget;
  x: number;
  y: number;
  w: number;
  h: number;
  badge: boolean;
}

/** Boss standing at the gate: the harvests of the wave are done, and only the fight is left. */
function getBossAtGate(state: GameState): BossId | null {
  if (state.currentWave !== state.maxWaveUnlocked) return null;
  if (state.waveProgress < getWaveQuota(state, state.currentWave)) return null;
  return getBlockingBoss(state);
}

const BOSS_SIZE = 50;

export function getLandmarks(layout: FieldLayout, state: GameState): Landmark[] {
  const { width, height, fenceX, fenceY, fenceW, fenceH, pathCx } = layout;
  if (width <= 0 || height <= 0) return [];
  const list: Landmark[] = [];

  if (getBossAtGate(state)) {
    list.push({
      screen: 'boss',
      x: pathCx - BOSS_SIZE / 2,
      y: fenceY - BOSS_SIZE - 9,
      w: BOSS_SIZE,
      h: BOSS_SIZE,
      badge: false,
    });
  }

  // 1. Windmill (top-right — already in scenic backdrop, always tappable!)
  const mill = getMillBox(layout);
  list.push({
    screen: 'mill',
    x: mill.x,
    y: mill.y,
    w: mill.size,
    h: mill.size,
    badge: isMillUnlocked(state) && hasAnyMillAction(state),
  });

  // 2. Straw Beehive (top-left beside Mother Tree, appears once Hive unlocked)
  if (isHiveUnlocked(state)) {
    const tree = getTreeBox(layout);
    list.push({
      screen: 'hive',
      x: tree.x + 46,
      y: tree.y + 34,
      w: 28,
      h: 30,
      badge: hasAnyHiveAction(state),
    });
  }

  const southY = Math.min(height - 52, fenceY + fenceH + 6);

  // 3. Village Market Stall (bottom-left of footpath, appears once Market unlocked)
  if (isMarketUnlocked(state)) {
    list.push({
      screen: 'market',
      x: Math.max(10, fenceX + 2),
      y: southY,
      w: 40,
      h: 34,
      badge: false, // Something is nearly always for sale: a dot would never go out
    });
  }

  // 4. Amber Obelisk Stone (bottom-right of footpath, appears once Prestige unlocked)
  if (isPrestigeUnlocked(state)) {
    list.push({
      screen: 'prestige',
      x: Math.min(width - 46, fenceX + fenceW - 38),
      y: southY - 2,
      w: 32,
      h: 36,
      badge: hasAnyPrestigeAction(state),
    });
  }

  return list;
}

function drawBossAtGate(
  ctx: CanvasRenderingContext2D,
  { x, y, w, h }: Landmark,
  elapsed: number,
  state: GameState,
  reduced: boolean,
): void {
  const bossId = getBossAtGate(state);
  if (!bossId) return;
  const cx = x + w / 2;
  const breath = reduced ? 0 : Math.sin(elapsed * 3);
  drawGlow(ctx, cx, y + h * 0.6, w * 0.95, '255, 92, 48', 0.55 + breath * 0.1);
  ctx.fillStyle = 'rgba(20, 10, 6, 0.4)';
  ctx.beginPath();
  ctx.ellipse(cx, y + h - 2, w * 0.36, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const stretch = breath * 1.5;
  ctx.drawImage(getBossSpriteCanvas(bossId), x - stretch / 2, y - stretch, w + stretch, h + stretch);
  // Bobbing exclamation mark
  const mx = Math.round(cx) - 5;
  const my = Math.round(y - 15 + (reduced ? 0 : Math.abs(Math.sin(elapsed * 4)) * -4));
  ctx.fillStyle = '#3a0d08';
  ctx.fillRect(mx, my, 11, 15);
  ctx.fillStyle = '#e8412c';
  ctx.fillRect(mx + 1, my + 1, 9, 13);
  ctx.fillStyle = '#fff4d8';
  ctx.fillRect(mx + 4, my + 3, 3, 5);
  ctx.fillRect(mx + 4, my + 10, 3, 2);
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
    if (lm.screen === 'boss') {
      drawBossAtGate(ctx, lm, elapsed, state, reduced);
    } else if (lm.screen === 'hive') {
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
    } else if (lm.screen === 'market') {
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
    } else if (lm.screen === 'prestige') {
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
