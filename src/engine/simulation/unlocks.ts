/** Boss-gated feature unlocks and field size. */
import {
  BOSS_ORDER,
  BOSSES,
  FIELD_TIERS,
  PLOT_COUNT,
  PLOT_UPGRADES,
  PRESTIGE_UPGRADES,
  RUSH_MARGIN,
  WAVES,
  getWaveBoss,
  getWaveConfig,
} from '../config';
import type { PrestigeTier } from '../config';
import type { BossId, CropId, GameState, MenuIconId, PrestigeUpgradeId } from '../types';

/** Boss that opens each gated menu screen. Screens left out are not gated by a Boss. */
export const SCREEN_UNLOCK_BOSS = {
  shop: 'amber_marmot',
  prestige: 'bramble_hedgehog',
  hive: 'golden_crow',
  mill: 'granary_rat_king',
  market: 'merchant_badger',
  plan: 'cursed_scarecrow',
} as const satisfies Partial<Record<MenuIconId, BossId>>;

/** Boss still to beat before this screen opens, or `null` when no Boss blocks it. */
export function getScreenLockBoss(state: GameState, screen: MenuIconId): BossId | null {
  const gates: Partial<Record<MenuIconId, BossId>> = SCREEN_UNLOCK_BOSS;
  const bossId = gates[screen];
  return bossId && !isBossDefeated(state, bossId) ? bossId : null;
}

export function getUnlockedSet(extraPlotCount: number): Set<number> {
  const clamped = Math.max(0, Math.min(FIELD_TIERS.length - 1, Math.floor(extraPlotCount)));
  return new Set(FIELD_TIERS[clamped]);
}

/** Bosses that clear new plots: the field grows long before the first Prestige. */
const PLOT_BOSSES: readonly { boss: BossId; plots: number }[] = [
  { boss: 'orchard_boar', plots: 2 },
  { boss: 'golden_crow', plots: 2 },
];

/** Plots won from Bosses and bought in every Prestige tier, on top of the first one. */
export function getExtraPlotCount(state: Pick<GameState, 'defeatedBosses' | 'prestigeUpgrades'>): number {
  const won = PLOT_BOSSES.reduce(
    (sum, { boss, plots }) => sum + (state.defeatedBosses.includes(boss) ? plots : 0),
    0,
  );
  return PLOT_UPGRADES.reduce((sum, id) => sum + state.prestigeUpgrades[id], won);
}

export function getUnlockedPlotCount(state: GameState): number {
  return Math.min(PLOT_COUNT, 1 + getExtraPlotCount(state));
}

/** Boss still blocking the way out of the highest wave open, or `null`. */
export function getBlockingBoss(state: GameState): BossId | null {
  const boss = getWaveBoss(state.maxWaveUnlocked);
  return boss && !isBossDefeated(state, boss) ? boss : null;
}

/** Whether this wave lies far enough below the record to be crossed in one clearing. */
export function isRushWave(state: GameState, wave: number): boolean {
  return wave <= state.bestWave - RUSH_MARGIN;
}

/** Harvests needed on this wave to open the next one. 0 on the last wave. */
export function getWaveQuota(state: GameState, wave: number): number {
  const { quota } = getWaveConfig(wave);
  return isRushWave(state, wave) ? Math.min(quota, getUnlockedPlotCount(state)) : quota;
}

/** Crops stay hidden until a wave that grows them has been reached once. */
export function isCropRevealed(state: GameState, crop: CropId): boolean {
  if (state.crops[crop] > 0 || state.totalCrops[crop] > 0) return true;
  return WAVES.some((w) => w.wave <= state.maxWaveUnlocked && (w.mix[crop] ?? 0) > 0);
}

export function isHiveUnlocked(state: GameState): boolean {
  return isBossDefeated(state, SCREEN_UNLOCK_BOSS.hive);
}

export function isHarvestComboUnlocked(state: GameState): boolean {
  return isBossDefeated(state, 'orchard_boar');
}

export function isBossDefeated(state: GameState, bossId: BossId): boolean {
  return state.defeatedBosses.includes(bossId);
}

/** A Boss can be faced once the previous one is beaten and its wave has been reached. */
export function isBossUnlocked(state: GameState, bossId: BossId): boolean {
  const previous = BOSS_ORDER[BOSSES[bossId].order - 2];
  if (previous && !isBossDefeated(state, previous)) return false;
  return isBossDefeated(state, bossId) || state.bestWave >= BOSSES[bossId].wave;
}

/** Next Boss to beat, reached or not (the last one once all are beaten). */
export function getActiveBossId(state: GameState): BossId {
  return BOSS_ORDER.find((id) => !isBossDefeated(state, id)) ?? BOSS_ORDER[BOSS_ORDER.length - 1];
}

export function isPrestigeUnlocked(state: GameState): boolean {
  return isBossDefeated(state, SCREEN_UNLOCK_BOSS.prestige);
}

/** Boss that opens each Prestige tier. */
export const PRESTIGE_TIER_BOSS = {
  1: SCREEN_UNLOCK_BOSS.prestige,
  2: 'ember_salamander',
  3: 'stone_tortoise',
  4: 'iron_mole',
  5: 'frost_bear',
} as const satisfies Record<PrestigeTier, BossId>;

export function isPrestigeTierUnlocked(state: GameState, tier: PrestigeTier): boolean {
  return isBossDefeated(state, PRESTIGE_TIER_BOSS[tier]);
}

export function isPrestigeUpgradeUnlocked(state: GameState, id: PrestigeUpgradeId): boolean {
  if (!isPrestigeTierUnlocked(state, PRESTIGE_UPGRADES[id].tier)) return false;
  if (id === 'prestige_butterfly') return isSatchelUnlocked(state);
  // A tier of plots must be complete before the next one starts
  const plotTier = PLOT_UPGRADES.findIndex((plotId) => plotId === id);
  if (plotTier > 0) {
    const previous = PLOT_UPGRADES[plotTier - 1];
    return state.prestigeUpgrades[previous] >= PRESTIGE_UPGRADES[previous].maxLevel;
  }
  return true;
}

export function isShopUnlocked(state: GameState): boolean {
  return isBossDefeated(state, SCREEN_UNLOCK_BOSS.shop);
}

export function isOfflineModeUnlocked(state: GameState): boolean {
  return isShopUnlocked(state);
}

export function isSatchelUnlocked(state: GameState): boolean {
  return isBossDefeated(state, 'copper_fox');
}

export function isMarketUnlocked(state: GameState): boolean {
  return isBossDefeated(state, SCREEN_UNLOCK_BOSS.market);
}

export function isMillUnlocked(state: GameState): boolean {
  return isBossDefeated(state, SCREEN_UNLOCK_BOSS.mill);
}

export function arePearlButterfliesUnlocked(state: GameState): boolean {
  return isBossDefeated(state, 'silk_spider');
}

export function areGoldenCropsUnlocked(state: GameState): boolean {
  return isBossDefeated(state, 'gilded_stag');
}

export function areSwarmsUnlocked(state: GameState): boolean {
  return isBossDefeated(state, 'mist_wolf');
}

export function areGoldenPlotsUnlocked(state: GameState): boolean {
  return isBossDefeated(state, SCREEN_UNLOCK_BOSS.plan);
}

export function areGoldenButterfliesUnlocked(state: GameState): boolean {
  return isBossDefeated(state, 'storm_heron');
}

export function hasAmberCrown(state: GameState): boolean {
  return isBossDefeated(state, 'amber_dragon');
}
