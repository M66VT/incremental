/** Boss victories and odds of winning. */
import { ACTIVE_ITEM_ORDER, BOSSES, BOSS_FAST_STRIKES_PER_SECOND, SATCHEL_STARTER_PACK } from '../config';
import type { BossId, BossOutlook, FieldEvent, GameState } from '../types';
import { getItemStock } from './items';
import { stopMillStations } from './mill';
import { getEstimatedBossDps } from './stats';
import { isBossUnlocked } from './unlocks';

export function recordBossVictory(
  state: GameState,
  bossId: BossId,
  events: FieldEvent[] = [],
  _rng: () => number = Math.random,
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
  } else if (bossId === 'golden_crow') {
    // Unlock the Hive with the Reaper Bee automatically deployed!
    state.bees.reaper.unlocked = true;
    state.bees.reaper.deployed = true;
  } else if (bossId === 'granary_rat_king') {
    // Unlock the Mill stopped: milling eats Wheat, so starting it is always the player's choice
    stopMillStations(state);
  }
  events.push({ kind: 'boss_defeat', bossId });
  return true;
}

/** Damage per second needed to beat a boss before its timer runs out. */
export function getBossRequiredDps(bossId: BossId): number {
  const { maxHp, durationSeconds, regenPerSecond } = BOSSES[bossId];
  return Number((maxHp / durationSeconds + regenPerSecond).toFixed(1));
}

/** `ready`: holding the thumb is enough. `tight`: only a fast swipe can win. */
export function getBossOutlook(state: GameState, bossId: BossId): BossOutlook {
  const required = getBossRequiredDps(bossId);
  if (getEstimatedBossDps(state) >= required) return 'ready';
  if (getEstimatedBossDps(state, BOSS_FAST_STRIKES_PER_SECOND) >= required) return 'tight';
  return 'outmatched';
}
