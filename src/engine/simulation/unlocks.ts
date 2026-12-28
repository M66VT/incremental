/** Boss-gated feature unlocks and field size. */
import { BOSS_ORDER, BOSSES, FIELD_TIERS, PLOT_COUNT, PRESTIGE_UPGRADES } from '../config';
import type { BossId, GameState, PrestigeUpgradeId } from '../types';

export function getUnlockedSet(extraPlotCount: number): Set<number> {
  const clamped = Math.max(0, Math.min(FIELD_TIERS.length - 1, Math.floor(extraPlotCount)));
  return new Set(FIELD_TIERS[clamped]);
}

export function getUnlockedPlotCount(state: GameState): number {
  return Math.max(1, Math.min(PLOT_COUNT, 1 + state.prestigeUpgrades.extra_plot));
}

export function isHiveUnlocked(state: GameState): boolean {
  return isBossDefeated(state, 'golden_crow');
}

export function isHarvestComboUnlocked(state: GameState): boolean {
  return state.prestigeUpgrades.prestige_combo >= 1;
}

export function isBossDefeated(state: GameState, bossId: BossId): boolean {
  return state.defeatedBosses.includes(bossId);
}

export function isBossUnlocked(state: GameState, bossId: BossId): boolean {
  const req = BOSSES[bossId].requiresBoss;
  return !req || isBossDefeated(state, req);
}

/**
 * Returns the next undefeated unlocked Boss (or the final Boss once all are beaten).
 */
export function getActiveBossId(state: GameState): BossId {
  for (const id of BOSS_ORDER) {
    if (!isBossDefeated(state, id) && isBossUnlocked(state, id)) {
      return id;
    }
  }
  return BOSS_ORDER[BOSS_ORDER.length - 1];
}

export function isPrestigeUnlocked(state: GameState): boolean {
  return isBossDefeated(state, 'orchard_boar');
}

export function isPrestigeTierUnlocked(state: GameState, tier: 1 | 2): boolean {
  if (tier === 1) return isPrestigeUnlocked(state);
  return false; // Palier 2 unlocks in a later chapter!
}

export function isPrestigeUpgradeUnlocked(state: GameState, id: PrestigeUpgradeId): boolean {
  if (!isPrestigeTierUnlocked(state, PRESTIGE_UPGRADES[id].tier)) return false;
  if (id === 'prestige_combo') {
    return state.prestigeUpgrades.extra_plot >= 1;
  }
  return true;
}

export function isShopUnlocked(state: GameState): boolean {
  return isBossDefeated(state, 'amber_marmot');
}

export function isOfflineModeUnlocked(state: GameState): boolean {
  return isShopUnlocked(state);
}

export function isSatchelUnlocked(state: GameState): boolean {
  return isBossDefeated(state, 'copper_fox');
}

export function isMarketUnlocked(_state: GameState): boolean {
  // Deferred to Zone 2 (post-Wave 10); Boss #4 now unlocks the Hive!
  return false;
}

export function isMillUnlocked(state: GameState): boolean {
  return isBossDefeated(state, 'granary_rat_king');
}
