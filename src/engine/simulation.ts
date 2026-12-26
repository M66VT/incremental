import {
  ALMANAC_UPGRADES,
  AMBER_UPGRADES,
  ASCENSION_RANKS,
  ASCENSION_UNLOCK_WAVE,
  BENCH_ORDER,
  BENCH_UPGRADES,
  CALENDAR_SEASON_ORDER,
  CARD_DAMAGE_BONUSES,
  CARD_YIELD_BONUSES,
  COMPANIONS,
  CONTRACT_REROLL_COOLDOWN_SECONDS,
  CONTRACT_UPGRADE_ORDER,
  CONTRACT_UPGRADES,
  CROP_CARD_THRESHOLDS,
  CROP_ORDER,
  CROPS,
  CRYSTALLIZATION_UNLOCK_WAVE,
  FAIR_ORDER,
  FAIRS,
  GOOD_CARD_THRESHOLDS,
  GOOD_ORDER,
  GOODS,
  GRID_SIZE,
  HERBARIUM_UNLOCK_WAVE,
  MARKET_REFRESH_SECONDS,
  MAX_ACTIVE_ALMANAC_TIER,
  MAX_WAVE,
  OBELISK_ATTACK_COOLDOWN,
  OBELISK_TIERS,
  PLOT_SIZE_TIERS,
  PLOT_UNLOCK_ORDER,
  SAVE_VERSION,
  SCYTHE_BASE_POWERS,
  STARTING_WAVE_TIERS,
  TILE_COUNT,
  TOOLS,
  WAVE_MILESTONES,
  WEATHER_CYCLE,
  WEATHER_DURATION_SECONDS,
  WEATHERS,
  WIND_GIFT_MAX_CHARGES,
  WIND_GIFT_RECHARGE_SECONDS,
  WORKSHOP_ORDER,
  WORKSHOP_UPGRADES,
  YEAR_UPGRADE_ORDER,
  YEAR_UPGRADES,
  getMilestoneAtWave,
  getWaveStats,
  type AscensionRankConfig,
  type ObeliskTierConfig,
} from './config';
import type {
  AlmanacUpgradeId,
  AllRunState,
  AmberUpgradeId,
  BenchUpgradeId,
  CalendarSeasonId,
  ClickZoneMode,
  CompanionId,
  ContractUpgradeId,
  CostItem,
  CropId,
  CurrentRunState,
  FairId,
  FieldId,
  GameState,
  GoodId,
  HelperState,
  MarketContract,
  MarketState,
  MillSlotState,
  ObeliskFightState,
  OfflineReport,
  ResourceId,
  SeasonId,
  TileState,
  ToolId,
  VisualEvent,
  WaveMechanicId,
  WeatherId,
  WindGiftReward,
  WorkshopUpgradeId,
  YearUpgradeId,
} from './types';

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

export function isToolUnlocked(allRun: AllRunState, toolId: ToolId): boolean {
  if (toolId === 'amber_shake') return isAmberShakeUnlocked(allRun);
  const cfg = TOOLS[toolId];
  if (cfg.requiresObelisk && allRun.obeliskLevel < cfg.requiresObelisk) return false;
  return isFairCompleted(allRun, cfg.requiresFair);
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

export function getPlayerXpRequired(level: number): number {
  const safe = Math.max(1, Math.floor(level));
  return Math.round(10 * Math.pow(1.24, safe - 1) + (safe - 1) * 4);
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

export function isAmberShakeUnlocked(allRun: AllRunState): boolean {
  return allRun.amberShopLevels.amber_shake_unlock > 0;
}

export function addSolarAmber(allRun: AllRunState, amount: number): void {
  if (amount <= 0) return;
  allRun.solarAmber += amount;
  allRun.totalLifetimeAmber += amount;
}

export function getInitialGrowthBonus(state: GameState): number {
  const solar = isWaveMechanicUnlocked(state, 'solar_dew') ? 0.25 : 0;
  const swift = state.allRun.almanacLevels.swift_sprout * 0.03;
  return Math.min(0.8, solar + swift);
}

export function isWaveMechanicUnlocked(state: GameState, id: WaveMechanicId): boolean {
  const highest = getEffectiveHighestWave(state);
  const { allRun } = state;
  switch (id) {
    case 'abundant_crit':
      return highest >= 8 || allRun.almanacLevels.critical_scythe > 0;
    case 'giant_crops':
      return highest >= 15 || allRun.year >= 2 || allRun.almanacLevels.abundant_soil > 0;
    case 'golden_crops':
      return highest >= 24 || allRun.almanacLevels.golden_seeds > 0;
    case 'harvest_momentum':
      return highest >= 35;
    case 'chain_scythe':
      return highest >= 48;
    case 'solar_dew':
      return highest >= 62;
    case 'overharvest_mill':
      return highest >= 75;
    case 'astral_crit':
      return highest >= 88;
    case 'eternal_sap':
      return highest >= 96;
    case 'sanctuary_100':
      return highest >= 100;
  }
}

export function getNextWaveMilestone(state: GameState) {
  const highest = getEffectiveHighestWave(state);
  return WAVE_MILESTONES.find((m) => highest < m.wave) ?? null;
}

export function isBenchUpgradeVisible(state: GameState, id: BenchUpgradeId): boolean {
  if (state.currentRun.benchLevels[id] > 0) return true;
  const cfg = BENCH_UPGRADES[id];
  if (cfg.minObelisk && state.allRun.obeliskLevel < cfg.minObelisk) return false;
  if (cfg.minLevel && state.allRun.playerLevel < cfg.minLevel) return false;
  if (cfg.minWave && getEffectiveHighestWave(state) < cfg.minWave) return false;
  return true;
}

export function isAlmanacUpgradeVisible(state: GameState, id: AlmanacUpgradeId): boolean {
  if (state.allRun.almanacLevels[id] > 0) return true;
  const cfg = ALMANAC_UPGRADES[id];
  if (cfg.tier > MAX_ACTIVE_ALMANAC_TIER) return false;
  if (cfg.minWave && getEffectiveHighestWave(state) < cfg.minWave) return false;
  return true;
}

export function getCurrentWaveNumber(run: CurrentRunState): number {
  return run.currentWave;
}

export function getActiveFieldId(run: CurrentRunState): FieldId {
  return getWaveStats(run.currentWave).fieldId;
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

export function isFairCompleted(allRun: AllRunState, fairId?: FairId): boolean {
  if (!fairId) return true;
  return allRun.completedFairs.includes(fairId);
}

export function isCompanionUnlocked(allRun: AllRunState, id: CompanionId): boolean {
  return isFairCompleted(allRun, COMPANIONS[id].requiresFair);
}

export function getNextFair(allRun: AllRunState): FairId | null {
  for (const id of FAIR_ORDER) {
    if (!allRun.completedFairs.includes(id)) return id;
  }
  return null;
}

export function getSeasonXpRequired(level: number): number {
  return Math.round(30 * Math.pow(1.32, level - 1));
}

export function getCompanionXpRequired(level: number): number {
  return Math.round(45 * Math.pow(1.45, level - 1));
}

export function getResourceCardProgress(allRun: AllRunState, id: ResourceId): {
  count: number;
  tier: number;
  nextThreshold: number | null;
} {
  const isCrop = id in CROPS;
  const count = isCrop
    ? allRun.lifetimeHarvestsByCrop[id as CropId]
    : allRun.lifetimeCraftedByGood[id as GoodId];
  const thresholds = isCrop ? CROP_CARD_THRESHOLDS : GOOD_CARD_THRESHOLDS;
  let tier = 0;
  for (const t of thresholds) {
    if (count >= t) tier += 1;
  }
  const nextThreshold = tier < thresholds.length ? thresholds[tier] : null;
  return { count, tier, nextThreshold };
}

export function getMillSlotCount(allRun: AllRunState): number {
  return 1 + allRun.almanacLevels.extra_mill_slot;
}

export function getMillQueueCap(allRun: AllRunState): number {
  return 10 + allRun.workshopLevels.mill_silos * 6;
}

export function getOfflineConfig(allRun: AllRunState): { efficiency: number; maxSeconds: number } {
  const lvl = allRun.almanacLevels.offline_efficiency;
  const owlBonus = isCompanionUnlocked(allRun, 'night_owl')
    ? (allRun.companions.night_owl.level - 1) * 0.04
    : 0;
  return {
    efficiency: Math.min(1.5, 0.4 + lvl * 0.06 + owlBonus),
    maxSeconds: (4 + lvl * 2) * 3600,
  };
}

export function getToolMaxCharges(toolId: ToolId, allRun: AllRunState): number {
  if (toolId === 'amber_shake') {
    return TOOLS.amber_shake.baseMaxCharges + Math.floor(allRun.amberShopLevels.amber_shake_unlock / 3);
  }
  return TOOLS[toolId].baseMaxCharges + Math.floor(allRun.almanacLevels.tool_reservoir / 2);
}

export function getToolRechargeSeconds(toolId: ToolId, allRun: AllRunState): number {
  if (toolId === 'amber_shake') {
    const amberSpeed = 1 + Math.max(0, allRun.amberShopLevels.amber_shake_unlock - 1) * 0.08;
    const reservoir = 1 + allRun.almanacLevels.tool_reservoir * 0.04;
    return TOOLS.amber_shake.baseRechargeSeconds / (amberSpeed * reservoir);
  }
  const speedMult =
    (1 + allRun.almanacLevels.tool_reservoir * 0.06) *
    (toolId === 'rain_shower' ? getSeasonModifiers(allRun).rainRechargeMult : 1);
  return TOOLS[toolId].baseRechargeSeconds / speedMult;
}

function getFairPowerBonus(allRun: AllRunState): number {
  return allRun.completedFairs.reduce((acc, id) => acc + FAIRS[id].permanentPowerBonus, 0);
}

export function getMomentumDamageMultiplier(state: GameState): number {
  if (!isWaveMechanicUnlocked(state, 'harvest_momentum')) return 1;
  return 1 + (Math.max(0, Math.min(100, state.currentRun.momentum)) / 100) * 0.8;
}

export function getMomentumGrowthMultiplier(state: GameState): number {
  if (!isWaveMechanicUnlocked(state, 'harvest_momentum')) return 1;
  return 1 + (Math.max(0, Math.min(100, state.currentRun.momentum)) / 100) * 0.4;
}

export function getScythePower(state: GameState, cropId?: CropId): number {
  const lvl = Math.min(SCYTHE_BASE_POWERS.length - 1, Math.max(0, state.currentRun.benchLevels.scythe));
  const base = SCYTHE_BASE_POWERS[lvl];
  const obeliskMult = getObeliskBonuses(state.allRun).powerMultiplier;
  const fairMult = 1 + getFairPowerBonus(state.allRun);
  const rankMult = 1 + getAscensionRankBonuses(state.allRun).powerBonus;
  const steelMult = 1 + state.allRun.almanacLevels.ancestral_steel * 0.1;
  const amberMult = 1 + state.allRun.amberShopLevels.golden_scythe_blessing * 0.06;
  const seasonMightMult =
    1 + (state.currentRun.seasonLevel - 1) * (state.allRun.almanacLevels.season_might * 0.01);
  const activeCrop = cropId ?? getWaveStats(state.currentRun.currentWave).cropId;
  const cardTier = isHerbariumUnlocked(state)
    ? getResourceCardProgress(state.allRun, activeCrop).tier
    : 0;
  const cardMult = 1 + CARD_DAMAGE_BONUSES[cardTier];
  const momentumMult = getMomentumDamageMultiplier(state);
  const yearPowerMult = getSeasonModifiers(state.allRun).yearPowerMult;
  const raw =
    base *
    obeliskMult *
    fairMult *
    rankMult *
    steelMult *
    amberMult *
    seasonMightMult *
    cardMult *
    momentumMult *
    yearPowerMult;
  return Math.max(1, Number(raw.toFixed(2)));
}

export function getCritChance(state: GameState): number {
  if (!isWaveMechanicUnlocked(state, 'abundant_crit')) return 0;
  const bench = state.currentRun.benchLevels.sharp_edge * 0.01;
  const almanac = state.allRun.almanacLevels.critical_scythe * 0.01;
  const seasonCrit = getSeasonModifiers(state.allRun).critChanceBonus;
  const dogBonus = isCompanionUnlocked(state.allRun, 'sheepdog')
    ? (state.allRun.companions.sheepdog.level - 1) * 0.01
    : 0;
  return Math.min(0.85, 0.04 + bench + almanac + seasonCrit + dogBonus);
}

export function getAstralCritChance(state: GameState): number {
  if (!isWaveMechanicUnlocked(state, 'astral_crit')) return 0;
  return Math.min(0.65, 0.1 + state.currentRun.benchLevels.astral_edge * 0.02);
}

export function getChainScytheChance(state: GameState): number {
  if (!isWaveMechanicUnlocked(state, 'chain_scythe')) return 0;
  return Math.min(0.65, 0.08 + state.currentRun.benchLevels.chain_edge * 0.02);
}

export function hasCrossScythe(state: GameState): boolean {
  return state.allRun.workshopLevels.cross_scythe > 0;
}

const CLICK_ZONE_LEVEL_ORDER: ClickZoneMode[] = ['single', 'cross', 'square', 'all'];

export function getMaxClickZoneLevel(state: GameState): number {
  return Math.max(
    state.allRun.workshopLevels.cross_scythe,
    state.allRun.workshopLevels.area_watering,
  );
}

export function getEffectiveClickZoneLevel(
  state: GameState,
  action: 'harvest' | 'water',
): number {
  const unlockedLvl =
    action === 'harvest'
      ? state.allRun.workshopLevels.cross_scythe
      : state.allRun.workshopLevels.area_watering;
  const preferredLvl = CLICK_ZONE_LEVEL_ORDER.indexOf(state.settings.clickZoneMode ?? 'all');
  if (preferredLvl < 0) return unlockedLvl;
  return Math.min(unlockedLvl, preferredLvl);
}

export function getZoneTargetIndices(tileIndex: number, zoneLevel: number): number[] {
  if (zoneLevel <= 0) return [tileIndex];
  if (zoneLevel >= 3) {
    // Full 4x4 grid, starting with the clicked tile first!
    const all = [tileIndex];
    for (let i = 0; i < TILE_COUNT; i++) {
      if (i !== tileIndex) all.push(i);
    }
    return all;
  }
  const col = tileIndex % GRID_SIZE;
  const row = Math.floor(tileIndex / GRID_SIZE);
  const targets = [tileIndex];
  if (zoneLevel === 1) {
    // 5-tile Cross (+)
    if (col > 0) targets.push(tileIndex - 1);
    if (col < GRID_SIZE - 1) targets.push(tileIndex + 1);
    if (row > 0) targets.push(tileIndex - GRID_SIZE);
    if (row < GRID_SIZE - 1) targets.push(tileIndex + GRID_SIZE);
    return targets;
  }
  // Level 2: 3x3 Square around the clicked tile!
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = row + dr;
      const nc = col + dc;
      if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
        targets.push(nr * GRID_SIZE + nc);
      }
    }
  }
  return targets;
}

