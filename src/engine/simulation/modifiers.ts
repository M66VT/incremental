import {
  ALMANAC_UPGRADES,
  ASCENSION_RANKS,
  BENCH_UPGRADES,
  CALENDAR_SEASON_ORDER,
  CONTRACT_REROLL_COOLDOWN_SECONDS,
  CONTRACT_UPGRADE_ORDER,
  CONTRACT_UPGRADES,
  CRYSTALLIZATION_UNLOCK_WAVE,
  HERBARIUM_UNLOCK_WAVE,
  MARKET_REFRESH_SECONDS,
  MAX_ACTIVE_ALMANAC_TIER,
  OBELISK_TIERS,
  PLOT_SIZE_TIERS,
  PLOT_UNLOCK_ORDER,
  STARTING_WAVE_TIERS,
  TOOLS,
  WAVE_MILESTONE_BY_ID,
  WAVE_MILESTONES,
  WEATHER_CYCLE,
  WEATHER_DURATION_SECONDS,
  WIND_GIFT_MAX_CHARGES,
  WIND_GIFT_RECHARGE_SECONDS,
  WORKSHOP_ORDER,
  WORKSHOP_UPGRADES,
  YEAR_UPGRADE_ORDER,
  YEAR_UPGRADES,
  getWaveStats,
  type AscensionRankConfig,
  type ObeliskTierConfig,
} from '../config';
import type {
  AlmanacUpgradeId,
  AllRunState,
  BenchUpgradeId,
  CalendarSeasonId,
  ContractUpgradeId,
  CurrentRunState,
  GameState,
  MenuScreenId,
  SeasonId,
  ToolId,
  WaveMechanicId,
  WeatherId,
  WorkshopUpgradeId,
} from '../types';
import { canAffordCosts, isFairCompleted } from './resources';

export function getWeather(state: GameState): WeatherId {
  const idx =
    Math.floor(state.weatherClockSeconds / WEATHER_DURATION_SECONDS) % WEATHER_CYCLE.length;
  return WEATHER_CYCLE[idx];
}

export function getEffectiveHighestWave(state: GameState): number {
  return Math.max(state.currentRun.maxWaveUnlocked, state.allRun.highestWaveEver);
}

export function getObeliskBonuses(allRun: AllRunState): {
  powerMultiplier: number;
  yieldBonus: number;
  growthBonus: number;
  waveSkipBonus: number;
  amberMult: number;
  seedMult: number;
} {
  const lvl = Math.max(0, Math.min(OBELISK_TIERS.length, Math.floor(allRun.obeliskLevel)));
  if (lvl <= 0) {
    return {
      powerMultiplier: 1,
      yieldBonus: 0,
      growthBonus: 0,
      waveSkipBonus: 0,
      amberMult: 1,
      seedMult: 1,
    };
  }
  const tier = OBELISK_TIERS[lvl - 1];
  return {
    powerMultiplier: tier.powerMultiplier,
    yieldBonus: tier.yieldBonus,
    growthBonus: tier.growthBonus,
    waveSkipBonus: tier.waveSkipBonus ?? 0,
    amberMult: tier.amberMult ?? 1,
    seedMult: tier.seedMult ?? 1,
  };
}

export function getNextObeliskTier(allRun: AllRunState): ObeliskTierConfig | null {
  const idx = Math.max(0, Math.floor(allRun.obeliskLevel));
  return OBELISK_TIERS[idx] ?? null;
}

export function getAscensionRankBonuses(allRun: AllRunState): {
  powerBonus: number;
  yieldBonus: number;
  speedBonus: number;
  seedBonus: number;
  bonusWaveSkip: number;
} {
  let powerBonus = 0;
  let yieldBonus = 0;
  let speedBonus = 0;
  let seedBonus = 0;
  let bonusWaveSkip = 0;
  for (const cfg of ASCENSION_RANKS) {
    if (cfg.rank <= allRun.ascensionRank) {
      powerBonus += cfg.powerBonus;
      yieldBonus += cfg.yieldBonus;
      speedBonus += cfg.speedBonus;
      seedBonus += cfg.seedBonus;
      bonusWaveSkip += cfg.bonusWaveSkip;
    }
  }
  return { powerBonus, yieldBonus, speedBonus, seedBonus, bonusWaveSkip };
}

export function getNextAscensionRankConfig(allRun: AllRunState): AscensionRankConfig | null {
  return ASCENSION_RANKS.find((r) => r.rank === allRun.ascensionRank + 1) ?? null;
}

