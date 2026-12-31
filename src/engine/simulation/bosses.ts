/** Boss victories and odds of winning. */
import {
  ACTIVE_ITEM_ORDER,
  BEE_ORDER,
  BEES,
  BOSS_READY_MARGIN,
  BOSS_SKILL_FACTOR,
  MAX_BOSS_STARS,
  MILL_GOODS,
  SATCHEL_STARTER_PACK,
  getBossFightSeconds,
  getBossMaxHp,
  getBossRegenPerSecond,
} from '../config';
import type { BossId, BossOutlook, FieldEvent, GameState } from '../types';
import { openWaveIfReady } from './field';
import { addWaitingButterfly, getItemStock } from './items';
import { getEstimatedBossDps } from './stats';
import { isBossDefeated, isBossUnlocked } from './unlocks';

export function recordBossVictory(
  state: GameState,
  bossId: BossId,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): boolean {
  if (!isBossUnlocked(state, bossId)) return false;
  if (state.defeatedBosses.includes(bossId)) return false;
  state.defeatedBosses.push(bossId);
  if (bossId === 'amber_marmot') {
    // Unlock the Dew Chalice with 1 Pearl ready to harvest right away!
    state.pearlCharges = Math.max(1, state.pearlCharges);
    state.pearlTimer = 0;
  } else if (bossId === 'copper_fox') {
    // Unlock the Satchel with the starter pack recovered from the Copper Fox!
    for (const id of ACTIVE_ITEM_ORDER) {
      const bonus = SATCHEL_STARTER_PACK[id] ?? 0;
      if (bonus > 0) {
        state.itemStock[id] = getItemStock(state, id) + bonus;
      }
    }
    // The first Butterfly is a gift: the player meets it right away
    addWaitingButterfly(state);
  } else if (bossId === 'granary_rat_king') {
    // The first station of the Mill is a gift
    state.pearls += MILL_GOODS.flour.pearls;
    state.totalPearls += MILL_GOODS.flour.pearls;
  }
  for (const id of BEE_ORDER) {
    if (BEES[id].boss === bossId) state.bees[id] = { unlocked: true, deployed: true };
  }
  events.push({ kind: 'boss_defeat', bossId });
  openWaveIfReady(state, events, rng);
  return true;
}

/** Keeps the best rank reached against a Boss. Returns true when it improves. */
export function recordBossStars(
  state: GameState,
  bossId: BossId,
  stars: number,
  events: FieldEvent[] = [],
): boolean {
  const rank = Math.max(1, Math.min(MAX_BOSS_STARS, Math.floor(stars)));
  if (!isBossDefeated(state, bossId) || rank <= (state.bossStars[bossId] ?? 0)) return false;
  state.bossStars[bossId] = rank;
  events.push({ kind: 'boss_stars', bossId, stars: rank });
  return true;
}

/** Damage per second needed to beat a boss before its timer runs out. */
export function getBossRequiredDps(bossId: BossId): number {
  return getBossMaxHp(bossId) / getBossFightSeconds(bossId) + getBossRegenPerSecond(bossId);
}

/** `ready`: holding the thumb is enough. `tight`: weak points make the difference. */
export function getBossOutlook(state: GameState, bossId: BossId): BossOutlook {
  const required = getBossRequiredDps(bossId);
  if (getEstimatedBossDps(state) >= required * BOSS_READY_MARGIN) return 'ready';
  if (getEstimatedBossDps(state) * BOSS_SKILL_FACTOR >= required) return 'tight';
  return 'outmatched';
}