export function cycleClickZoneMode(state: GameState): ClickZoneMode {
  const maxLvl = getMaxClickZoneLevel(state);
  if (maxLvl <= 0) return 'single';
  const available = CLICK_ZONE_LEVEL_ORDER.slice(0, maxLvl + 1);
  const currentMode = state.settings.clickZoneMode ?? 'all';
  const clampedIdx = Math.min(
    available.length - 1,
    Math.max(0, CLICK_ZONE_LEVEL_ORDER.indexOf(currentMode)),
  );
  const nextMode = available[(clampedIdx + 1) % available.length];
  state.settings.clickZoneMode = nextMode;
  return nextMode;
}

export function getWaterPower(state: GameState): number {
  const bench = 1 + state.currentRun.benchLevels.watering * 0.02;
  const obeliskGrowth = 1 + getObeliskBonuses(state.allRun).growthBonus;
  const rankSpeed = 1 + getAscensionRankBonuses(state.allRun).speedBonus;
  const spring =
    (1 + state.allRun.almanacLevels.living_spring * 0.08) *
    (1 + getFairPowerBonus(state.allRun) * 0.25);
  return (
    2.8 *
    bench *
    obeliskGrowth *
    spring *
    rankSpeed *
    getSeasonModifiers(state.allRun).waterMult *
    getMomentumGrowthMultiplier(state)
  );
}

export function getGrowthSpeedMultiplier(state: GameState): number {
  const weather = WEATHERS[getWeather(state)];
  const bench = 1 + state.currentRun.benchLevels.watering * 0.02;
  const obeliskGrowth = 1 + getObeliskBonuses(state.allRun).growthBonus;
  const spring = 1 + state.allRun.almanacLevels.living_spring * 0.08;
  const rankSpeed = 1 + getAscensionRankBonuses(state.allRun).speedBonus;
  const seasonGrowth = getSeasonModifiers(state.allRun).growthMult;
  return (
    bench *
    obeliskGrowth *
    spring *
    rankSpeed *
    seasonGrowth *
    weather.growthMult *
    getMomentumGrowthMultiplier(state)
  );
}

export function getMillSpeedMultiplier(state: GameState, recipeId?: GoodId): number {
  const weather = WEATHERS[getWeather(state)];
  const bench = 1 + state.currentRun.benchLevels.mill_stone * 0.02;
  const silos = 1 + state.allRun.workshopLevels.mill_silos * 0.05;
  const rankSpeed = 1 + getAscensionRankBonuses(state.allRun).speedBonus;
  const seasonMill = getSeasonModifiers(state.allRun).millSpeedMult;
  const foxBonus = isCompanionUnlocked(state.allRun, 'mill_fox')
    ? (state.allRun.companions.mill_fox.level - 1) * 0.04
    : 0;
  const celestialBonus = isFairCompleted(state.allRun, 'fair_celestial') ? 0.4 : 0;
  const cardBonus =
    recipeId && isHerbariumUnlocked(state)
      ? [0, 0.08, 0.16, 0.28, 0.45][getResourceCardProgress(state.allRun, recipeId).tier]
      : 0;
  return (
    bench *
    silos *
    rankSpeed *
    seasonMill *
    (1 + foxBonus + cardBonus + celestialBonus) *
    weather.millMult
  );
}

export function getYieldMultiplier(state: GameState, useDew: boolean, cropId?: CropId): number {
  const benchYield = 1 + state.currentRun.benchLevels.harvest_yield * 0.02;
  const obeliskYield = getObeliskBonuses(state.allRun).yieldBonus;
  const fairBonus = state.allRun.completedFairs.reduce(
    (acc, id) => acc + FAIRS[id].permanentYieldBonus,
    0,
  );
  const rankYield = getAscensionRankBonuses(state.allRun).yieldBonus;
  const almanacBonus = state.allRun.almanacLevels.soil_memory * 0.1;
  const amberMult = 1 + state.allRun.amberShopLevels.golden_scythe_blessing * 0.05;
  const seasonMods = getSeasonModifiers(state.allRun);
  const seasonBonus = (state.currentRun.seasonLevel - 1) * 0.02;
  const contractYieldBonus = state.currentRun.market.contractsCompletedThisRun * 0.015;
  const beeQueenBonus = (state.allRun.companions.bee_queen.level - 1) * 0.04;
  const activeCrop = cropId ?? getWaveStats(state.currentRun.currentWave).cropId;
  const cardBonus = isHerbariumUnlocked(state)
    ? CARD_YIELD_BONUSES[getResourceCardProgress(state.allRun, activeCrop).tier]
    : 0;

  const dogDewBonus = isCompanionUnlocked(state.allRun, 'sheepdog')
    ? (state.allRun.companions.sheepdog.level - 1) * 0.04
    : 0;
  const dewBonus = useDew && state.currentRun.dewCharges > 0 ? 0.5 + dogDewBonus : 0;

  return (
    benchYield *
    (1 + obeliskYield + fairBonus + rankYield + almanacBonus + beeQueenBonus + cardBonus) *
    amberMult *
    seasonMods.yearYieldMult *
    seasonMods.yieldMult *
    (1 + seasonBonus + contractYieldBonus) *
    (1 + dewBonus)
  );
}

export function getDoubleHarvestChance(state: GameState): number {
  return Math.min(1, state.currentRun.benchLevels.basket * 0.02);
}

export function getUnlockedTileCount(allRun: AllRunState): number {
  const idx = Math.min(PLOT_SIZE_TIERS.length - 1, Math.max(0, allRun.workshopLevels.plot_size));
  return PLOT_SIZE_TIERS[idx];
}

export function getUnlockedTileSet(count: number): Set<number> {
  return new Set(PLOT_UNLOCK_ORDER.slice(0, count));
}

export function isGiantUnlocked(state: GameState): boolean {
  return isWaveMechanicUnlocked(state, 'giant_crops');
}

export function isGoldenUnlocked(state: GameState): boolean {
  return isWaveMechanicUnlocked(state, 'golden_crops');
}

export function getGiantChance(state: GameState): number {
  if (!isGiantUnlocked(state)) return 0;
  const highest = getEffectiveHighestWave(state);
  const base = highest >= 15 ? 0.03 : state.allRun.year >= 2 ? 0.02 : 0;
  const bench = state.currentRun.benchLevels.giant_compost * 0.01;
  const workshop = state.allRun.workshopLevels.giant_fertilizer * 0.01;
  const almanac = state.allRun.almanacLevels.abundant_soil * 0.01;
  const amber = state.allRun.amberShopLevels.golden_dew * 0.01;
  const owlBonus = isCompanionUnlocked(state.allRun, 'night_owl')
    ? (state.allRun.companions.night_owl.level - 1) * 0.01
    : 0;
  const summerMult = getSeasonModifiers(state.allRun).specialChanceMult;
  return Math.min(0.75, (base + bench + workshop + almanac + amber + owlBonus) * summerMult);
}

export function getGoldenChance(state: GameState): number {
  if (!isGoldenUnlocked(state)) return 0;
  const weather = WEATHERS[getWeather(state)];
  const highest = getEffectiveHighestWave(state);
  const base = highest >= 24 ? 0.02 : 0;
  const bench = state.currentRun.benchLevels.golden_manure * 0.01;
  const workshop = state.allRun.workshopLevels.golden_pollen * 0.01;
  const almanac = state.allRun.almanacLevels.golden_seeds * 0.01;
  const amber = state.allRun.amberShopLevels.golden_dew * 0.01;
  const owlBonus = isCompanionUnlocked(state.allRun, 'night_owl')
    ? (state.allRun.companions.night_owl.level - 1) * 0.01
    : 0;
  const summerMult = getSeasonModifiers(state.allRun).specialChanceMult;
  return Math.min(
    0.75,
    (base + bench + workshop + almanac + amber + weather.goldenBonus + owlBonus) * summerMult,
  );
}

export function isWaveWallForPlayer(state: GameState): boolean {
  const stats = getWaveStats(state.currentRun.currentWave, isWaveMechanicUnlocked(state, 'eternal_sap'));
  const hitsNeeded = Math.ceil(stats.hp / getScythePower(state, stats.cropId));
  return hitsNeeded >= 8;
}

export function canMillAnythingIdle(state: GameState): boolean {
  const hasIdleSlot = state.currentRun.millSlots.some((s) => s.queued <= 0);
  if (!hasIdleSlot) return false;
  for (const goodId of GOOD_ORDER) {
    const recipe = GOODS[goodId];
    if (!isFairCompleted(state.allRun, recipe.requiresFair)) continue;
    if (getResourceAmount(state.currentRun, recipe.inputId) >= recipe.inputAmount) {
      return true;
    }
  }
  return false;
}

export function canAscend(state: GameState): boolean {
  if (state.allRun.obeliskLevel < 5 && state.allRun.totalAscensions === 0) return false;
  return (
    state.currentRun.maxWaveUnlocked >= ASCENSION_UNLOCK_WAVE ||
    state.allRun.totalAscensions > 0 ||
    isFairCompleted(state.allRun, 'fair_grand_harvest')
  );
}

export function getAncestralSeedPreview(state: GameState): number {
  if (!canAscend(state)) return 0;
  const waveBase = Math.max(0, state.currentRun.maxWaveUnlocked - 5);
  if (waveBase <= 0 && state.currentRun.seasonLevel < 4) return 0;
  const effectiveWave = Math.max(2, waveBase);
  const seasonFactor = 1 + (state.currentRun.seasonLevel - 1) * 0.06;
  const rankFactor = 1 + getAscensionRankBonuses(state.allRun).seedBonus;
  const amberSeedFactor = 1 + state.allRun.amberShopLevels.wave_surge * 0.04;
  const contractSeedFactor = 1 + getContractRunBonuses(state).seedBonus;
  const seasonMods = getSeasonModifiers(state.allRun);
  const fairFactor =
    1 +
    state.allRun.completedFairs.length * 0.12 +
    (isFairCompleted(state.allRun, 'fair_grand_harvest') ? 0.3 : 0) +
    (isFairCompleted(state.allRun, 'fair_celestial') ? 0.35 : 0);
  const sanctuaryFactor = state.allRun.sanctuary100Cleared ? 2 : 1;
  const obeliskSeedFactor = getObeliskBonuses(state.allRun).seedMult;
  return Math.max(
    3,
    Math.floor(
      Math.pow(effectiveWave, 1.15) *
        seasonFactor *
        rankFactor *
        amberSeedFactor *
        contractSeedFactor *
        seasonMods.yearSeedMult *
        seasonMods.winterSeedMult *
        fairFactor *
        sanctuaryFactor *
        obeliskSeedFactor,
    ),
  );
}

// --- Dynamic Market (Boosted Prices + Instant Delivery Contracts) ---

export function getAccessibleCrops(maxWaveUnlocked: number, crops?: Record<CropId, number>): CropId[] {
  const list = CROP_ORDER.filter(
    (id) => maxWaveUnlocked >= CROPS[id].unlockWave || (crops ? crops[id] > 0 : false),
  );
  return list.length > 0 ? list : ['wheat'];
}

export function getAccessibleGoods(
  allRun: AllRunState,
  maxWaveUnlocked: number,
  goods?: Record<GoodId, number>,
): GoodId[] {
  const list = GOOD_ORDER.filter((id) => {
    const cfg = GOODS[id];
    if (goods && goods[id] > 0) return true;
    if (!isFairCompleted(allRun, cfg.requiresFair)) return false;
    if (cfg.inputId in CROPS) {
      return maxWaveUnlocked >= CROPS[cfg.inputId as CropId].unlockWave;
    }
    return true;
  });
  return list.length > 0 ? list : ['flour'];
}

function createEmptyContractUpgradeLevels(): Record<ContractUpgradeId, number> {
  return {
    contract_slots: 0,
    ascension_seal: 0,
    gold_bounty: 0,
    golden_contracts: 0,
    negotiation: 0,
    auto_deliver: 0,
  };
}