export function getEligibleAscensionRank(state: GameState): number {
  const highest = getEffectiveHighestWave(state);
  let eligible = state.allRun.ascensionRank;
  for (const cfg of ASCENSION_RANKS) {
    if (highest >= cfg.requiredWave) {
      eligible = Math.max(eligible, cfg.rank);
    }
  }
  return eligible;
}

export function getStartingWave(allRun: AllRunState): number {
  const lvl = Math.min(STARTING_WAVE_TIERS.length - 1, Math.max(0, allRun.almanacLevels.starting_wave));
  const target = STARTING_WAVE_TIERS[lvl];
  // Never start above the player's all-time highest wave!
  return Math.max(1, Math.min(target, Math.max(1, allRun.highestWaveEver)));
}

export function isCalendarUnlocked(allRun: AllRunState): boolean {
  return allRun.totalAscensions >= 1;
}

export function getActiveCalendarSeason(allRun: AllRunState): CalendarSeasonId | null {
  return isCalendarUnlocked(allRun) ? allRun.calendarSeason : null;
}

export function getNextCalendarSeason(allRun: AllRunState): CalendarSeasonId {
  if (!isCalendarUnlocked(allRun)) return 'spring';
  if (allRun.yearUpgradeLevels.calendar_mastery > 0 && allRun.preferredNextSeason) {
    // Prevent chaining Winter -> Winter back-to-back
    if (allRun.calendarSeason === 'winter' && allRun.preferredNextSeason === 'winter') {
      return 'spring';
    }
    return allRun.preferredNextSeason;
  }
  const idx = CALENDAR_SEASON_ORDER.indexOf(allRun.calendarSeason);
  return CALENDAR_SEASON_ORDER[(idx + 1) % CALENDAR_SEASON_ORDER.length];
}

export function willAscensionTriggerNewYear(allRun: AllRunState): boolean {
  return (
    isCalendarUnlocked(allRun) &&
    allRun.calendarSeason === 'winter' &&
    allRun.seasonsCompletedThisYear >= 3
  );
}

export function getYearRingPreview(state: GameState): number {
  return 1 + Math.floor(state.currentRun.maxWaveUnlocked / 35);
}

export function getSolsticeAmberPreview(allRun: AllRunState): number {
  return 4 * (allRun.year + 1) + allRun.yearUpgradeLevels.solstice_vault * 2;
}

export function hasAnyYearUpgradeAffordable(state: GameState): boolean {
  return YEAR_UPGRADE_ORDER.some((id) => {
    const lvl = state.allRun.yearUpgradeLevels[id];
    const cfg = YEAR_UPGRADES[id];
    return lvl < cfg.maxLevel && state.allRun.yearRings >= cfg.ringCosts[lvl];
  });
}

export function getSeasonModifiers(allRun: AllRunState) {
  const active = getActiveCalendarSeason(allRun);
  const rad = allRun.isRadiantSeason ? 1.5 : 1;
  const springLvl = allRun.yearUpgradeLevels.spring_bloom;
  const summerLvl = allRun.yearUpgradeLevels.summer_solstice;
  const autumnLvl = allRun.yearUpgradeLevels.autumn_cellar;
  const winterLvl = allRun.yearUpgradeLevels.winter_hearth;

  const yearPowerMult =
    (1 + Math.max(0, allRun.year - 1) * 0.04) * (1 + allRun.yearUpgradeLevels.eternal_rings * 0.06);
  const yearYieldMult =
    (1 + Math.max(0, allRun.year - 1) * 0.04) * (1 + allRun.yearUpgradeLevels.eternal_rings * 0.06);
  const yearSeedMult =
    (1 + Math.max(0, allRun.year - 1) * 0.04) *
    (1 + allRun.yearUpgradeLevels.solstice_vault * 0.05);

  return {
    active,
    yearPowerMult,
    yearYieldMult,
    yearSeedMult,
    growthMult:
      active === 'spring'
        ? 1 + (0.15 + springLvl * 0.04) * rad
        : active === 'winter'
          ? 1 - Math.max(0, 0.1 - winterLvl * 0.01)
          : 1,
    waterMult: active === 'spring' ? 1 + (0.12 + springLvl * 0.04) * rad : 1,
    regrowChance: active === 'spring' ? Math.min(0.65, (0.1 + springLvl * 0.04) * rad) : 0,
    rainRechargeMult: active === 'spring' ? 1 + 0.15 * rad : 1,
    waveSkipBonus: active === 'spring' ? (0.03 + springLvl * 0.01) * rad : 0,
    butterflyCooldownMult: active === 'summer' ? 0.72 / rad : 1,
    butterflyAmberBonus: active === 'summer' ? 0.1 * rad : 0,
    specialChanceMult: active === 'summer' ? 1 + (0.25 + summerLvl * 0.05) * rad : 1,
    critRipenFraction: active === 'summer' ? Math.min(0.8, (0.12 + summerLvl * 0.04) * rad) : 0,
    beeSpeedBonus: active === 'summer' ? (0.1 + summerLvl * 0.04) * rad : 0,
    millSpeedMult: active === 'autumn' ? 1 + (0.18 + autumnLvl * 0.05) * rad : 1,
    millDoubleBonus: active === 'autumn' ? (0.05 + autumnLvl * 0.015) * rad : 0,
    contractGoldMult: active === 'autumn' ? 1 + (0.15 + autumnLvl * 0.05) * rad : 1,
    contractBonusPt: active === 'autumn' ? (allRun.isRadiantSeason ? 2 : 1) : 0,
    marketRefreshMult: active === 'autumn' ? 0.85 : 1,
    yieldMult: active === 'autumn' ? 1 + 0.08 * rad : 1,
    hpMult: active === 'winter' ? 1 + Math.max(0.05, 0.15 - winterLvl * 0.01) : 1,
    amberDropMult: active === 'winter' ? (1.5 + winterLvl * 0.08) * rad : 1,
    critChanceBonus: active === 'winter' ? 0.03 * rad : 0,
    critDamageMult: active === 'winter' ? 1 + 0.1 * rad : 1,
    winterSeedMult: active === 'winter' ? 1 + (0.2 + winterLvl * 0.05) * rad : 1,
  };
}

