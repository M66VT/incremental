import {
  ASCENSION_UNLOCK_WAVE,
  CARD_DAMAGE_BONUSES,
  CARD_MILL_SPEED_BONUSES,
  CARD_YIELD_BONUSES,
  DEW_BASE_YIELD_BONUS,
  FAIRS,
  GOOD_ORDER,
  GOODS,
  GRID_SIZE,
  SCYTHE_BASE_POWERS,
  TILE_COUNT,
  TOOLS,
  WEATHERS,
  getWaveStats,
} from '../config';
import type { AllRunState, ClickZoneMode, CropId, GameState, GoodId, ToolId } from '../types';
import {
  getAscensionRankBonuses,
  getContractRunBonuses,
  getEffectiveHighestWave,
  getMomentumDamageMultiplier,
  getMomentumGrowthMultiplier,
  getObeliskBonuses,
  getSeasonModifiers,
  getWeather,
  isGiantUnlocked,
  isGoldenUnlocked,
  isHerbariumUnlocked,
  isWaveMechanicUnlocked,
} from './modifiers';
import {
  getResourceAmount,
  getResourceCardProgress,
  isCompanionUnlocked,
  isFairCompleted,
} from './resources';

function getFairPowerBonus(allRun: AllRunState): number {
  return allRun.completedFairs.reduce((acc, id) => acc + FAIRS[id].permanentPowerBonus, 0);
}

/** Bonus yield fraction granted per active Rest Dew charge (base +50%, boosted by Sheepdog). */
export function getDewYieldBonus(allRun: AllRunState): number {
  const dogDewBonus = isCompanionUnlocked(allRun, 'sheepdog')
    ? (allRun.companions.sheepdog.level - 1) * 0.04
    : 0;
  return DEW_BASE_YIELD_BONUS + dogDewBonus;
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
      ? CARD_MILL_SPEED_BONUSES[getResourceCardProgress(state.allRun, recipeId).tier]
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

  const dewBonus = useDew && state.currentRun.dewCharges > 0 ? getDewYieldBonus(state.allRun) : 0;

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

export function getDoubleHarvestChance(state: GameState): number {
  return Math.min(1, state.currentRun.benchLevels.basket * 0.02);
}

/** Shared bee helper action cooldown (seconds), used by field helpers, Obelisk DPS and offline sim. */
export function getBeeActionInterval(allRun: AllRunState): number {
  return Math.max(
    0.65,
    3.8 /
      (1 +
        (allRun.companions.bee_queen.level - 1) * 0.04 +
        allRun.workshopLevels.apiary_hives * 0.04 +
        getSeasonModifiers(allRun).beeSpeedBonus),
  );
}

export const CLICK_ZONE_LEVEL_ORDER: readonly ClickZoneMode[] = ['single', 'cross', 'square', 'all'];

export function hasCrossScythe(state: GameState): boolean {
  return state.allRun.workshopLevels.cross_scythe > 0;
}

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