function makeContract(
  seq: number,
  slot: number,
  allRun: AllRunState,
  contractLevels: Record<ContractUpgradeId, number>,
  maxWaveUnlocked: number,
  _seasonLevel: number,
  crops?: Record<CropId, number>,
  goods?: Record<GoodId, number>,
  rng: () => number = Math.random,
): MarketContract {
  const accessibleCrops = getAccessibleCrops(maxWaveUnlocked, crops);
  const accessibleGoods = getAccessibleGoods(allRun, maxWaveUnlocked, goods);
  // Persistent contract scaling: quantities never reset backwards on Ascension!
  const permanentWaveRef = Math.max(maxWaveUnlocked, allRun.highestWaveEver);
  const completedStep = Math.floor(allRun.totalContractsFulfilled / 3);
  const permanentScale = Math.pow(
    1.16,
    Math.min(18, Math.max(0, allRun.playerLevel - 1) * 0.45 + completedStep * 0.55),
  );
  const waveYieldFactor = Math.max(1, getWaveStats(permanentWaveRef).baseYield);
  const seasonMods = getSeasonModifiers(allRun);
  const marketScale =
    getMarketPriceMultiplier(allRun) *
    (1 + contractLevels.gold_bounty * 0.08) *
    seasonMods.contractGoldMult;
  const negotiationMult = Math.max(0.55, 1 - contractLevels.negotiation * 0.03);
  const isGolden = rng() < getGoldenContractChance(contractLevels);
  const goldenMult = isGolden ? 3 : 1;

  const slotType = slot === 2 ? 'royal' : slot % 2 === 0 ? 'common' : 'choice';

  if (slotType === 'common') {
    const cropId = accessibleCrops[Math.floor(rng() * accessibleCrops.length)];
    const rawAmount = Math.round(14 * waveYieldFactor * permanentScale * negotiationMult);
    const amount = Math.max(5, rawAmount);
    const baseVal = amount * CROPS[cropId].sellPrice;
    return {
      id: `contract-${seq}-${slot}`,
      resourceId: cropId,
      amount,
      rewardCoins: Math.round(baseVal * 1.95 * marketScale * goldenMult),
      rewardXp: Math.round(12 * Math.pow(1.12, Math.min(20, allRun.playerLevel - 1)) * goldenMult),
      rewardPoints: 1 * goldenMult,
      rewardSeeds: 0,
      rewardAmber: isGolden ? 1 : 0,
      rarity: 'common',
      golden: isGolden,
    };
  }

  if (slotType === 'choice') {
    const useGood = accessibleGoods.length > 0 && rng() < 0.55;
    if (useGood) {
      const goodId = accessibleGoods[Math.floor(rng() * accessibleGoods.length)];
      const rawAmount = Math.round(
        2.5 * Math.pow(1.11, Math.min(18, completedStep)) * negotiationMult,
      );
      const amount = Math.max(1, rawAmount);
      const baseVal = amount * GOODS[goodId].sellPrice;
      return {
        id: `contract-${seq}-${slot}`,
        resourceId: goodId,
        amount,
        rewardCoins: Math.round(baseVal * 2.15 * marketScale * goldenMult),
        rewardXp: Math.round(18 * Math.pow(1.12, Math.min(20, allRun.playerLevel - 1)) * goldenMult),
        rewardPoints: 2 * goldenMult + seasonMods.contractBonusPt,
        rewardSeeds: 0,
        rewardAmber: isGolden ? 1 : 0,
        rarity: 'choice',
        golden: isGolden,
      };
    }
    const cropId = accessibleCrops[accessibleCrops.length - 1];
    const rawAmount = Math.round(24 * waveYieldFactor * permanentScale * negotiationMult);
    const amount = Math.max(8, rawAmount);
    const baseVal = amount * CROPS[cropId].sellPrice;
    return {
      id: `contract-${seq}-${slot}`,
      resourceId: cropId,
      amount,
      rewardCoins: Math.round(baseVal * 2.1 * marketScale * goldenMult),
      rewardXp: Math.round(16 * Math.pow(1.12, Math.min(20, allRun.playerLevel - 1)) * goldenMult),
      rewardPoints: 2 * goldenMult + seasonMods.contractBonusPt,
      rewardSeeds: 0,
      rewardAmber: isGolden ? 1 : 0,
      rarity: 'choice',
      golden: isGolden,
    };
  }

  // Royal Village Order — big payout + Contract Points + bonus Ancestral Seeds once V8+ or ascended!
  const goodId = accessibleGoods[accessibleGoods.length - 1] ?? 'flour';
  const rawAmount = Math.round(
    4 * Math.pow(1.12, Math.min(18, completedStep)) * negotiationMult,
  );
  const amount = Math.max(2, rawAmount);
  const baseVal = amount * GOODS[goodId].sellPrice;
  const grantSeeds = permanentWaveRef >= 8 || allRun.totalAscensions > 0;
  const rewardSeeds = grantSeeds
    ? Math.max(1, Math.floor(1 + permanentWaveRef / 30)) * (isGolden ? 2 : 1)
    : 0;
  return {
    id: `contract-${seq}-${slot}`,
    resourceId: goodId,
    amount,
    rewardCoins: Math.round(baseVal * 2.4 * marketScale * goldenMult),
    rewardXp: Math.round(26 * Math.pow(1.12, Math.min(20, allRun.playerLevel - 1)) * goldenMult),
    rewardPoints: 3 * goldenMult + seasonMods.contractBonusPt,
    rewardSeeds,
    rewardAmber: isGolden ? 2 : 0,
    rarity: 'royal',
    golden: isGolden,
  };
}

export function createInitialMarketState(
  allRun: AllRunState,
  maxWaveUnlocked: number,
  seasonLevel: number,
  rng: () => number = Math.random,
  contractLevels: Record<ContractUpgradeId, number> = createEmptyContractUpgradeLevels(),
): MarketState {
  const crops = getAccessibleCrops(maxWaveUnlocked);
  const goods = getAccessibleGoods(allRun, maxWaveUnlocked);
  const boostedCrop = crops[Math.floor(rng() * crops.length)];
  const boostedGood = goods[Math.floor(rng() * goods.length)];
  const boostedCropMult = Number((1.6 + rng() * 0.7).toFixed(1));
  const boostedGoodMult = Number((1.5 + rng() * 0.6).toFixed(1));
  const slotCount = getContractSlotCount(contractLevels);
  const contracts: MarketContract[] = [];
  for (let i = 0; i < slotCount; i++) {
    contracts.push(
      makeContract(
        i + 1,
        i,
        allRun,
        contractLevels,
        maxWaveUnlocked,
        seasonLevel,
        undefined,
        undefined,
        rng,
      ),
    );
  }

  return {
    boostedCrop,
    boostedCropMult,
    boostedGood,
    boostedGoodMult,
    refreshTimer: getMarketRefreshSeconds(allRun),
    rerollCooldown: 0,
    contracts,
    contractsCompletedThisRun: 0,
  };
}

export function getEffectiveSellPrice(state: GameState, id: ResourceId): {
  price: number;
  basePrice: number;
  multiplier: number;
  isBoosted: boolean;
} {
  const isCrop = id in CROPS;
  const basePrice = isCrop ? CROPS[id as CropId].sellPrice : GOODS[id as GoodId].sellPrice;
  const { market } = state.currentRun;
  const isBoosted = isCrop ? market.boostedCrop === id : market.boostedGood === id;
  const multiplier = isBoosted
    ? isCrop
      ? market.boostedCropMult
      : market.boostedGoodMult
    : 1;
  const scaleMult = getMarketPriceMultiplier(state.allRun);
  return {
    price: Math.max(1, Math.round(basePrice * multiplier * scaleMult)),
    basePrice,
    multiplier,
    isBoosted,
  };
}

export function canFulfillMarketContract(state: GameState, contractId: string): boolean {
  const c = state.currentRun.market.contracts.find((item) => item.id === contractId);
  if (!c) return false;
  return getResourceAmount(state.currentRun, c.resourceId) >= c.amount;
}

export function fulfillMarketContract(
  state: GameState,
  contractId: string,
  rng: () => number = Math.random,
): MarketContract | null {
  const contracts = state.currentRun.market.contracts;
  const idx = contracts.findIndex((c) => c.id === contractId);
  if (idx === -1) return null;
  const contract = contracts[idx];
  if (getResourceAmount(state.currentRun, contract.resourceId) < contract.amount) return null;

  addResource(state.currentRun, contract.resourceId, -contract.amount);
  state.currentRun.coins += contract.rewardCoins;
  addSeasonXp(state.currentRun, contract.rewardXp);
  addPlayerXp(state.allRun, contract.rewardXp);
  state.currentRun.contractPoints += contract.rewardPoints ?? 1;
  if (contract.rewardSeeds > 0) {
    state.allRun.ancestralSeeds += contract.rewardSeeds;
  }
  if (contract.rewardAmber > 0) {
    addSolarAmber(state.allRun, contract.rewardAmber);
  }
  state.currentRun.market.contractsCompletedThisRun += 1;
  state.allRun.totalContractsFulfilled += 1;

  const nextSeq = state.currentRun.market.contractsCompletedThisRun + 10 + idx;
  contracts[idx] = makeContract(
    nextSeq,
    idx,
    state.allRun,
    state.currentRun.contractUpgradeLevels,
    state.currentRun.maxWaveUnlocked,
    state.currentRun.seasonLevel,
    state.currentRun.crops,
    state.currentRun.goods,
    rng,
  );
  return contract;
}

export function fulfillAllReadyContracts(
  state: GameState,
  rng: () => number = Math.random,
): {
  count: number;
  totalCoins: number;
  totalPoints: number;
  totalSeeds: number;
  totalAmber: number;
} {
  let count = 0;
  let totalCoins = 0;
  let totalPoints = 0;
  let totalSeeds = 0;
  let totalAmber = 0;
  let guard = 0;

  while (guard < 25) {
    guard += 1;
    const ready = state.currentRun.market.contracts.find((c) =>
      canFulfillMarketContract(state, c.id),
    );
    if (!ready) break;
    const done = fulfillMarketContract(state, ready.id, rng);
    if (!done) break;
    count += 1;
    totalCoins += done.rewardCoins;
    totalPoints += done.rewardPoints;
    totalSeeds += done.rewardSeeds;
    totalAmber += done.rewardAmber;
  }

  return { count, totalCoins, totalPoints, totalSeeds, totalAmber };
}

export function buyContractUpgrade(
  state: GameState,
  id: ContractUpgradeId,
  rng: () => number = Math.random,
): boolean {
  const cfg = CONTRACT_UPGRADES[id];
  const level = state.currentRun.contractUpgradeLevels[id];
  if (level >= cfg.maxLevel) return false;
  const cost = cfg.pointCosts[level];
  if (state.currentRun.contractPoints < cost) return false;

  state.currentRun.contractPoints -= cost;
  state.currentRun.contractUpgradeLevels[id] = level + 1;

  if (id === 'contract_slots') {
    const newSlotIdx = state.currentRun.market.contracts.length;
    const seq = state.currentRun.market.contractsCompletedThisRun + 100 + newSlotIdx;
    state.currentRun.market.contracts.push(
      makeContract(
        seq,
        newSlotIdx,
        state.allRun,
        state.currentRun.contractUpgradeLevels,
        state.currentRun.maxWaveUnlocked,
        state.currentRun.seasonLevel,
        state.currentRun.crops,
        state.currentRun.goods,
        rng,
      ),
    );
  } else if (id === 'auto_deliver') {
    state.currentRun.autoContractEnabled = true;
  }
  return true;
}

export function toggleAutoContract(state: GameState): boolean {
  if (state.currentRun.contractUpgradeLevels.auto_deliver <= 0) return false;
  state.currentRun.autoContractEnabled = !state.currentRun.autoContractEnabled;
  return state.currentRun.autoContractEnabled;
}

export function rerollMarketOffers(
  state: GameState,
  force = false,
  rng: () => number = Math.random,
): boolean {
  const m = state.currentRun.market;
  if (!force && m.rerollCooldown > 0) return false;

  const crops = getAccessibleCrops(state.currentRun.maxWaveUnlocked, state.currentRun.crops);
  const goods = getAccessibleGoods(
    state.allRun,
    state.currentRun.maxWaveUnlocked,
    state.currentRun.goods,
  );
  m.boostedCrop = crops[Math.floor(rng() * crops.length)];
  m.boostedGood = goods[Math.floor(rng() * goods.length)];
  m.boostedCropMult = Number((1.6 + rng() * 0.7).toFixed(1));
  m.boostedGoodMult = Number((1.5 + rng() * 0.6).toFixed(1));
  m.refreshTimer = getMarketRefreshSeconds(state.allRun);

  if (!force) {
    m.rerollCooldown = getContractRerollCooldownSeconds(state.allRun);
    const baseSeq = m.contractsCompletedThisRun + Math.floor(rng() * 1000) + 20;
    const slotCount = getContractSlotCount(state.currentRun.contractUpgradeLevels);
    m.contracts = [];
    for (let i = 0; i < slotCount; i++) {
      m.contracts.push(
        makeContract(
          baseSeq + i,
          i,
          state.allRun,
          state.currentRun.contractUpgradeLevels,
          state.currentRun.maxWaveUnlocked,
          state.currentRun.seasonLevel,
          state.currentRun.crops,
          state.currentRun.goods,
          rng,
        ),
      );
    }
  }
  return true;
}

export function createWaveTiles(
  wave: number,
  unlockedCount: number,
  goldenChance: number,
  giantChance: number,
  options?: { initialGrowthBonus?: number; eternalSap?: boolean; hpMult?: number },
  rng: () => number = Math.random,
): TileState[] {
  const stats = getWaveStats(wave, Boolean(options?.eternalSap));
  const unlockedSet = getUnlockedTileSet(unlockedCount);
  const tiles: TileState[] = [];
  let guaranteedGoldenLeft = stats.isSanctuary ? 2 : stats.isAbundant && goldenChance > 0 ? 1 : 0;
  let guaranteedGiantLeft = stats.isSanctuary ? 2 : 0;
  const bonusFrac = Math.min(0.85, Math.max(0, options?.initialGrowthBonus ?? 0));
  const hpMult = options?.hpMult ?? 1;

  for (let i = 0; i < TILE_COUNT; i++) {
    const locked = !unlockedSet.has(i);
    let golden = !locked && goldenChance > 0 && rng() < goldenChance;
    if (!locked && guaranteedGoldenLeft > 0 && !golden) {
      golden = true;
      guaranteedGoldenLeft -= 1;
    }
    let giant = !locked && giantChance > 0 && rng() < giantChance;
    if (!locked && guaranteedGiantLeft > 0 && !giant) {
      giant = true;
      guaranteedGiantLeft -= 1;
    }
    const maxHp = Math.max(1, Math.round((giant ? stats.hp * 2 : stats.hp) * hpMult));
    const baseInitialFrac = Math.min(0.92, bonusFrac + rng() * (bonusFrac > 0 ? 0.08 : 0.2));
    const initialGrowth = locked ? 0 : stats.growthSeconds * baseInitialFrac;
    tiles.push({
      index: i,
      locked,
      cropId: stats.cropId,
      stage: 'growing',
      growth: initialGrowth,
      maxGrowth: stats.growthSeconds,
      hp: maxHp,
      maxHp,
      golden,
      giant,
    });
  }
  return tiles;
}

export function createInitialHelpers(beeCount: number): HelperState[] {
  const helpers: HelperState[] = [];
  for (let i = 0; i < beeCount; i++) {
    helpers.push({
      id: `bee-${i + 1}`,
      kind: 'bee',
      x: 0.5 + (i % 4),
      y: 0.5 + Math.floor(i / 4),
      targetIndex: null,
      actionCooldown: 0.6 + i * 0.35,
    });
  }
  return helpers;
}