export function getWaveSkipChance(state: GameState): number {
  const almanac = state.allRun.almanacLevels.wave_skip * 0.02;
  const rankBonus = getAscensionRankBonuses(state.allRun).bonusWaveSkip;
  const amberBonus = state.allRun.amberShopLevels.wave_surge * 0.015;
  const springBonus = getSeasonModifiers(state.allRun).waveSkipBonus;
  const obeliskBonus = getObeliskBonuses(state.allRun).waveSkipBonus;
  return Math.min(0.75, almanac + rankBonus + amberBonus + springBonus + obeliskBonus);
}

export function isWaveMechanicUnlocked(state: GameState, id: WaveMechanicId): boolean {
  const highest = getEffectiveHighestWave(state);
  const { allRun } = state;
  const threshold = WAVE_MILESTONE_BY_ID[id].wave;
  switch (id) {
    case 'abundant_crit':
      return highest >= threshold || allRun.almanacLevels.critical_scythe > 0;
    case 'giant_crops':
      return highest >= threshold || allRun.year >= 2 || allRun.almanacLevels.abundant_soil > 0;
    case 'golden_crops':
      return highest >= threshold || allRun.almanacLevels.golden_seeds > 0;
    default:
      return highest >= threshold;
  }
}

export function getNextWaveMilestone(state: GameState) {
  const highest = getEffectiveHighestWave(state);
  return WAVE_MILESTONES.find((m) => highest < m.wave) ?? null;
}

export function isGiantUnlocked(state: GameState): boolean {
  return isWaveMechanicUnlocked(state, 'giant_crops');
}

export function isGoldenUnlocked(state: GameState): boolean {
  return isWaveMechanicUnlocked(state, 'golden_crops');
}

export function isHerbariumUnlocked(state: GameState): boolean {
  return state.allRun.obeliskLevel >= 7 || getEffectiveHighestWave(state) >= HERBARIUM_UNLOCK_WAVE;
}

export function isCrystallizationUnlocked(state: GameState): boolean {
  if (state.allRun.obeliskLevel < 3) return false;
  return (
    getEffectiveHighestWave(state) >= CRYSTALLIZATION_UNLOCK_WAVE ||
    isFairCompleted(state.allRun, 'fair_wheat') ||
    state.allRun.amberShopLevels.crystallization > 0 ||
    state.allRun.workshopLevels.amber_sap > 0
  );
}

export function getAmberDropChance(state: GameState, isSpecial: boolean): number {
  if (!isCrystallizationUnlocked(state)) return 0;
  const lvl = state.allRun.amberShopLevels.crystallization;
  const sapLvl = state.allRun.workshopLevels.amber_sap;
  const seasonMult = getSeasonModifiers(state.allRun).amberDropMult;
  const obeliskMult = getObeliskBonuses(state.allRun).amberMult;
  if (isSpecial) {
    return Math.min(0.45, (0.01 + lvl * 0.005 + sapLvl * 0.004) * seasonMult * obeliskMult);
  }
  return Math.min(0.15, (0.001 + lvl * 0.0015 + sapLvl * 0.0015) * seasonMult * obeliskMult);
}

