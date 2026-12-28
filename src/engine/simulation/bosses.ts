/** Boss victories and readiness hint. */
import { ACTIVE_ITEM_ORDER, BOSSES, SATCHEL_STARTER_PACK } from '../config';
import type { BossId, FieldEvent, GameState } from '../types';
import { getItemStock } from './items';
import { getEstimatedBossDps } from './stats';
import { isBossDefeated, isBossUnlocked, getActiveBossId } from './unlocks';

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
    state.millActive = { flour: false, bread: false };
  }
  events.push({ kind: 'boss_defeat', bossId });
  return true;
}

export function isBossChallengeRecommended(state: GameState): boolean {
  const active = getActiveBossId(state);
  if (isBossDefeated(state, active)) return false;
  const cfg = BOSSES[active];
  if (active === 'amber_marmot') {
    return state.maxWaveUnlocked >= cfg.recommendedWave || state.runLevel >= 5;
  }
  const dpsNeeded = cfg.maxHp / cfg.durationSeconds + cfg.regenPerSecond;
  return (
    state.maxWaveUnlocked >= cfg.recommendedWave ||
    getEstimatedBossDps(state) >= dpsNeeded * 0.85
  );
}