export function createCurrentRunState(allRun: AllRunState): CurrentRunState {
  const springBonus = allRun.almanacLevels.spring_momentum;
  const unlockedCount = getUnlockedTileCount(allRun);
  const startWave = getStartingWave(allRun);

  const goldenUnlocked = allRun.highestWaveEver >= 24 || allRun.almanacLevels.golden_seeds > 0;
  const giantUnlocked =
    allRun.highestWaveEver >= 15 || allRun.year >= 2 || allRun.almanacLevels.abundant_soil > 0;
  const seasonMods = getSeasonModifiers(allRun);

  const initialGoldenChance = goldenUnlocked
    ? Math.min(
        0.75,
        ((allRun.highestWaveEver >= 24 ? 0.02 : 0) +
          allRun.workshopLevels.golden_pollen * 0.01 +
          allRun.almanacLevels.golden_seeds * 0.01 +
          allRun.amberShopLevels.golden_dew * 0.01) *
          seasonMods.specialChanceMult,
      )
    : 0;
  const initialGiantChance = giantUnlocked
    ? Math.min(
        0.75,
        ((allRun.highestWaveEver >= 15 ? 0.03 : allRun.year >= 2 ? 0.02 : 0) +
          allRun.workshopLevels.giant_fertilizer * 0.01 +
          allRun.almanacLevels.abundant_soil * 0.01 +
          allRun.amberShopLevels.golden_dew * 0.01) *
          seasonMods.specialChanceMult,
      )
    : 0;
  const initialGrowthBonus = Math.min(
    0.8,
    (allRun.highestWaveEver >= 62 ? 0.25 : 0) + allRun.almanacLevels.swift_sprout * 0.03,
  );

  const slotCount = getMillSlotCount(allRun);
  const millSlots: MillSlotState[] = [];
  for (let i = 0; i < slotCount; i++) {
    millSlots.push({
      id: i,
      recipeId: i === 0 ? 'flour' : null,
      queued: 0,
      progress: 0,
      autoLoop: false,
    });
  }

  return {
    currentWave: startWave,
    maxWaveUnlocked: startWave,
    waveUnlockProgress: 0,
    autoAdvanceWave: true,
    totalWavesClearedThisRun: 0,
    coins: 0,
    crops: {
      wheat: 0,
      apple: 0,
      berry: 0,
      pumpkin: 0,
      lavender: 0,
      starflower: 0,
    },
    goods: {
      flour: 0,
      bread: 0,
      cider: 0,
      jam: 0,
      pie: 0,
      elixir: 0,
      starlight_nectar: 0,
    },
    tiles: createWaveTiles(startWave, unlockedCount, initialGoldenChance, initialGiantChance, {
      initialGrowthBonus,
      eternalSap: allRun.highestWaveEver >= 96,
      hpMult: seasonMods.hpMult,
    }),
    helpers: createInitialHelpers(allRun.workshopLevels.apiary_hives),
    benchLevels: {
      scythe: Math.min(50, springBonus),
      watering: Math.min(50, springBonus),
      harvest_yield: 0,
      basket: 0,
      mill_stone: 0,
      sharp_edge: 0,
      giant_compost: 0,
      golden_manure: 0,
      harvest_rhythm: 0,
      chain_edge: 0,
      astral_edge: 0,
    },
    millSlots,
    market: createInitialMarketState(allRun, startWave, 1),
    contractPoints: 0,
    contractUpgradeLevels: createEmptyContractUpgradeLevels(),
    autoContractEnabled: true,
    seasonLevel: 1,
    seasonXp: 0,
    dewCharges: 0,
    totalHarvestsThisRun: 0,
    momentum: 0,
    momentumDecayTimer: 0,
    sprinklerTimer: 0,
    autoBenchTimer: 0,
    autoContractTimer: 0,
    obeliskFight: null,
  };
}

export function createInitialState(now: number = Date.now()): GameState {
  const allRun: AllRunState = {
    playerLevel: 1,
    playerXp: 0,
    obeliskLevel: 0,
    year: 1,
    calendarSeason: 'spring',
    seasonsCompletedThisYear: 0,
    isRadiantSeason: false,
    preferredNextSeason: null,
    yearRings: 0,
    totalLifetimeYearRings: 0,
    ascensionRank: 0,
    totalAscensions: 0,
    ancestralSeeds: 0,
    solarAmber: 0,
    totalLifetimeAmber: 0,
    highestWaveEver: 1,
    sanctuary100Cleared: false,
    completedFairs: [],
    workshopLevels: {
      plot_size: 0,
      apiary_hives: 0,
      mill_silos: 0,
      cross_scythe: 0,
      area_watering: 0,
      miller_craft: 0,
      market_scale: 0,
      special_resonance: 0,
      giant_fertilizer: 0,
      golden_pollen: 0,
      amber_sap: 0,
      auto_mill_loop: 0,
      auto_sprinkler: 0,
      auto_bench: 0,
      merchant_bell: 0,
      butterfly_wings: 0,
    },
    yearUpgradeLevels: {
      spring_bloom: 0,
      summer_solstice: 0,
      autumn_cellar: 0,
      winter_hearth: 0,
      eternal_rings: 0,
      solstice_vault: 0,
      radiant_seasons: 0,
      calendar_mastery: 0,
    },
    autoBenchEnabled: true,
    almanacLevels: {
      ancestral_steel: 0,
      living_spring: 0,
      critical_scythe: 0,
      soil_memory: 0,
      golden_seeds: 0,
      abundant_soil: 0,
      spring_momentum: 0,
      offline_efficiency: 0,
      extra_mill_slot: 0,
      tool_reservoir: 0,
      wave_momentum: 0,
      wave_skip: 0,
      starting_wave: 0,
      wall_breaker: 0,
      season_might: 0,
      swift_sprout: 0,
    },
    amberShopLevels: {
      sap_flow: 0,
      sap_vessel: 0,
      crystallization: 0,
      butterfly_nectar: 0,
      amber_shake_unlock: 0,
      auto_wind_gift: 0,
      golden_scythe_blessing: 0,
      golden_dew: 0,
      wave_surge: 0,
    },
    tools: {
      rain_shower: {
        charges: 2,
        maxCharges: TOOLS.rain_shower.baseMaxCharges,
        rechargeProgress: 0,
      },
      scythe_sweep: {
        charges: 1,
        maxCharges: TOOLS.scythe_sweep.baseMaxCharges,
        rechargeProgress: 0,
      },
      amber_shake: {
        charges: 0,
        maxCharges: TOOLS.amber_shake.baseMaxCharges,
        rechargeProgress: 0,
      },
    },
    windGift: {
      charges: 0,
      maxCharges: WIND_GIFT_MAX_CHARGES,
      rechargeProgress: 0,
    },
    companions: {
      bee_queen: { level: 1, xp: 0 },
      sheepdog: { level: 1, xp: 0 },
      mill_fox: { level: 1, xp: 0 },
      night_owl: { level: 1, xp: 0 },
    },
    lifetimeHarvestsByCrop: {
      wheat: 0,
      apple: 0,
      berry: 0,
      pumpkin: 0,
      lavender: 0,
      starflower: 0,
    },
    lifetimeCraftedByGood: {
      flour: 0,
      bread: 0,
      cider: 0,
      jam: 0,
      pie: 0,
      elixir: 0,
      starlight_nectar: 0,
    },
    totalLifetimeHarvests: 0,
    totalLifetimeCrits: 0,
    totalLifetimeGiants: 0,
    totalLifetimeGoldens: 0,
    totalButterfliesCaught: 0,
    totalContractsFulfilled: 0,
  };

  return {
    version: SAVE_VERSION,
    lastSavedAt: now,
    weatherClockSeconds: 0,
    currentRun: createCurrentRunState(allRun),
    allRun,
    settings: {
      reducedMotion: false,
      soundEnabled: true,
      menuTheme: 'parchment',
      clickZoneMode: 'all',
      onboardingDismissed: false,
    },
  };
}

export function getResourceAmount(run: CurrentRunState, id: ResourceId): number {
  if (id in run.crops) return run.crops[id as CropId];
  return run.goods[id as GoodId];
}

export function addResource(run: CurrentRunState, id: ResourceId, amount: number): void {
  if (id in run.crops) {
    run.crops[id as CropId] += amount;
  } else {
    run.goods[id as GoodId] += amount;
  }
}

export function canAffordCosts(run: CurrentRunState, costs?: CostItem[]): boolean {
  if (!costs || costs.length === 0) return false;
  for (const c of costs) {
    if (c.kind === 'coins') {
      if (run.coins < c.amount) return false;
    } else if (c.id) {
      if (getResourceAmount(run, c.id) < c.amount) return false;
    }
  }
  return true;
}

function spendCosts(run: CurrentRunState, costs: CostItem[]): void {
  for (const c of costs) {
    if (c.kind === 'coins') {
      run.coins -= c.amount;
    } else if (c.id) {
      addResource(run, c.id, -c.amount);
    }
  }
}

function addSeasonXp(run: CurrentRunState, xp: number): void {
  run.seasonXp += xp;
  while (run.seasonXp >= getSeasonXpRequired(run.seasonLevel)) {
    run.seasonXp -= getSeasonXpRequired(run.seasonLevel);
    run.seasonLevel += 1;
  }
}

export function addPlayerXp(
  allRun: AllRunState,
  xp: number,
  events?: VisualEvent[],
): void {
  if (xp <= 0) return;
  allRun.playerXp += xp;
  let req = getPlayerXpRequired(allRun.playerLevel);
  while (allRun.playerXp >= req) {
    allRun.playerXp -= req;
    allRun.playerLevel += 1;
    if (events) {
      events.push({ kind: 'level_up', level: allRun.playerLevel });
    }
    req = getPlayerXpRequired(allRun.playerLevel);
  }
}

function addCompanionXp(allRun: AllRunState, id: CompanionId, xp: number): void {
  if (!isCompanionUnlocked(allRun, id)) return;
  const comp = allRun.companions[id];
  comp.xp += xp;
  while (comp.xp >= getCompanionXpRequired(comp.level)) {
    comp.xp -= getCompanionXpRequired(comp.level);
    comp.level += 1;
  }
}

function recordLifetimeResource(
  allRun: AllRunState,
  id: ResourceId,
  delta: number,
  events?: VisualEvent[],
): void {
  const prevTier = getResourceCardProgress(allRun, id).tier;
  if (id in CROPS) {
    allRun.lifetimeHarvestsByCrop[id as CropId] += delta;
  } else {
    allRun.lifetimeCraftedByGood[id as GoodId] += delta;
  }
  const nextTier = getResourceCardProgress(allRun, id).tier;
  if (events && nextTier > prevTier && allRun.highestWaveEver >= HERBARIUM_UNLOCK_WAVE) {
    events.push({ kind: 'card_tier_up', resourceId: id, tier: nextTier });
  }
}

function advanceWaveUnlockProgress(
  state: GameState,
  harvestedTiles: number,
  events?: VisualEvent[],
  rng: () => number = Math.random,
): number | null {
  const run = state.currentRun;
  if (run.currentWave !== run.maxWaveUnlocked || run.maxWaveUnlocked >= MAX_WAVE) {
    return null;
  }
  const quota = getEffectiveWaveQuota(state, run.maxWaveUnlocked);
  run.waveUnlockProgress += harvestedTiles;
  if (run.waveUnlockProgress >= quota) {
    run.waveUnlockProgress = 0;
    const prevWave = run.maxWaveUnlocked;
    const skipChance = getWaveSkipChance(state);
    const didSkip = prevWave + 2 <= MAX_WAVE && skipChance > 0 && rng() < skipChance;
    const jump = didSkip ? 2 : 1;
    run.maxWaveUnlocked = Math.min(MAX_WAVE, prevWave + jump);
    state.allRun.highestWaveEver = Math.max(state.allRun.highestWaveEver, run.maxWaveUnlocked);

    // Check if we crossed a 10-wave milestone during the unlock (even if skipped over!)
    let milestone = getMilestoneAtWave(run.maxWaveUnlocked);
    if (!milestone && didSkip) {
      milestone = getMilestoneAtWave(prevWave + 1);
    }

    if (events) {
      events.push({
        kind: 'wave_unlock',
        wave: run.maxWaveUnlocked,
        skipped: didSkip,
        milestoneId: milestone?.id,
      });
    }
    return run.maxWaveUnlocked;
  }
  return null;
}