export function isAmberShakeUnlocked(allRun: AllRunState): boolean {
  return allRun.amberShopLevels.amber_shake_unlock > 0;
}

export function isToolUnlocked(allRun: AllRunState, toolId: ToolId): boolean {
  if (toolId === 'amber_shake') return isAmberShakeUnlocked(allRun);
  const cfg = TOOLS[toolId];
  if (cfg.requiresObelisk && allRun.obeliskLevel < cfg.requiresObelisk) return false;
  return isFairCompleted(allRun, cfg.requiresFair);
}

export function isMenuUnlockMet(state: GameState, screen: MenuScreenId): boolean {
  const { allRun } = state;
  const obelisk = allRun.obeliskLevel;
  switch (screen) {
    case 'hub':
    case 'bench':
    case 'obelisk':
    case 'settings':
      return true;
    case 'mill':
      return obelisk >= 1;
    case 'market':
    case 'milestones':
      return obelisk >= 2;
    case 'amber':
      return obelisk >= 3 || allRun.totalLifetimeAmber > 0;
    case 'fairs':
      return obelisk >= 4 || allRun.completedFairs.length > 0;
    case 'seasons':
      return isCalendarUnlocked(allRun);
    case 'prestige':
    case 'almanac':
      return obelisk >= 5 || allRun.totalAscensions > 0 || allRun.ancestralSeeds > 0;
    case 'herbarium':
      return isHerbariumUnlocked(state);
  }
}

export function isBenchUpgradeVisible(state: GameState, id: BenchUpgradeId): boolean {
  if (state.currentRun.benchLevels[id] > 0) return true;
  const cfg = BENCH_UPGRADES[id];
  if (cfg.minObelisk && state.allRun.obeliskLevel < cfg.minObelisk) return false;
  if (cfg.minLevel && state.allRun.playerLevel < cfg.minLevel) return false;
  if (cfg.minWave && getEffectiveHighestWave(state) < cfg.minWave) return false;
  return true;
}

export function isWorkshopUpgradeVisible(state: GameState, id: WorkshopUpgradeId): boolean {
  if (state.allRun.workshopLevels[id] > 0) return true;
  const cfg = WORKSHOP_UPGRADES[id];
  if (cfg.minLevel && state.allRun.playerLevel < cfg.minLevel) return false;
  if (cfg.minWave && getEffectiveHighestWave(state) < cfg.minWave) return false;
  if (cfg.requiresFair && !isFairCompleted(state.allRun, cfg.requiresFair)) return false;
  return true;
}

export function hasAnyWorkshopAffordable(state: GameState): boolean {
  return WORKSHOP_ORDER.some((id) => {
    if (!isWorkshopUpgradeVisible(state, id)) return false;
    const lvl = state.allRun.workshopLevels[id];
    const cfg = WORKSHOP_UPGRADES[id];
    return lvl < cfg.maxLevel && canAffordCosts(state.currentRun, cfg.costs[lvl]);
  });
}

export function isAlmanacUpgradeVisible(state: GameState, id: AlmanacUpgradeId): boolean {
  if (state.allRun.almanacLevels[id] > 0) return true;
  const cfg = ALMANAC_UPGRADES[id];
  if (cfg.tier > MAX_ACTIVE_ALMANAC_TIER) return false;
  if (cfg.minWave && getEffectiveHighestWave(state) < cfg.minWave) return false;
  return true;
}

export function isAbundantWave(run: CurrentRunState, eternalSapUnlocked = false): boolean {
  return getWaveStats(run.currentWave, eternalSapUnlocked).isAbundant;
}

export function getCurrentSeason(run: CurrentRunState): SeasonId {
  return getWaveStats(run.currentWave).seasonId;
}

export function getEffectiveWaveQuota(state: GameState, wave: number): number {
  const base = getWaveStats(wave, isWaveMechanicUnlocked(state, 'eternal_sap')).harvestsToUnlockNext;
  const reduction = Math.min(0.55, state.allRun.almanacLevels.wave_momentum * 0.03);
  return Math.max(3, Math.round(base * (1 - reduction)));
}

export function getInitialGrowthBonus(state: GameState): number {
  const solar = isWaveMechanicUnlocked(state, 'solar_dew') ? 0.25 : 0;
  const swift = state.allRun.almanacLevels.swift_sprout * 0.03;
  return Math.min(0.8, solar + swift);
}