function harvestTileInternal(
  state: GameState,
  tile: TileState,
  baseDamage: number,
  isManual: boolean,
  allowChain: boolean,
  events: VisualEvent[],
  rng: () => number,
): void {
  if (tile.locked || tile.stage !== 'mature') return;

  const eternalSap = isWaveMechanicUnlocked(state, 'eternal_sap');
  const waveStats = getWaveStats(state.currentRun.currentWave, eternalSap);

  // Wall Breaker bonus against Wall waves, Sanctuary 100, and Giant crops!
  const wallBreakerLvl = state.allRun.almanacLevels.wall_breaker;
  const wallMult =
    wallBreakerLvl > 0 && (tile.giant || waveStats.isWall || waveStats.isSanctuary)
      ? 1 + wallBreakerLvl * 0.1
      : 1;
  const effectiveBase = Math.max(0.01, Number((baseDamage * wallMult).toFixed(2)));

  const seasonMods = getSeasonModifiers(state.allRun);
  const canCrit = isManual || eternalSap;
  const crit = canCrit && rng() < getCritChance(state);
  const astral = crit && rng() < getAstralCritChance(state);
  const damage = astral
    ? Number((effectiveBase * 5 * seasonMods.critDamageMult).toFixed(2))
    : crit
      ? Number((effectiveBase * 2.5 * seasonMods.critDamageMult).toFixed(2))
      : effectiveBase;

  if (crit) {
    state.allRun.totalLifetimeCrits += 1;
    addCompanionXp(state.allRun, 'night_owl', astral ? 3 : 1);
    // Summer signature mechanic: Crits ripen a growing tile immediately!
    if (seasonMods.critRipenFraction > 0) {
      const growing = state.currentRun.tiles.filter(
        (t) => !t.locked && t.stage === 'growing' && t.index !== tile.index,
      );
      if (growing.length > 0) {
        const pick = growing[Math.floor(rng() * growing.length)];
        const addG = pick.maxGrowth * seasonMods.critRipenFraction;
        pick.growth = Math.min(pick.maxGrowth, pick.growth + addG);
        events.push({ kind: 'water', tileIndex: pick.index, amount: addG, tag: 'crit_ripen' });
        if (pick.growth >= pick.maxGrowth) {
          pick.stage = 'mature';
          events.push({ kind: 'mature', tileIndex: pick.index });
        }
      }
    }
  }
  if (astral) {
    advanceWaveUnlockProgress(state, 1, events, rng);
  }

  const rhythmLvl = state.currentRun.benchLevels.harvest_rhythm;
  const momentumMult = 1 + rhythmLvl * 0.08;
  const momentumHold = 4.0 + rhythmLvl * 0.5;

  if (isManual && isWaveMechanicUnlocked(state, 'harvest_momentum')) {
    state.currentRun.momentum = Math.min(100, state.currentRun.momentum + 6 * momentumMult);
    state.currentRun.momentumDecayTimer = momentumHold;
  }

  tile.hp = Math.max(0, Number((tile.hp - damage).toFixed(2)));
  events.push({ kind: 'hit', tileIndex: tile.index, damage, crit, astral });

  if (allowChain && isManual && rng() < getChainScytheChance(state)) {
    const others = state.currentRun.tiles.filter(
      (t) => !t.locked && t.stage === 'mature' && t.index !== tile.index,
    );
    const chainDmg = Math.max(0.01, Number((baseDamage * 0.75).toFixed(2)));
    const picks = others.slice(0, 2);
    for (const target of picks) {
      events.push({ kind: 'chain_arc', fromTile: tile.index, toTile: target.index });
      harvestTileInternal(state, target, chainDmg, true, false, events, rng);
    }
  }

  if (tile.hp > 0) return;

  tile.stage = 'harvested';
  const doubled = rng() < getDoubleHarvestChance(state);
  const useDew = isManual && state.currentRun.dewCharges > 0;
  if (useDew) {
    state.currentRun.dewCharges -= 1;
  }
  if (isManual && isWaveMechanicUnlocked(state, 'harvest_momentum')) {
    state.currentRun.momentum = Math.min(100, state.currentRun.momentum + 10 * momentumMult);
    state.currentRun.momentumDecayTimer = momentumHold;
  }

  const abundant = waveStats.isAbundant;
  const sanctuaryMult = waveStats.isSanctuary ? 5 : abundant ? 2 : 1;
  const mult =
    getYieldMultiplier(state, useDew, tile.cropId) *
    sanctuaryMult *
    (tile.golden ? getGoldenMultiplier(state.allRun) : 1) *
    (tile.giant ? getGiantMultiplier(state.allRun) : 1) *
    (doubled ? 2 : 1);
  const exactYield = waveStats.baseYield * mult;
  const wholeYield = Math.floor(exactYield);
  const fracYield = exactYield - wholeYield;
  const amount = Math.max(1, wholeYield + (fracYield > 0 && rng() < fracYield ? 1 : 0));

  state.currentRun.crops[tile.cropId] += amount;
  state.currentRun.totalHarvestsThisRun += 1;
  state.allRun.totalLifetimeHarvests += 1;
  if (tile.giant) {
    state.allRun.totalLifetimeGiants += 1;
    addCompanionXp(state.allRun, 'night_owl', 2);
  }
  if (tile.golden) {
    state.allRun.totalLifetimeGoldens += 1;
    addCompanionXp(state.allRun, 'night_owl', 3);
    const coinDrop = Math.max(5, Math.round(amount * CROPS[tile.cropId].sellPrice * 0.75));
    state.currentRun.coins += coinDrop;
  }

  let bonusGoodId: GoodId | undefined;
  if (
    (tile.giant || tile.golden) &&
    isWaveMechanicUnlocked(state, 'overharvest_mill') &&
    rng() < 0.15
  ) {
    const associated = CROPS[tile.cropId].associatedGood;
    const dropGood = isFairCompleted(state.allRun, GOODS[associated].requiresFair)
      ? associated
      : 'flour';
    state.currentRun.goods[dropGood] += 1;
    recordLifetimeResource(state.allRun, dropGood, 1, events);
    bonusGoodId = dropGood;
  }

  // Parallel Solar Amber Crystallization (unlocked at Wave 15 or Fair 1!)
  let amberDropped = 0;
  const amberChance = getAmberDropChance(state, tile.giant || tile.golden);
  if (amberChance > 0 && rng() < amberChance) {
    amberDropped = 1;
    addSolarAmber(state.allRun, amberDropped);
    events.push({ kind: 'amber_drop', tileIndex: tile.index, amount: amberDropped });
  }

  recordLifetimeResource(state.allRun, tile.cropId, amount, events);
  const harvestXp = (tile.golden ? 4 : 1) + (tile.giant ? 3 : 0) + (abundant ? 2 : 0);
  addSeasonXp(state.currentRun, harvestXp);
  addPlayerXp(state.allRun, harvestXp, events);
  if (isManual) {
    addCompanionXp(state.allRun, 'sheepdog', 1);
  }

  const unlockedNow = advanceWaveUnlockProgress(state, 1, events, rng);

  events.push({
    kind: 'harvest',
    tileIndex: tile.index,
    cropId: tile.cropId,
    amount,
    golden: tile.golden,
    giant: tile.giant,
    abundant,
    doubled,
    bonusGoodId,
    amberDropped: amberDropped > 0 ? amberDropped : undefined,
  });

  // Spring signature mechanic: regrow chance sprouts harvested tile straight to 50% immediately!
  if (
    seasonMods.regrowChance > 0 &&
    !state.currentRun.tiles.every((t) => t.locked || t.stage === 'harvested') &&
    rng() < seasonMods.regrowChance
  ) {
    tile.stage = 'growing';
    tile.growth = tile.maxGrowth * 0.5;
    tile.hp = tile.maxHp;
    events.push({ kind: 'water', tileIndex: tile.index, amount: tile.growth, tag: 'regrow' });
  }

  // Check for full wave clear across all unlocked tiles
  const allHarvested = state.currentRun.tiles.every((t) => t.locked || t.stage === 'harvested');
  if (allHarvested) {
    state.currentRun.totalWavesClearedThisRun += 1;
    const unlockedCount = getUnlockedTileCount(state.allRun);
    const bonusAmount = Math.max(
      1,
      Math.round(
        unlockedCount *
          waveStats.baseYield *
          (waveStats.isSanctuary ? 1.5 : abundant ? 0.55 : 0.3) *
          getYieldMultiplier(state, false, tile.cropId),
      ),
    );
    state.currentRun.crops[tile.cropId] += bonusAmount;
    recordLifetimeResource(state.allRun, tile.cropId, bonusAmount, events);
    const waveClearXp = Math.max(2, Math.round(unlockedCount * 0.5)) + (abundant ? 4 : 0);
    addSeasonXp(state.currentRun, waveClearXp);
    addPlayerXp(state.allRun, waveClearXp, events);
    addCompanionXp(state.allRun, 'sheepdog', 2);

    let sanctuaryCleared = false;
    if (waveStats.isSanctuary && !state.allRun.sanctuary100Cleared) {
      state.allRun.sanctuary100Cleared = true;
      sanctuaryCleared = true;
    }

    let unlockedNewWave = unlockedNow;
    if (
      state.currentRun.autoAdvanceWave &&
      state.currentRun.currentWave < state.currentRun.maxWaveUnlocked
    ) {
      state.currentRun.currentWave = state.currentRun.maxWaveUnlocked;
      unlockedNewWave = state.currentRun.currentWave;
    }

    const nextEternalSap = isWaveMechanicUnlocked(state, 'eternal_sap');
    const nextGrowthBonus = getInitialGrowthBonus(state);
    const nextStats = getWaveStats(state.currentRun.currentWave, nextEternalSap);
    events.push({
      kind: 'wave_clear',
      cropId: tile.cropId,
      bonusAmount,
      unlockedNewWave,
      nextIsAbundant: nextStats.isAbundant,
      sanctuaryCleared,
    });
    if (nextGrowthBonus >= 0.35) {
      events.push({ kind: 'solar_dew' });
    }
    state.currentRun.tiles = createWaveTiles(
      state.currentRun.currentWave,
      unlockedCount,
      getGoldenChance(state),
      getGiantChance(state),
      {
        initialGrowthBonus: nextGrowthBonus,
        eternalSap: nextEternalSap,
        hpMult: getSeasonModifiers(state.allRun).hpMult,
      },
      rng,
    );
  }
}

export function interactTile(
  state: GameState,
  tileIndex: number,
  events: VisualEvent[] = [],
  rng: () => number = Math.random,
): VisualEvent[] {
  const tile = state.currentRun.tiles[tileIndex];
  if (!tile || tile.locked) return events;

  if (tile.stage === 'growing') {
    const water = getWaterPower(state);
    const waterZone = getEffectiveClickZoneLevel(state, 'water');
    const targets = getZoneTargetIndices(tileIndex, waterZone);
    for (const idx of targets) {
      const targetTile = state.currentRun.tiles[idx];
      if (!targetTile || targetTile.locked || targetTile.stage !== 'growing') continue;
      targetTile.growth = Math.min(targetTile.maxGrowth, targetTile.growth + water);
      events.push({ kind: 'water', tileIndex: idx, amount: water });
      if (targetTile.growth >= targetTile.maxGrowth) {
        targetTile.stage = 'mature';
        events.push({ kind: 'mature', tileIndex: idx });
      }
    }
    return events;
  }

  if (tile.stage === 'mature') {
    const power = getScythePower(state, tile.cropId);
    const harvestZone = getEffectiveClickZoneLevel(state, 'harvest');
    const targets = getZoneTargetIndices(tileIndex, harvestZone);
    for (let i = 0; i < targets.length; i++) {
      const idx = targets[i];
      const targetTile = state.currentRun.tiles[idx];
      if (targetTile && !targetTile.locked && targetTile.stage === 'mature') {
        harvestTileInternal(state, targetTile, power, true, i === 0, events, rng);
      }
    }
  }

  return events;
}

function tickTools(state: GameState, dt: number): number {
  let restored = 0;
  for (const toolId of ['rain_shower', 'scythe_sweep', 'amber_shake'] as ToolId[]) {
    if (!isToolUnlocked(state.allRun, toolId)) continue;
    const tool = state.allRun.tools[toolId];
    const maxCharges = getToolMaxCharges(toolId, state.allRun);
    tool.maxCharges = maxCharges;
    if (tool.charges >= maxCharges) {
      tool.rechargeProgress = 0;
      continue;
    }
    const rechargeTime = getToolRechargeSeconds(toolId, state.allRun);
    tool.rechargeProgress += dt;
    while (tool.rechargeProgress >= rechargeTime && tool.charges < maxCharges) {
      tool.rechargeProgress -= rechargeTime;
      tool.charges += 1;
      restored += 1;
    }
    if (tool.charges >= maxCharges) {
      tool.rechargeProgress = 0;
    }
  }
  return restored;
}

function tickWindGift(state: GameState, dt: number): number {
  if (state.allRun.obeliskLevel < 3) return 0;
  const gift = state.allRun.windGift;
  const maxCharges = getWindGiftMaxCharges(state.allRun);
  gift.maxCharges = maxCharges;
  if (gift.charges >= maxCharges) {
    gift.rechargeProgress = 0;
    return 0;
  }
  const rechargeSeconds = getWindGiftRechargeSeconds(state.allRun);
  let restored = 0;
  gift.rechargeProgress += dt;
  while (gift.rechargeProgress >= rechargeSeconds && gift.charges < maxCharges) {
    gift.rechargeProgress -= rechargeSeconds;
    gift.charges += 1;
    restored += 1;
  }
  if (gift.charges >= maxCharges) {
    gift.rechargeProgress = 0;
  }
  return restored;
}

function tickMarket(state: GameState, dt: number, rng: () => number): void {
  const m = state.currentRun.market;
  if (m.rerollCooldown > 0) {
    m.rerollCooldown = Math.max(0, m.rerollCooldown - dt);
  }
  m.refreshTimer -= dt;
  if (m.refreshTimer <= 0) {
    rerollMarketOffers(state, true, rng);
  }
}

function tickMill(
  state: GameState,
  dt: number,
  craftedOut?: Partial<Record<GoodId, number>>,
  events?: VisualEvent[],
  rng: () => number = Math.random,
): void {
  const allowAuto = state.allRun.workshopLevels.auto_mill_loop > 0;
  const foxDoubleChance = isCompanionUnlocked(state.allRun, 'mill_fox')
    ? (state.allRun.companions.mill_fox.level - 1) * 0.015
    : 0;
  const workshopDoubleChance = state.allRun.workshopLevels.miller_craft * 0.015;
  const autumnDoubleChance = getSeasonModifiers(state.allRun).millDoubleBonus;
  const doubleBatchChance = Math.min(0.85, foxDoubleChance + workshopDoubleChance + autumnDoubleChance);

  for (const slot of state.currentRun.millSlots) {
    if (!slot.recipeId) continue;
    const recipe = GOODS[slot.recipeId];
    const speed = getMillSpeedMultiplier(state, recipe.id);

    if (slot.queued <= 0 && allowAuto && slot.autoLoop) {
      if (getResourceAmount(state.currentRun, recipe.inputId) >= recipe.inputAmount) {
        addResource(state.currentRun, recipe.inputId, -recipe.inputAmount);
        slot.queued = 1;
      }
    }

    if (slot.queued <= 0) {
      slot.progress = 0;
      continue;
    }

    slot.progress += dt * speed;
    while (slot.progress >= recipe.craftSeconds && slot.queued > 0) {
      slot.progress -= recipe.craftSeconds;
      slot.queued -= 1;
      const produced = rng() < doubleBatchChance ? 2 : 1;
      state.currentRun.goods[recipe.id] += produced;
      recordLifetimeResource(state.allRun, recipe.id, produced, events);
      addSeasonXp(state.currentRun, 4 * produced);
      addPlayerXp(state.allRun, 4 * produced, events);
      addCompanionXp(state.allRun, 'mill_fox', 3);
      if (craftedOut) {
        craftedOut[recipe.id] = (craftedOut[recipe.id] ?? 0) + produced;
      }

      if (slot.queued === 0 && allowAuto && slot.autoLoop) {
        if (getResourceAmount(state.currentRun, recipe.inputId) >= recipe.inputAmount) {
          addResource(state.currentRun, recipe.inputId, -recipe.inputAmount);
          slot.queued = 1;
        }
      }
    }
  }
}

function tickHelpers(
  state: GameState,
  dt: number,
  events: VisualEvent[],
  rng: () => number,
): void {
  const helpers = state.currentRun.helpers;
  if (helpers.length === 0) return;

  const beeInterval = Math.max(
    0.65,
    3.8 /
      (1 +
        (state.allRun.companions.bee_queen.level - 1) * 0.04 +
        state.allRun.workshopLevels.apiary_hives * 0.04 +
        getSeasonModifiers(state.allRun).beeSpeedBonus),
  );
  const beeWaterScale = 0.7 * (1 + state.allRun.workshopLevels.auto_sprinkler * 0.05);
  const moveSpeed = 2.2;
  const eternalSap = isWaveMechanicUnlocked(state, 'eternal_sap');

  for (const helper of helpers) {
    let target =
      helper.targetIndex !== null ? state.currentRun.tiles[helper.targetIndex] : undefined;
    if (!target || target.locked || target.stage === 'harvested') {
      const mature = state.currentRun.tiles.filter((t) => !t.locked && t.stage === 'mature');
      const growing = state.currentRun.tiles.filter((t) => !t.locked && t.stage === 'growing');
      const pool = mature.length > 0 ? mature : growing;
      if (pool.length === 0) {
        helper.targetIndex = null;
        continue;
      }
      target = pool[Math.floor(rng() * pool.length)];
      helper.targetIndex = target.index;
    }

    const tx = (target.index % GRID_SIZE) + 0.5;
    const ty = Math.floor(target.index / GRID_SIZE) + 0.5;
    const dx = tx - helper.x;
    const dy = ty - helper.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 0.12) {
      const step = Math.min(dist, moveSpeed * dt);
      helper.x += (dx / dist) * step;
      helper.y += (dy / dist) * step;
    } else {
      helper.actionCooldown -= dt;
      if (helper.actionCooldown <= 0) {
        helper.actionCooldown = beeInterval;
        if (target.stage === 'mature') {
          const powerScale = eternalSap ? 1.0 : 0.75;
          const dmg = Math.max(1, Math.ceil(getScythePower(state, target.cropId) * powerScale));
          harvestTileInternal(state, target, dmg, false, false, events, rng);
          addCompanionXp(state.allRun, 'bee_queen', 1);
        } else if (target.stage === 'growing') {
          const water = getWaterPower(state) * beeWaterScale;
          target.growth = Math.min(target.maxGrowth, target.growth + water);
          events.push({ kind: 'water', tileIndex: target.index, amount: water });
          if (target.growth >= target.maxGrowth) {
            target.stage = 'mature';
            events.push({ kind: 'mature', tileIndex: target.index });
          }
          addCompanionXp(state.allRun, 'bee_queen', 1);
        }
        if (target.stage === 'harvested') {
          helper.targetIndex = null;
        }
      }
    }
  }
}

export function getObeliskBeeDps(state: GameState): number {
  const helperCount = state.currentRun.helpers.length;
  if (helperCount <= 0) return 0;
  const eternalSap = isWaveMechanicUnlocked(state, 'eternal_sap');
  const beeInterval = Math.max(
    0.65,
    3.8 /
      (1 +
        (state.allRun.companions.bee_queen.level - 1) * 0.04 +
        state.allRun.workshopLevels.apiary_hives * 0.04 +
        getSeasonModifiers(state.allRun).beeSpeedBonus),
  );
  const powerPerHit = getScythePower(state) * (eternalSap ? 1.0 : 0.75);
  return Number(((helperCount * powerPerHit) / beeInterval).toFixed(2));
}

export function getObeliskEstimatedTotalDamage(state: GameState): number {
  const next = getNextObeliskTier(state.allRun);
  if (!next) return 0;
  const wallBreakerMult = 1 + state.allRun.almanacLevels.wall_breaker * 0.1;
  const baseHit = getScythePower(state) * wallBreakerMult;
  const critChance = getCritChance(state);
  const seasonCritMult = getSeasonModifiers(state.allRun).critDamageMult;
  const avgManualHit = baseHit * (1 + critChance * (2.5 * seasonCritMult - 1));
  const manualDps = avgManualHit / OBELISK_ATTACK_COOLDOWN;
  const beeDps = getObeliskBeeDps(state);
  return Math.round((manualDps + beeDps) * next.timeLimitSeconds);
}

export function isObeliskChallengeReady(state: GameState): boolean {
  const next = getNextObeliskTier(state.allRun);
  if (!next) return false;
  return getObeliskEstimatedTotalDamage(state) >= next.hp * 0.98;
}

function finalizeObeliskVictory(
  state: GameState,
  fight: ObeliskFightState,
  events: VisualEvent[],
): void {
  const tierCfg = OBELISK_TIERS[fight.tier - 1];
  fight.hp = 0;
  fight.lastResult = 'victory';
  if (!tierCfg) return;
  if (state.allRun.obeliskLevel < tierCfg.level) {
    state.allRun.obeliskLevel = tierCfg.level;
    addPlayerXp(state.allRun, 15 * tierCfg.level, events);
    addSeasonXp(state.currentRun, 10 * tierCfg.level);
    if (tierCfg.level === 3) {
      // Celebratory first Solar Amber & Wind Gift when unlocking Amber Tech Tier!
      addSolarAmber(state.allRun, 2);
      state.allRun.windGift.charges = Math.max(1, state.allRun.windGift.charges);
    }
    events.push({
      kind: 'obelisk_defeated',
      level: tierCfg.level,
      name: tierCfg.name,
      unlockShort: tierCfg.unlockShort,
    });
  }
}

export function startObeliskFight(state: GameState): ObeliskFightState | null {
  const next = getNextObeliskTier(state.allRun);
  if (!next) return null;
  const fight: ObeliskFightState = {
    tier: next.level,
    hp: next.hp,
    maxHp: next.hp,
    timeRemaining: next.timeLimitSeconds,
    timeLimit: next.timeLimitSeconds,
    attackCooldown: 0,
    beeTickTimer: 0,
    damageDealt: 0,
    hitsLanded: 0,
    lastResult: 'none',
  };
  state.currentRun.obeliskFight = fight;
  return fight;
}

export function cancelObeliskFight(state: GameState): void {
  state.currentRun.obeliskFight = null;
}

export function attackObelisk(
  state: GameState,
  events: VisualEvent[] = [],
  rng: () => number = Math.random,
): { dealt: number; crit: boolean; astral: boolean; defeated: boolean } | null {
  const fight = state.currentRun.obeliskFight;
  if (!fight || fight.lastResult !== 'none') return null;
  if (fight.attackCooldown > 0) return null;

  fight.attackCooldown = OBELISK_ATTACK_COOLDOWN;
  const wallBreakerMult = 1 + state.allRun.almanacLevels.wall_breaker * 0.1;
  const baseDmg = getScythePower(state) * wallBreakerMult;
  const seasonMods = getSeasonModifiers(state.allRun);
  const crit = rng() < getCritChance(state);
  const astral = crit && rng() < getAstralCritChance(state);
  const dealt = Number(
    (
      astral
        ? baseDmg * 5 * seasonMods.critDamageMult
        : crit
          ? baseDmg * 2.5 * seasonMods.critDamageMult
          : baseDmg
    ).toFixed(2),
  );

  if (crit) {
    state.allRun.totalLifetimeCrits += 1;
    addCompanionXp(state.allRun, 'night_owl', astral ? 3 : 1);
  }
  if (isWaveMechanicUnlocked(state, 'harvest_momentum')) {
    const rhythmLvl = state.currentRun.benchLevels.harvest_rhythm;
    state.currentRun.momentum = Math.min(100, state.currentRun.momentum + 6 * (1 + rhythmLvl * 0.08));
    state.currentRun.momentumDecayTimer = 4.0 + rhythmLvl * 0.5;
  }

  fight.hp = Math.max(0, Number((fight.hp - dealt).toFixed(2)));
  fight.damageDealt = Number((fight.damageDealt + dealt).toFixed(2));
  fight.hitsLanded += 1;

  if (fight.hp <= 0) {
    finalizeObeliskVictory(state, fight, events);
    return { dealt, crit, astral, defeated: true };
  }
  return { dealt, crit, astral, defeated: false };
}

function tickObeliskFight(
  state: GameState,
  dt: number,
  events: VisualEvent[],
  _rng: () => number,
): void {
  const fight = state.currentRun.obeliskFight;
  if (!fight || fight.lastResult !== 'none') return;

  fight.attackCooldown = Math.max(0, fight.attackCooldown - dt);
  fight.timeRemaining = Math.max(0, fight.timeRemaining - dt);

  const beeDps = getObeliskBeeDps(state);
  if (beeDps > 0) {
    fight.beeTickTimer += dt;
    while (fight.beeTickTimer >= 0.5 && fight.hp > 0) {
      fight.beeTickTimer -= 0.5;
      const chunk = Number((beeDps * 0.5).toFixed(2));
      fight.hp = Math.max(0, Number((fight.hp - chunk).toFixed(2)));
      fight.damageDealt = Number((fight.damageDealt + chunk).toFixed(2));
    }
  }

  if (fight.hp <= 0) {
    finalizeObeliskVictory(state, fight, events);
  } else if (fight.timeRemaining <= 0) {
    fight.lastResult = 'defeat';
  }
}

export function stepSimulation(
  state: GameState,
  dt: number,
  events: VisualEvent[] = [],
  rng: () => number = Math.random,
): VisualEvent[] {
  if (dt <= 0) return events;

  state.weatherClockSeconds += dt;

  // 0a. Active Obelisk Boss Fight timer & Bee auto-attacks
  tickObeliskFight(state, dt, events, rng);

  // 0. Harvest Momentum decay (Wave 40+)
  if (state.currentRun.momentum > 0) {
    const remainingDt = Math.max(0, dt - state.currentRun.momentumDecayTimer);
    state.currentRun.momentumDecayTimer = Math.max(0, state.currentRun.momentumDecayTimer - dt);
    if (remainingDt > 0) {
      state.currentRun.momentum = Math.max(0, state.currentRun.momentum - 14 * remainingDt);
    }
  }

  // 1. Natural crop growth
  const growthSpeed = getGrowthSpeedMultiplier(state);
  for (const tile of state.currentRun.tiles) {
    if (!tile.locked && tile.stage === 'growing') {
      tile.growth = Math.min(tile.maxGrowth, tile.growth + dt * growthSpeed);
      if (tile.growth >= tile.maxGrowth) {
        tile.stage = 'mature';
        events.push({ kind: 'mature', tileIndex: tile.index });
      }
    }
  }

  // 2. Helpers (Bees)
  tickHelpers(state, dt, events, rng);

  // 3. Mill production
  tickMill(state, dt, undefined, events, rng);

  // 4. Market timers, Active tools & Wind Gift recharge
  tickMarket(state, dt, rng);
  tickTools(state, dt);
  tickWindGift(state, dt);

  // 5. Auto-collect Wind Gifts if "Esprit Collecteur" is unlocked in Amber Shop
  if (state.allRun.amberShopLevels.auto_wind_gift > 0 && state.allRun.windGift.charges > 0) {
    const reward = claimWindGift(state, rng);
    if (reward && reward.amber > 0) {
      events.push({ kind: 'amber_drop', amount: reward.amber });
    }
  }

  // 6. Permanent Auto-Sprinkler (Bruine Auto from Mill Atelier): instantly blooms a growing tile!
  const sprinklerInterval = getAutoSprinklerInterval(state.allRun);
  if (sprinklerInterval !== null) {
    state.currentRun.sprinklerTimer += dt;
    while (state.currentRun.sprinklerTimer >= sprinklerInterval) {
      state.currentRun.sprinklerTimer -= sprinklerInterval;
      const growing = state.currentRun.tiles.filter((t) => !t.locked && t.stage === 'growing');
      if (growing.length > 0) {
        const pick = growing[Math.floor(rng() * growing.length)];
        pick.growth = pick.maxGrowth;
        pick.stage = 'mature';
        events.push({ kind: 'water', tileIndex: pick.index, amount: pick.maxGrowth });
        events.push({ kind: 'mature', tileIndex: pick.index });
      }
    }
  }

  // 7. Permanent Auto-Établi (from Mill Atelier): smoothly buys affordable temporary Bench upgrades
  if (state.allRun.workshopLevels.auto_bench > 0 && state.allRun.autoBenchEnabled) {
    state.currentRun.autoBenchTimer += dt;
    if (state.currentRun.autoBenchTimer >= 1.2) {
      state.currentRun.autoBenchTimer = 0;
      buyAllAffordableBenchUpgrades(state, events, rng);
    }
  }

  // 8. Seasonal Auto-Deliver Contracts (reset on Ascension)
  if (
    state.currentRun.contractUpgradeLevels.auto_deliver > 0 &&
    state.currentRun.autoContractEnabled
  ) {
    state.currentRun.autoContractTimer += dt;
    if (state.currentRun.autoContractTimer >= 1.5) {
      state.currentRun.autoContractTimer = 0;
      const autoRes = fulfillAllReadyContracts(state, rng);
      if (autoRes.totalAmber > 0) {
        events.push({ kind: 'amber_drop', amount: autoRes.totalAmber });
      }
    }
  }

  return events;
}