export function getMarketPriceMultiplier(allRun: AllRunState): number {
  return 1 + allRun.workshopLevels.market_scale * 0.04;
}

export function getMarketRefreshSeconds(allRun: AllRunState): number {
  return Math.max(
    45,
    Math.round(
      MARKET_REFRESH_SECONDS *
        Math.pow(0.92, allRun.workshopLevels.merchant_bell) *
        getSeasonModifiers(allRun).marketRefreshMult,
    ),
  );
}

export function getContractRerollCooldownSeconds(allRun: AllRunState): number {
  return Math.max(
    5,
    Math.round(CONTRACT_REROLL_COOLDOWN_SECONDS * Math.pow(0.92, allRun.workshopLevels.merchant_bell)),
  );
}

export function getButterflyCooldownMultiplier(allRun: AllRunState): number {
  return (
    Math.pow(0.94, allRun.workshopLevels.butterfly_wings) *
    getSeasonModifiers(allRun).butterflyCooldownMult
  );
}

export function getAutoSprinklerInterval(allRun: AllRunState): number | null {
  const lvl = allRun.workshopLevels.auto_sprinkler;
  if (lvl <= 0) return null;
  return Math.max(8, 35 - (lvl - 1) * 3);
}

export function getGiantMultiplier(allRun: AllRunState): number {
  return 3 + allRun.workshopLevels.special_resonance * 0.12;
}

export function getGoldenMultiplier(allRun: AllRunState): number {
  return 4 + allRun.workshopLevels.special_resonance * 0.15;
}

export function getContractSlotCount(levels: Record<ContractUpgradeId, number>): number {
  return 3 + levels.contract_slots;
}

export function getContractSeedBonusPerCompletion(
  levels: Record<ContractUpgradeId, number>,
): number {
  return 0.01 + levels.ascension_seal * 0.0025;
}

export function getGoldenContractChance(levels: Record<ContractUpgradeId, number>): number {
  return Math.min(0.5, 0.02 + levels.golden_contracts * 0.015);
}

export function getContractRunBonuses(state: GameState): {
  completed: number;
  seedBonus: number;
  yieldBonus: number;
} {
  const completed = state.currentRun.market.contractsCompletedThisRun;
  return {
    completed,
    seedBonus: completed * getContractSeedBonusPerCompletion(state.currentRun.contractUpgradeLevels),
    yieldBonus: completed * 0.015,
  };
}

export function hasAnyContractUpgradeAffordable(state: GameState): boolean {
  return CONTRACT_UPGRADE_ORDER.some((id) => {
    const lvl = state.currentRun.contractUpgradeLevels[id];
    const cfg = CONTRACT_UPGRADES[id];
    return lvl < cfg.maxLevel && state.currentRun.contractPoints >= cfg.pointCosts[lvl];
  });
}

export function getWindGiftRechargeSeconds(allRun: AllRunState): number {
  return Math.max(
    300,
    Math.round(WIND_GIFT_RECHARGE_SECONDS * Math.pow(0.95, allRun.amberShopLevels.sap_flow)),
  );
}

export function getWindGiftMaxCharges(allRun: AllRunState): number {
  return WIND_GIFT_MAX_CHARGES + allRun.amberShopLevels.sap_vessel;
}

export function getWindGiftAmberReward(allRun: AllRunState): number {
  const lvl = allRun.amberShopLevels.sap_flow;
  return 1 + Math.floor(lvl / 4);
}

export function getUnlockedTileCount(allRun: AllRunState): number {
  const idx = Math.min(PLOT_SIZE_TIERS.length - 1, Math.max(0, allRun.workshopLevels.plot_size));
  return PLOT_SIZE_TIERS[idx];
}

export function getUnlockedTileSet(count: number): Set<number> {
  return new Set(PLOT_UNLOCK_ORDER.slice(0, count));
}

export function getMillSlotCount(allRun: AllRunState): number {
  return 1 + allRun.almanacLevels.extra_mill_slot;
}

export function getMillQueueCap(allRun: AllRunState): number {
  return 10 + allRun.workshopLevels.mill_silos * 6;
}

export function getMomentumDamageMultiplier(state: GameState): number {
  if (!isWaveMechanicUnlocked(state, 'harvest_momentum')) return 1;
  return 1 + (Math.max(0, Math.min(100, state.currentRun.momentum)) / 100) * 0.8;
}

export function getMomentumGrowthMultiplier(state: GameState): number {
  if (!isWaveMechanicUnlocked(state, 'harvest_momentum')) return 1;
  return 1 + (Math.max(0, Math.min(100, state.currentRun.momentum)) / 100) * 0.4;
}