export function simulateOffline(
  state: GameState,
  elapsedSeconds: number,
  rng: () => number = Math.random,
): OfflineReport {
  const { efficiency, maxSeconds } = getOfflineConfig(state.allRun);
  const clamped = Math.max(0, Math.min(elapsedSeconds, maxSeconds));
  const effectiveSeconds = clamped * efficiency;

  const cropsBefore = { ...state.currentRun.crops };
  const amberBefore = state.allRun.solarAmber;
  const goodsCrafted: Partial<Record<GoodId, number>> = {};

  state.weatherClockSeconds += clamped;
  tickMarket(state, clamped, rng);
  const chargesRestored = tickTools(state, clamped);
  const windGiftsRestored = tickWindGift(state, clamped);

  if (state.allRun.amberShopLevels.auto_wind_gift > 0) {
    while (state.allRun.windGift.charges > 0) {
      claimWindGift(state, rng);
    }
  }

  const helperCount = state.currentRun.helpers.length;
  const unlockedCount = getUnlockedTileCount(state.allRun);
  if (effectiveSeconds > 0) {
    const growthSpeed = getGrowthSpeedMultiplier(state);
    const sprinklerInterval = getAutoSprinklerInterval(state.allRun);
    const regrowChance = getSeasonModifiers(state.allRun).regrowChance;

    for (const tile of state.currentRun.tiles) {
      if (!tile.locked && tile.stage === 'growing') {
        tile.growth = Math.min(tile.maxGrowth, tile.growth + effectiveSeconds * growthSpeed);
        if (tile.growth >= tile.maxGrowth) {
          tile.stage = 'mature';
        }
      }
    }

    if (helperCount > 0) {
      const eternalSap = isWaveMechanicUnlocked(state, 'eternal_sap');
      const waveStats = getWaveStats(state.currentRun.currentWave, eternalSap);
      const beePower = Math.max(
        1,
        Math.ceil(getScythePower(state, waveStats.cropId) * (eternalSap ? 1.0 : 0.75)),
      );
      const hitsPerCrop = Math.ceil(waveStats.hp / beePower);
      const beeInterval = Math.max(
        0.65,
        3.8 /
          (1 +
            (state.allRun.companions.bee_queen.level - 1) * 0.04 +
            state.allRun.workshopLevels.apiary_hives * 0.04 +
            getSeasonModifiers(state.allRun).beeSpeedBonus),
      );
      const beeWorkPerCrop = hitsPerCrop * beeInterval + 2.4;
      const effectiveGrowthSeconds = waveStats.growthSeconds * (1 - regrowChance * 0.5);
      const naturalGrowthRate = (growthSpeed * unlockedCount) / Math.max(0.5, effectiveGrowthSeconds);
      const sprinklerRate = sprinklerInterval !== null ? 1 / sprinklerInterval : 0;
      const growthFloor = 1 / Math.max(0.001, naturalGrowthRate + sprinklerRate);
      const secondsPerCrop = Math.max(growthFloor, beeWorkPerCrop / helperCount);
      const totalCropsHarvested = Math.floor(effectiveSeconds / secondsPerCrop);

      if (totalCropsHarvested > 0) {
        const sanctuaryMult = waveStats.isSanctuary ? 5 : waveStats.isAbundant ? 2 : 1;
        const avgMult =
          getYieldMultiplier(state, false, waveStats.cropId) *
          sanctuaryMult *
          (1 + getDoubleHarvestChance(state)) *
          (1 + getGoldenChance(state) * 3) *
          (1 + getGiantChance(state) * 2);
        const gained = Math.max(1, Math.round(totalCropsHarvested * waveStats.baseYield * avgMult));
        state.currentRun.crops[waveStats.cropId] += gained;
        state.currentRun.totalHarvestsThisRun += totalCropsHarvested;
        state.allRun.totalLifetimeHarvests += totalCropsHarvested;
        recordLifetimeResource(state.allRun, waveStats.cropId, gained);
        addSeasonXp(state.currentRun, totalCropsHarvested);
        addPlayerXp(state.allRun, totalCropsHarvested);
        addCompanionXp(state.allRun, 'bee_queen', Math.floor(totalCropsHarvested * 0.35));
        advanceWaveUnlockProgress(state, totalCropsHarvested, undefined, rng);

        const waves = Math.floor(totalCropsHarvested / unlockedCount);
        if (waves > 0) {
          state.currentRun.totalWavesClearedThisRun += waves;
        }

        // Offline Solar Amber Crystallization from bee harvests!
        const avgAmberChance =
          getAmberDropChance(state, false) * (1 - getGiantChance(state) - getGoldenChance(state)) +
          getAmberDropChance(state, true) * Math.min(1, getGiantChance(state) + getGoldenChance(state));
        const offlineAmber = Math.floor(totalCropsHarvested * Math.max(0, avgAmberChance));
        if (offlineAmber > 0) {
          addSolarAmber(state.allRun, offlineAmber);
        }
      }
    }
  }

  // Run Mill AFTER bee harvests so autoLoop slots can process freshly harvested crops!
  tickMill(state, effectiveSeconds, goodsCrafted, undefined, rng);

  const dewGranted =
    clamped >= 300 ? Math.min(80, Math.max(6, Math.floor((clamped / 3600) * 14))) : 0;
  state.currentRun.dewCharges = Math.min(100, state.currentRun.dewCharges + dewGranted);

  const cropsGained: Partial<Record<CropId, number>> = {};
  for (const id of CROP_ORDER) {
    const diff = state.currentRun.crops[id] - cropsBefore[id];
    if (diff > 0) cropsGained[id] = diff;
  }

  return {
    elapsedSeconds: clamped,
    effectiveSeconds,
    cropsGained,
    goodsCrafted,
    dewGranted,
    chargesRestored,
    windGiftsRestored,
    amberGained: Math.max(0, state.allRun.solarAmber - amberBefore),
  };
}

// --- Player Actions ---

export function claimWindGift(
  state: GameState,
  rng: () => number = Math.random,
): WindGiftReward | null {
  const gift = state.allRun.windGift;
  if (gift.charges <= 0) return null;
  gift.charges -= 1;

  const stats = getWaveStats(state.currentRun.currentWave);
  const crop = CROPS[stats.cropId];
  const coins = Math.max(
    18,
    Math.round(crop.sellPrice * stats.baseYield * (8 + state.currentRun.maxWaveUnlocked * 1.6)),
  );
  const dewCharges = 8;
  const amber = getWindGiftAmberReward(state.allRun);
  state.currentRun.coins += coins;
  state.currentRun.dewCharges = Math.min(100, state.currentRun.dewCharges + dewCharges);
  addSolarAmber(state.allRun, amber);

  const rainTool = state.allRun.tools.rain_shower;
  let rainCharge = false;
  if (rainTool.charges < rainTool.maxCharges) {
    rainTool.charges += 1;
    rainCharge = true;
  }

  let ancestralSeed = false;
  if (isFairCompleted(state.allRun, 'fair_wheat') && rng() < 0.25) {
    state.allRun.ancestralSeeds += 1;
    ancestralSeed = true;
  }

  const parts = [`+${amber} Ambre ✦`, `+${coins} or`, `+${dewCharges} Rosées`];
  if (rainCharge) parts.push('+1 Averse');
  if (ancestralSeed) parts.push('+1 Graine !');

  return {
    coins,
    dewCharges,
    amber,
    rainCharge,
    ancestralSeed,
    label: parts.join(' • '),
  };
}

export function catchGoldenButterfly(
  state: GameState,
  events: VisualEvent[] = [],
  rng: () => number = Math.random,
): { coins: number; cropId: CropId; cropAmount: number; amber: number } {
  const stats = getWaveStats(state.currentRun.currentWave);
  const crop = CROPS[stats.cropId];

  let matured = 0;
  for (const tile of state.currentRun.tiles) {
    if (!tile.locked && tile.stage === 'growing' && matured < 3) {
      tile.growth = tile.maxGrowth;
      tile.stage = 'mature';
      events.push({ kind: 'mature', tileIndex: tile.index });
      matured += 1;
    }
  }

  const cropAmount = Math.max(
    3,
    Math.round(3 * stats.baseYield * getYieldMultiplier(state, false, stats.cropId)),
  );
  const coins = Math.max(12, Math.round(cropAmount * crop.sellPrice * 1.2));

  const nectarLvl = state.allRun.amberShopLevels.butterfly_nectar;
  const wingsLvl = state.allRun.workshopLevels.butterfly_wings;
  const summerAmber = getSeasonModifiers(state.allRun).butterflyAmberBonus;
  const amberChance = 0.25 + nectarLvl * 0.06 + wingsLvl * 0.05 + summerAmber;
  let amber = 0;
  if (rng() < Math.min(1, amberChance)) {
    amber = 1;
    if (amberChance > 1 && rng() < amberChance - 1) amber += 1;
    if (nectarLvl >= 4 && rng() < 0.25) amber += 1;
    addSolarAmber(state.allRun, amber);
  }

  state.currentRun.crops[stats.cropId] += cropAmount;
  state.currentRun.coins += coins;
  state.allRun.totalButterfliesCaught += 1;
  recordLifetimeResource(state.allRun, stats.cropId, cropAmount, events);
  addSeasonXp(state.currentRun, 5);
  addPlayerXp(state.allRun, 5, events);

  events.push({ kind: 'butterfly_catch', coins, cropId: stats.cropId, cropAmount, amber });
  return { coins, cropId: stats.cropId, cropAmount, amber };
}

export function useActiveTool(
  state: GameState,
  toolId: ToolId,
  events: VisualEvent[] = [],
  rng: () => number = Math.random,
): boolean {
  if (!isToolUnlocked(state.allRun, toolId)) {
    return false;
  }
  const tool = state.allRun.tools[toolId];
  if (tool.charges <= 0) return false;

  tool.charges -= 1;
  events.push({ kind: 'tool', toolId });

  if (toolId === 'rain_shower') {
    const boost = getWaterPower(state) * 4.5;
    for (const tile of state.currentRun.tiles) {
      if (!tile.locked && tile.stage === 'growing') {
        tile.growth = Math.min(tile.maxGrowth, tile.growth + boost);
        events.push({ kind: 'water', tileIndex: tile.index, amount: boost });
        if (tile.growth >= tile.maxGrowth) {
          tile.stage = 'mature';
          events.push({ kind: 'mature', tileIndex: tile.index });
        }
      }
    }
  } else if (toolId === 'scythe_sweep') {
    const power = getScythePower(state) * 2;
    for (const tile of [...state.currentRun.tiles]) {
      if (!tile.locked && tile.stage === 'mature') {
        harvestTileInternal(state, tile, power, true, false, events, rng);
      }
    }
  } else if (toolId === 'amber_shake') {
    const lvl = state.allRun.amberShopLevels.amber_shake_unlock;
    const matureTiles = state.currentRun.tiles.filter((t) => !t.locked && t.stage === 'mature');
    const amberGain = 1 + Math.floor(lvl / 2) + (matureTiles.length >= 4 ? 1 : 0);
    addSolarAmber(state.allRun, amberGain);
    events.push({ kind: 'amber_drop', amount: amberGain });
    // Also gently harvest up to 4 mature tiles as the Mother Tree shakes!
    const power = getScythePower(state);
    for (const tile of matureTiles.slice(0, 4)) {
      harvestTileInternal(state, tile, power, true, false, events, rng);
    }
  }

  return true;
}

export function goToWave(state: GameState, targetWave: number): boolean {
  const clamped = Math.max(1, Math.min(state.currentRun.maxWaveUnlocked, Math.floor(targetWave)));
  if (clamped === state.currentRun.currentWave) return false;

  if (clamped < state.currentRun.currentWave) {
    state.currentRun.autoAdvanceWave = false;
  } else if (clamped === state.currentRun.maxWaveUnlocked) {
    state.currentRun.autoAdvanceWave = true;
  }

  state.currentRun.currentWave = clamped;
  state.currentRun.tiles = createWaveTiles(
    clamped,
    getUnlockedTileCount(state.allRun),
    getGoldenChance(state),
    getGiantChance(state),
    {
      initialGrowthBonus: getInitialGrowthBonus(state),
      eternalSap: isWaveMechanicUnlocked(state, 'eternal_sap'),
      hpMult: getSeasonModifiers(state.allRun).hpMult,
    },
  );
  for (const h of state.currentRun.helpers) {
    h.targetIndex = null;
  }
  return true;
}

export function toggleAutoAdvanceWave(state: GameState): void {
  state.currentRun.autoAdvanceWave = !state.currentRun.autoAdvanceWave;
}

export function sellResource(state: GameState, id: ResourceId, fraction: number = 1): number {
  const available = getResourceAmount(state.currentRun, id);
  if (available <= 0) return 0;
  const count = Math.max(1, Math.floor(available * fraction));
  const { price } = getEffectiveSellPrice(state, id);
  const earned = count * price;
  addResource(state.currentRun, id, -count);
  state.currentRun.coins += earned;
  return earned;
}

export type BenchBuyMode = 1 | 5 | 'max';

function sumCostItems(lists: CostItem[][]): CostItem[] {
  const byKey = new Map<string, CostItem>();
  for (const list of lists) {
    for (const item of list) {
      const key = item.kind === 'coins' ? 'coins' : `${item.kind}:${item.id ?? ''}`;
      const existing = byKey.get(key);
      if (existing) {
        existing.amount += item.amount;
      } else {
        byKey.set(key, { ...item });
      }
    }
  }
  return Array.from(byKey.values());
}

export function getBenchBulkPreview(
  state: GameState,
  id: BenchUpgradeId,
  mode: BenchBuyMode,
): {
  steps: number;
  targetLevel: number;
  totalCosts: CostItem[];
  affordable: boolean;
} {
  const cfg = BENCH_UPGRADES[id];
  const level = Math.max(0, Math.min(cfg.maxLevel, Math.floor(state.currentRun.benchLevels[id] ?? 0)));
  const remaining = cfg.maxLevel - level;
  if (remaining <= 0 || !isBenchUpgradeVisible(state, id)) {
    return { steps: 0, targetLevel: level, totalCosts: [], affordable: false };
  }

  if (mode === 'max') {
    const accumulated: CostItem[][] = [];
    let steps = 0;
    for (let i = 0; i < remaining; i++) {
      const nextCost = cfg.costs[level + i];
      if (!nextCost) break;
      const candidate = sumCostItems([...accumulated, nextCost]);
      if (!canAffordCosts(state.currentRun, candidate)) break;
      accumulated.push(nextCost);
      steps += 1;
    }
    if (steps === 0) {
      const single = cfg.costs[level] ?? [];
      return {
        steps: 1,
        targetLevel: level + 1,
        totalCosts: single,
        affordable: false,
      };
    }
    return {
      steps,
      targetLevel: level + steps,
      totalCosts: sumCostItems(accumulated),
      affordable: true,
    };
  }

  const desired = Math.min(mode, remaining);
  const slices: CostItem[][] = [];
  for (let i = 0; i < desired; i++) {
    const c = cfg.costs[level + i];
    if (!c) break;
    slices.push(c);
  }
  const totalCosts = sumCostItems(slices);
  const actualSteps = slices.length;
  return {
    steps: actualSteps,
    targetLevel: level + actualSteps,
    totalCosts,
    affordable: actualSteps > 0 && canAffordCosts(state.currentRun, totalCosts),
  };
}

export function buyBenchUpgrade(
  state: GameState,
  id: BenchUpgradeId,
  _events: VisualEvent[] = [],
  _rng: () => number = Math.random,
): boolean {
  const cfg = BENCH_UPGRADES[id];
  if (!isBenchUpgradeVisible(state, id)) return false;
  const level = Math.max(0, Math.floor(state.currentRun.benchLevels[id] ?? 0));
  if (level >= cfg.maxLevel) return false;
  const costs = cfg.costs[level];
  if (!canAffordCosts(state.currentRun, costs)) return false;

  spendCosts(state.currentRun, costs);
  state.currentRun.benchLevels[id] = level + 1;
  return true;
}

export function buyBenchUpgradeBulk(
  state: GameState,
  id: BenchUpgradeId,
  mode: BenchBuyMode,
  events: VisualEvent[] = [],
  rng: () => number = Math.random,
): number {
  const preview = getBenchBulkPreview(state, id, mode);
  if (!preview.affordable || preview.steps <= 0) return 0;
  let bought = 0;
  for (let i = 0; i < preview.steps; i++) {
    if (!buyBenchUpgrade(state, id, events, rng)) break;
    bought += 1;
  }
  return bought;
}

export function buyWorkshopUpgrade(
  state: GameState,
  id: WorkshopUpgradeId,
  events: VisualEvent[] = [],
  rng: () => number = Math.random,
): boolean {
  const cfg = WORKSHOP_UPGRADES[id];
  if (!isWorkshopUpgradeVisible(state, id)) return false;
  const level = state.allRun.workshopLevels[id];
  if (level >= cfg.maxLevel) return false;
  const costs = cfg.costs[level];
  if (!canAffordCosts(state.currentRun, costs)) return false;

  spendCosts(state.currentRun, costs);
  state.allRun.workshopLevels[id] = level + 1;

  if (id === 'plot_size') {
    const unlockedSet = getUnlockedTileSet(getUnlockedTileCount(state.allRun));
    const waveStats = getWaveStats(
      state.currentRun.currentWave,
      isWaveMechanicUnlocked(state, 'eternal_sap'),
    );
    const goldenChance = getGoldenChance(state);
    const giantChance = getGiantChance(state);
    const growthBonus = getInitialGrowthBonus(state);
    const hpMult = getSeasonModifiers(state.allRun).hpMult;
    for (const tile of state.currentRun.tiles) {
      if (tile.locked && unlockedSet.has(tile.index)) {
        const golden = goldenChance > 0 && rng() < goldenChance;
        const giant = giantChance > 0 && rng() < giantChance;
        const maxHp = Math.max(1, Math.round((giant ? waveStats.hp * 2 : waveStats.hp) * hpMult));
        tile.locked = false;
        tile.cropId = waveStats.cropId;
        tile.stage = 'growing';
        tile.growth = waveStats.growthSeconds * growthBonus;
        tile.maxGrowth = waveStats.growthSeconds;
        tile.hp = maxHp;
        tile.maxHp = maxHp;
        tile.golden = golden;
        tile.giant = giant;
        events.push({ kind: 'unlock_tile', tileIndex: tile.index });
      }
    }
  } else if (id === 'apiary_hives') {
    state.currentRun.helpers = createInitialHelpers(state.allRun.workshopLevels.apiary_hives);
  } else if (id === 'cross_scythe' || id === 'area_watering') {
    // Automatically bump active click zone mode up to the newly unlocked radius!
    state.settings.clickZoneMode = 'all';
  } else if (id === 'auto_bench') {
    state.allRun.autoBenchEnabled = true;
  }
  return true;
}

export function toggleAutoBench(state: GameState): boolean {
  if (state.allRun.workshopLevels.auto_bench <= 0) return false;
  state.allRun.autoBenchEnabled = !state.allRun.autoBenchEnabled;
  return state.allRun.autoBenchEnabled;
}

function getBenchUpgradeCostRatio(run: CurrentRunState, costs: CostItem[]): number {
  let worstRatio = 0;
  for (const c of costs) {
    const have =
      c.kind === 'coins' ? run.coins : c.id ? getResourceAmount(run, c.id) : 0;
    const ratio = have > 0 ? c.amount / have : Infinity;
    if (ratio > worstRatio) worstRatio = ratio;
  }
  return worstRatio;
}

export function buyAllAffordableBenchUpgrades(
  state: GameState,
  events: VisualEvent[] = [],
  rng: () => number = Math.random,
): BenchUpgradeId[] {
  const bought: BenchUpgradeId[] = [];
  // Iteratively buy the affordable upgrade consuming the smallest fraction of current stock
  let guard = 0;
  while (guard < 250) {
    guard += 1;
    let bestId: BenchUpgradeId | null = null;
    let bestRatio = Infinity;
    let bestAmount = Infinity;
    for (const id of BENCH_ORDER) {
      if (!isBenchUpgradeVisible(state, id)) continue;
      const cfg = BENCH_UPGRADES[id];
      const level = Math.max(0, Math.floor(state.currentRun.benchLevels[id] ?? 0));
      if (level >= cfg.maxLevel) continue;
      const costs = cfg.costs[level];
      if (!canAffordCosts(state.currentRun, costs)) continue;
      const ratio = getBenchUpgradeCostRatio(state.currentRun, costs);
      const primaryAmount = costs[0]?.amount ?? 0;
      if (ratio < bestRatio - 1e-9 || (Math.abs(ratio - bestRatio) <= 1e-9 && primaryAmount < bestAmount)) {
        bestRatio = ratio;
        bestAmount = primaryAmount;
        bestId = id;
      }
    }
    if (!bestId) break;
    if (!buyBenchUpgrade(state, bestId, events, rng)) break;
    bought.push(bestId);
  }
  return bought;
}

export function setMillSlotRecipe(state: GameState, slotId: number, recipeId: GoodId): boolean {
  const slot = state.currentRun.millSlots.find((s) => s.id === slotId);
  if (!slot) return false;
  const recipe = GOODS[recipeId];
  if (!isFairCompleted(state.allRun, recipe.requiresFair)) return false;

  if (slot.recipeId && slot.recipeId !== recipeId && slot.queued > 0) {
    const oldRecipe = GOODS[slot.recipeId];
    addResource(state.currentRun, oldRecipe.inputId, slot.queued * oldRecipe.inputAmount);
    slot.queued = 0;
    slot.progress = 0;
  }
  slot.recipeId = recipeId;
  return true;
}

export function queueMillBatch(state: GameState, slotId: number, batches: number): number {
  const slot = state.currentRun.millSlots.find((s) => s.id === slotId);
  if (!slot || !slot.recipeId) return 0;
  const recipe = GOODS[slot.recipeId];
  const cap = getMillQueueCap(state.allRun);
  const space = Math.max(0, cap - slot.queued);
  const affordable = Math.floor(
    getResourceAmount(state.currentRun, recipe.inputId) / recipe.inputAmount,
  );
  const toAdd = Math.min(batches, space, affordable);
  if (toAdd <= 0) return 0;

  addResource(state.currentRun, recipe.inputId, -toAdd * recipe.inputAmount);
  slot.queued += toAdd;
  return toAdd;
}

export function cancelMillSlotQueue(state: GameState, slotId: number): number {
  const slot = state.currentRun.millSlots.find((s) => s.id === slotId);
  if (!slot || !slot.recipeId || slot.queued <= 0) return 0;
  const recipe = GOODS[slot.recipeId];
  const refundedBatches = slot.queued;
  addResource(state.currentRun, recipe.inputId, refundedBatches * recipe.inputAmount);
  slot.queued = 0;
  slot.progress = 0;
  return refundedBatches;
}

export function toggleMillAutoLoop(state: GameState, slotId: number): boolean {
  if (state.allRun.workshopLevels.auto_mill_loop <= 0) return false;
  const slot = state.currentRun.millSlots.find((s) => s.id === slotId);
  if (!slot) return false;
  slot.autoLoop = !slot.autoLoop;
  return true;
}

export function canCompleteFair(state: GameState, fairId: FairId): boolean {
  if (isFairCompleted(state.allRun, fairId)) return false;
  const fair = FAIRS[fairId];
  return fair.requirements.every((r) => state.currentRun.goods[r.goodId] >= r.amount);
}

export function completeFair(
  state: GameState,
  fairId: FairId,
  events: VisualEvent[] = [],
): boolean {
  if (!canCompleteFair(state, fairId)) return false;
  const fair = FAIRS[fairId];
  for (const req of fair.requirements) {
    state.currentRun.goods[req.goodId] -= req.amount;
  }
  state.allRun.completedFairs.push(fairId);
  addSeasonXp(state.currentRun, 35 * fair.order);
  addPlayerXp(state.allRun, 35 * fair.order, events);
  addSolarAmber(state.allRun, fair.amberReward);
  events.push({ kind: 'fair_complete', fairId });
  events.push({ kind: 'amber_drop', amount: fair.amberReward });
  return true;
}

export function triggerNewYearPrestige(
  state: GameState,
  rng: () => number = Math.random,
): {
  seedsGained: number;
  newRank: number;
  rankUp: boolean;
  nextSeason: CalendarSeasonId;
  newYear: boolean;
  ringsGained: number;
  solsticeAmber: number;
  isRadiant: boolean;
} {
  const seeds = getAncestralSeedPreview(state);
  const eligibleRank = getEligibleAscensionRank(state);
  const rankUp = canAscend(state) && eligibleRank > state.allRun.ascensionRank;
  if (!canAscend(state) || (seeds <= 0 && !rankUp)) {
    return {
      seedsGained: 0,
      newRank: state.allRun.ascensionRank,
      rankUp: false,
      nextSeason: state.allRun.calendarSeason,
      newYear: false,
      ringsGained: 0,
      solsticeAmber: 0,
      isRadiant: state.allRun.isRadiantSeason,
    };
  }

  const wasCalendarActive = isCalendarUnlocked(state.allRun);
  const triggersNewYear = willAscensionTriggerNewYear(state.allRun);
  const nextSeason = getNextCalendarSeason(state.allRun);

  state.allRun.ancestralSeeds += seeds;
  state.allRun.totalAscensions += 1;
  state.allRun.highestWaveEver = Math.max(
    state.allRun.highestWaveEver,
    state.currentRun.maxWaveUnlocked,
  );
  state.allRun.ascensionRank = Math.max(state.allRun.ascensionRank, eligibleRank);

  let newYear = false;
  let ringsGained = 0;
  let solsticeAmber = 0;

  if (triggersNewYear) {
    newYear = true;
    ringsGained = getYearRingPreview(state);
    solsticeAmber = getSolsticeAmberPreview(state.allRun);
    state.allRun.year += 1;
    state.allRun.seasonsCompletedThisYear = 0;
    state.allRun.yearRings += ringsGained;
    state.allRun.totalLifetimeYearRings += ringsGained;
    addSolarAmber(state.allRun, solsticeAmber);
  } else if (wasCalendarActive) {
    state.allRun.seasonsCompletedThisYear = Math.min(3, state.allRun.seasonsCompletedThisYear + 1);
  }

  state.allRun.calendarSeason = nextSeason;
  const radiantChance = Math.min(
    0.75,
    (state.allRun.year >= 3 ? 0.15 : 0) + state.allRun.yearUpgradeLevels.radiant_seasons * 0.05,
  );
  const isRadiant = radiantChance > 0 && rng() < radiantChance;
  state.allRun.isRadiantSeason = isRadiant;

  // Mill is Permanent: preserve crafted goods & active mill slot queues/recipes/progress across Ascension!
  const preservedGoods = { ...state.currentRun.goods };
  const preservedMillSlots: MillSlotState[] = state.currentRun.millSlots.map((slot) => ({
    ...slot,
  }));
  // Active contracts & their scaled quantities do NOT reset on Ascension!
  const preservedContracts = state.currentRun.market.contracts
    .slice(0, getContractSlotCount(createEmptyContractUpgradeLevels()))
    .map((c) => ({ ...c }));

  const nextRun = createCurrentRunState(state.allRun);
  nextRun.goods = preservedGoods;
  const targetSlotCount = getMillSlotCount(state.allRun);
  while (preservedMillSlots.length < targetSlotCount) {
    preservedMillSlots.push({
      id: preservedMillSlots.length,
      recipeId: null,
      queued: 0,
      progress: 0,
      autoLoop: false,
    });
  }
  nextRun.millSlots = preservedMillSlots;
  if (preservedContracts.length > 0) {
    nextRun.market.contracts = preservedContracts;
  }
  state.currentRun = nextRun;

  return {
    seedsGained: seeds,
    newRank: state.allRun.ascensionRank,
    rankUp,
    nextSeason,
    newYear,
    ringsGained,
    solsticeAmber,
    isRadiant,
  };
}

export function buyYearUpgrade(state: GameState, id: YearUpgradeId): boolean {
  const cfg = YEAR_UPGRADES[id];
  const level = state.allRun.yearUpgradeLevels[id];
  if (level >= cfg.maxLevel) return false;
  const cost = cfg.ringCosts[level];
  if (state.allRun.yearRings < cost) return false;

  state.allRun.yearRings -= cost;
  state.allRun.yearUpgradeLevels[id] = level + 1;
  return true;
}

export function setPreferredNextSeason(
  state: GameState,
  season: CalendarSeasonId | null,
): boolean {
  if (state.allRun.yearUpgradeLevels.calendar_mastery <= 0) return false;
  state.allRun.preferredNextSeason = season;
  return true;
}

export function buyAlmanacUpgrade(state: GameState, id: AlmanacUpgradeId): boolean {
  if (!isAlmanacUpgradeVisible(state, id)) return false;
  const cfg = ALMANAC_UPGRADES[id];
  const level = state.allRun.almanacLevels[id];
  if (level >= cfg.maxLevel) return false;
  const cost = cfg.seedCosts[level];
  if (state.allRun.ancestralSeeds < cost) return false;

  state.allRun.ancestralSeeds -= cost;
  state.allRun.almanacLevels[id] = level + 1;

  if (id === 'extra_mill_slot') {
    const newId = state.currentRun.millSlots.length;
    state.currentRun.millSlots.push({
      id: newId,
      recipeId: null,
      queued: 0,
      progress: 0,
      autoLoop: false,
    });
  } else if (id === 'tool_reservoir') {
    for (const toolId of ['rain_shower', 'scythe_sweep', 'amber_shake'] as ToolId[]) {
      state.allRun.tools[toolId].maxCharges = getToolMaxCharges(toolId, state.allRun);
    }
  }
  return true;
}

export function buyAmberUpgrade(state: GameState, id: AmberUpgradeId): boolean {
  const cfg = AMBER_UPGRADES[id];
  const level = state.allRun.amberShopLevels[id];
  if (level >= cfg.maxLevel) return false;
  const cost = cfg.amberCosts[level];
  if (state.allRun.solarAmber < cost) return false;

  state.allRun.solarAmber -= cost;
  state.allRun.amberShopLevels[id] = level + 1;

  if (id === 'sap_vessel') {
    state.allRun.windGift.maxCharges = getWindGiftMaxCharges(state.allRun);
  } else if (id === 'amber_shake_unlock') {
    const tool = state.allRun.tools.amber_shake;
    tool.maxCharges = getToolMaxCharges('amber_shake', state.allRun);
    if (level === 0) {
      tool.charges = Math.max(1, tool.charges);
    }
  }
  return true;
}

export function isMenuUnlockMet(
  state: GameState,
  screen:
    | 'bench'
    | 'obelisk'
    | 'mill'
    | 'market'
    | 'milestones'
    | 'amber'
    | 'fairs'
    | 'seasons'
    | 'almanac'
    | 'herbarium'
    | 'prestige'
    | 'settings',
): boolean {
  const { allRun } = state;
  const obelisk = allRun.obeliskLevel;
  switch (screen) {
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
