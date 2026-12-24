import {
  ALMANAC_UPGRADES,
  BENCH_UPGRADES,
  CARD_DAMAGE_BONUSES,
  CARD_YIELD_BONUSES,
  COMPANIONS,
  CROP_CARD_THRESHOLDS,
  CROPS,
  FAIR_ORDER,
  FAIRS,
  GOOD_CARD_THRESHOLDS,
  GOODS,
  GRID_SIZE,
  MAX_WAVE,
  PLOT_SIZE_TIERS,
  PLOT_UNLOCK_ORDER,
  SAVE_VERSION,
  SEASON_CYCLE,
  TILE_COUNT,
  TOOLS,
  WEATHER_CYCLE,
  WEATHER_DURATION_SECONDS,
  WEATHERS,
  WIND_GIFT_MAX_CHARGES,
  WIND_GIFT_RECHARGE_SECONDS,
  getWaveStats,
} from './config';
import type {
  AlmanacUpgradeId,
  AllRunState,
  BenchUpgradeId,
  CompanionId,
  CostItem,
  CropId,
  CurrentRunState,
  FairId,
  FieldId,
  GameState,
  GoodId,
  HelperState,
  MarketOrder,
  MillSlotState,
  OfflineReport,
  ResourceId,
  SeasonId,
  TileState,
  ToolId,
  VisualEvent,
  WeatherId,
  WindGiftReward,
} from './types';

export function getWeather(state: GameState): WeatherId {
  const idx =
    Math.floor(state.weatherClockSeconds / WEATHER_DURATION_SECONDS) % WEATHER_CYCLE.length;
  return WEATHER_CYCLE[idx];
}

export function getCurrentWaveNumber(run: CurrentRunState): number {
  return run.currentWave;
}

export function getActiveFieldId(run: CurrentRunState): FieldId {
  return getWaveStats(run.currentWave).fieldId;
}

export function isAbundantWave(run: CurrentRunState): boolean {
  return getWaveStats(run.currentWave).isAbundant;
}

export function getCurrentSeason(run: CurrentRunState): SeasonId {
  const idx = Math.min(SEASON_CYCLE.length - 1, Math.floor((run.currentWave - 1) / 10));
  return SEASON_CYCLE[idx];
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

export function getMillQueueCap(run: CurrentRunState): number {
  return 10 + run.benchLevels.mill_sacks * 12;
}

export function getOfflineConfig(allRun: AllRunState): { efficiency: number; maxSeconds: number } {
  const lvl = allRun.almanacLevels.offline_efficiency;
  const efficiencies = [0.4, 0.55, 0.7, 0.85, 1.0];
  const hours = [4, 8, 12, 18, 24];
  return {
    efficiency: efficiencies[Math.min(lvl, efficiencies.length - 1)],
    maxSeconds: hours[Math.min(lvl, hours.length - 1)] * 3600,
  };
}

export function getToolMaxCharges(toolId: ToolId, allRun: AllRunState): number {
  return TOOLS[toolId].baseMaxCharges + allRun.almanacLevels.tool_reservoir;
}

export function getToolRechargeSeconds(toolId: ToolId, allRun: AllRunState): number {
  const speedMult = 1 + allRun.almanacLevels.tool_reservoir * 0.15;
  return TOOLS[toolId].baseRechargeSeconds / speedMult;
}

function getFairPowerBonus(allRun: AllRunState): number {
  return allRun.completedFairs.reduce((acc, id) => acc + FAIRS[id].permanentPowerBonus, 0);
}

export function getScythePower(state: GameState, cropId?: CropId): number {
  const base = 1 + state.currentRun.benchLevels.scythe;
  const fairBonus = getFairPowerBonus(state.allRun);
  const steelBonus = state.allRun.almanacLevels.ancestral_steel * 0.35;
  const activeCrop = cropId ?? getWaveStats(state.currentRun.currentWave).cropId;
  const cardTier = getResourceCardProgress(state.allRun, activeCrop).tier;
  const cardDmgBonus = CARD_DAMAGE_BONUSES[cardTier];
  return Math.max(1, Math.round(base * (1 + fairBonus + steelBonus + cardDmgBonus)));
}

export function getCritChance(state: GameState): number {
  const almanac = state.allRun.almanacLevels.critical_scythe * 0.06;
  const dogBonus = isCompanionUnlocked(state.allRun, 'sheepdog')
    ? (state.allRun.companions.sheepdog.level - 1) * 0.02
    : 0;
  return Math.min(0.65, 0.04 + almanac + dogBonus);
}

export function hasCrossScythe(state: GameState): boolean {
  return state.currentRun.benchLevels.scythe >= 5;
}

export function getWaterPower(state: GameState): number {
  const bench = 1 + state.currentRun.benchLevels.watering * 0.25;
  const spring = 1 + state.allRun.almanacLevels.living_spring * 0.25 + getFairPowerBonus(state.allRun) * 0.5;
  return 2.8 * bench * spring;
}

export function getGrowthSpeedMultiplier(state: GameState): number {
  const weather = WEATHERS[getWeather(state)];
  const bench = 1 + state.currentRun.benchLevels.watering * 0.18;
  const spring = 1 + state.allRun.almanacLevels.living_spring * 0.25;
  return bench * spring * weather.growthMult;
}

export function getMillSpeedMultiplier(state: GameState, recipeId?: GoodId): number {
  const weather = WEATHERS[getWeather(state)];
  const bench = 1 + state.currentRun.benchLevels.mill_stone * 0.25;
  const foxBonus = isCompanionUnlocked(state.allRun, 'mill_fox')
    ? (state.allRun.companions.mill_fox.level - 1) * 0.08
    : 0;
  const cardBonus = recipeId
    ? [0, 0.1, 0.2, 0.35, 0.55][getResourceCardProgress(state.allRun, recipeId).tier]
    : 0;
  return bench * (1 + foxBonus + cardBonus) * weather.millMult;
}

export function getYieldMultiplier(state: GameState, useDew: boolean, cropId?: CropId): number {
  const fairBonus = state.allRun.completedFairs.reduce(
    (acc, id) => acc + FAIRS[id].permanentYieldBonus,
    0,
  );
  const almanacBonus = state.allRun.almanacLevels.soil_memory * 0.3;
  const seasonBonus = (state.currentRun.seasonLevel - 1) * 0.05;
  const beeQueenBonus = (state.allRun.companions.bee_queen.level - 1) * 0.08;
  const activeCrop = cropId ?? getWaveStats(state.currentRun.currentWave).cropId;
  const cardBonus = CARD_YIELD_BONUSES[getResourceCardProgress(state.allRun, activeCrop).tier];

  const dogDewBonus = isCompanionUnlocked(state.allRun, 'sheepdog')
    ? (state.allRun.companions.sheepdog.level - 1) * 0.06
    : 0;
  const dewBonus = useDew && state.currentRun.dewCharges > 0 ? 0.6 + dogDewBonus : 0;

  return (
    (1 + fairBonus + almanacBonus + beeQueenBonus + cardBonus) *
    (1 + seasonBonus) *
    (1 + dewBonus)
  );
}

export function getDoubleHarvestChance(state: GameState): number {
  return Math.min(0.85, state.currentRun.benchLevels.basket * 0.12);
}

export function getUnlockedTileCount(run: CurrentRunState): number {
  const idx = Math.min(PLOT_SIZE_TIERS.length - 1, Math.max(0, run.benchLevels.plot_size));
  return PLOT_SIZE_TIERS[idx];
}

export function getUnlockedTileSet(count: number): Set<number> {
  return new Set(PLOT_UNLOCK_ORDER.slice(0, count));
}

export function isGoldenUnlocked(allRun: AllRunState): boolean {
  return isFairCompleted(allRun, 'fair_wheat') || allRun.almanacLevels.golden_seeds > 0;
}

export function isGiantUnlocked(allRun: AllRunState): boolean {
  return allRun.year >= 2 || allRun.almanacLevels.abundant_soil > 0;
}

export function getGoldenChance(state: GameState): number {
  if (!isGoldenUnlocked(state.allRun)) return 0;
  const weather = WEATHERS[getWeather(state)];
  return Math.min(
    0.5,
    0.03 + state.allRun.almanacLevels.golden_seeds * 0.03 + weather.goldenBonus,
  );
}

export function getGiantChance(state: GameState): number {
  if (!isGiantUnlocked(state.allRun)) return 0;
  const base = state.allRun.year >= 2 ? 0.01 : 0;
  return Math.min(0.5, base + state.allRun.almanacLevels.abundant_soil * 0.02);
}

export function isWaveWallForPlayer(state: GameState): boolean {
  const stats = getWaveStats(state.currentRun.currentWave);
  const hitsNeeded = Math.ceil(stats.hp / getScythePower(state, stats.cropId));
  return hitsNeeded >= 8;
}

export function canMillAnythingIdle(state: GameState): boolean {
  const hasIdleSlot = state.currentRun.millSlots.some((s) => s.queued <= 0);
  if (!hasIdleSlot) return false;
  for (const goodId of ['flour', 'bread', 'cider', 'jam'] as GoodId[]) {
    const recipe = GOODS[goodId];
    if (!isFairCompleted(state.allRun, recipe.requiresFair)) continue;
    if (getResourceAmount(state.currentRun, recipe.inputId) >= recipe.inputAmount) {
      return true;
    }
  }
  return false;
}

export function getAncestralSeedPreview(state: GameState): number {
  if (!isFairCompleted(state.allRun, 'fair_grand_harvest')) return 0;
  const base = Math.max(1, state.currentRun.seasonLevel - 4);
  const waveBonus = 1 + Math.max(0, state.currentRun.maxWaveUnlocked - 10) * 0.03;
  const fairFactor = 1 + state.allRun.completedFairs.length * 0.4;
  return Math.max(4, Math.floor(Math.pow(base, 1.15) * fairFactor * waveBonus));
}

export function createWaveTiles(
  wave: number,
  unlockedCount: number,
  goldenChance: number,
  giantChance: number,
  rng: () => number = Math.random,
): TileState[] {
  const stats = getWaveStats(wave);
  const unlockedSet = getUnlockedTileSet(unlockedCount);
  const tiles: TileState[] = [];
  let guaranteedGoldenAssigned = false;

  for (let i = 0; i < TILE_COUNT; i++) {
    const locked = !unlockedSet.has(i);
    let golden = !locked && goldenChance > 0 && rng() < goldenChance;
    if (!locked && stats.isAbundant && goldenChance > 0 && !guaranteedGoldenAssigned) {
      golden = true;
      guaranteedGoldenAssigned = true;
    }
    const giant = !locked && giantChance > 0 && rng() < giantChance;
    const maxHp = giant ? stats.hp * 2 : stats.hp;
    const initialGrowth = locked ? 0 : stats.growthSeconds * (rng() * 0.2);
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

function makeOrder(
  seq: number,
  allRun: AllRunState,
  seasonLevel: number,
): MarketOrder {
  const scale = Math.pow(1.26, Math.max(0, seasonLevel - 1));
  const unlockedApples = isFairCompleted(allRun, 'fair_wheat');
  const unlockedBerries = isFairCompleted(allRun, 'fair_autumn');

  const slot = seq % 3;
  if (slot === 0) {
    const cropId: CropId = unlockedBerries && seq % 9 === 6
      ? 'berry'
      : unlockedApples && seq % 6 === 3
        ? 'apple'
        : 'wheat';
    const baseGoal = cropId === 'wheat' ? 24 : cropId === 'apple' ? 16 : 12;
    const goal = Math.max(10, Math.round(baseGoal * scale));
    return {
      id: `order-${seq}`,
      kind: 'harvest',
      targetResource: cropId,
      title: `Récolter ${goal} ${CROPS[cropId].name}`,
      goal,
      progress: 0,
      rewardXp: Math.round(14 * Math.pow(1.18, seasonLevel - 1)),
      rewardCoins: Math.round(goal * CROPS[cropId].sellPrice * 0.65),
    };
  }
  if (slot === 1) {
    const goodId: GoodId = unlockedApples && seq % 6 === 4 ? 'cider' : 'flour';
    const baseGoal = goodId === 'flour' ? 3 : 2;
    const goal = Math.max(2, Math.round(baseGoal * Math.pow(1.18, Math.max(0, seasonLevel - 1))));
    return {
      id: `order-${seq}`,
      kind: 'craft',
      targetResource: goodId,
      title: `Produire ${goal} ${GOODS[goodId].name}`,
      goal,
      progress: 0,
      rewardXp: Math.round(20 * Math.pow(1.2, seasonLevel - 1)),
      rewardCoins: Math.round(goal * GOODS[goodId].sellPrice * 0.45),
    };
  }
  const waves = Math.max(2, Math.round(2 + seasonLevel * 0.5));
  return {
    id: `order-${seq}`,
    kind: 'clear_waves',
    title: `Moissonner ${waves} parcelles complètes`,
    goal: waves,
    progress: 0,
    rewardXp: Math.round(18 * Math.pow(1.18, seasonLevel - 1)),
    rewardCoins: Math.round(35 * scale),
  };
}

export function createCurrentRunState(allRun: AllRunState): CurrentRunState {
  const springBonus = allRun.almanacLevels.spring_momentum;
  const plotLevel = Math.min(PLOT_SIZE_TIERS.length - 1, allRun.almanacLevels.ancestral_cadastre);
  const unlockedCount = PLOT_SIZE_TIERS[plotLevel];
  const initialGoldenChance = isGoldenUnlocked(allRun)
    ? Math.min(0.5, 0.03 + allRun.almanacLevels.golden_seeds * 0.03)
    : 0;
  const initialGiantChance = isGiantUnlocked(allRun)
    ? Math.min(0.5, (allRun.year >= 2 ? 0.01 : 0) + allRun.almanacLevels.abundant_soil * 0.02)
    : 0;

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
    currentWave: 1,
    maxWaveUnlocked: 1,
    waveUnlockProgress: 0,
    autoAdvanceWave: true,
    totalWavesClearedThisRun: 0,
    coins: 0,
    crops: { wheat: 0, apple: 0, berry: 0 },
    goods: { flour: 0, bread: 0, cider: 0, jam: 0 },
    tiles: createWaveTiles(1, unlockedCount, initialGoldenChance, initialGiantChance),
    helpers: createInitialHelpers(0),
    benchLevels: {
      plot_size: plotLevel,
      scythe: Math.min(5, springBonus),
      watering: Math.min(5, springBonus),
      mill_stone: 0,
      basket: 0,
      season_bees: 0,
      mill_sacks: 0,
    },
    millSlots,
    orders: [makeOrder(1, allRun, 1), makeOrder(2, allRun, 1), makeOrder(3, allRun, 1)],
    ordersCompletedThisRun: 0,
    seasonLevel: 1,
    seasonXp: 0,
    dewCharges: 0,
    totalHarvestsThisRun: 0,
  };
}

export function createInitialState(now: number = Date.now()): GameState {
  const allRun: AllRunState = {
    year: 1,
    ancestralSeeds: 0,
    completedFairs: [],
    almanacLevels: {
      ancestral_cadastre: 0,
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
      auto_mill_loop: 0,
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
    },
    windGift: {
      charges: 1,
      maxCharges: WIND_GIFT_MAX_CHARGES,
      rechargeProgress: 0,
    },
    companions: {
      bee_queen: { level: 1, xp: 0 },
      sheepdog: { level: 1, xp: 0 },
      mill_fox: { level: 1, xp: 0 },
    },
    lifetimeHarvestsByCrop: { wheat: 0, apple: 0, berry: 0 },
    lifetimeCraftedByGood: { flour: 0, bread: 0, cider: 0, jam: 0 },
    totalLifetimeHarvests: 0,
    totalLifetimeCrits: 0,
    totalButterfliesCaught: 0,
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

export function canAffordCosts(run: CurrentRunState, costs: CostItem[]): boolean {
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
  if (events && nextTier > prevTier) {
    events.push({ kind: 'card_tier_up', resourceId: id, tier: nextTier });
  }
}

function advanceOrders(
  run: CurrentRunState,
  kind: MarketOrder['kind'],
  amount: number,
  resource?: ResourceId,
): void {
  for (const order of run.orders) {
    if (order.kind !== kind) continue;
    if (order.targetResource && order.targetResource !== resource) continue;
    order.progress = Math.min(order.goal, order.progress + amount);
  }
}

function advanceWaveUnlockProgress(
  state: GameState,
  harvestedTiles: number,
  events?: VisualEvent[],
): number | null {
  const run = state.currentRun;
  if (run.currentWave !== run.maxWaveUnlocked || run.maxWaveUnlocked >= MAX_WAVE) {
    return null;
  }
  const quota = getWaveStats(run.maxWaveUnlocked).harvestsToUnlockNext;
  run.waveUnlockProgress += harvestedTiles;
  if (run.waveUnlockProgress >= quota) {
    run.waveUnlockProgress = 0;
    run.maxWaveUnlocked += 1;
    if (events) {
      events.push({ kind: 'wave_unlock', wave: run.maxWaveUnlocked });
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
  events: VisualEvent[],
  rng: () => number,
): void {
  if (tile.locked || tile.stage !== 'mature') return;

  const crit = rng() < getCritChance(state);
  const damage = crit ? Math.max(baseDamage + 1, Math.round(baseDamage * 2.5)) : baseDamage;
  if (crit) {
    state.allRun.totalLifetimeCrits += 1;
  }

  tile.hp = Math.max(0, tile.hp - damage);
  events.push({ kind: 'hit', tileIndex: tile.index, damage, crit });

  if (tile.hp > 0) return;

  tile.stage = 'harvested';
  const waveStats = getWaveStats(state.currentRun.currentWave);
  const doubled = rng() < getDoubleHarvestChance(state);
  const useDew = isManual && state.currentRun.dewCharges > 0;
  if (useDew) {
    state.currentRun.dewCharges -= 1;
  }

  const abundant = waveStats.isAbundant;
  const mult =
    getYieldMultiplier(state, useDew, tile.cropId) *
    (abundant ? 2 : 1) *
    (tile.golden ? 3 : 1) *
    (tile.giant ? 3 : 1) *
    (doubled ? 2 : 1);
  const amount = Math.max(1, Math.round(waveStats.baseYield * mult));

  state.currentRun.crops[tile.cropId] += amount;
  state.currentRun.totalHarvestsThisRun += 1;
  state.allRun.totalLifetimeHarvests += 1;
  recordLifetimeResource(state.allRun, tile.cropId, amount, events);
  addSeasonXp(state.currentRun, (tile.golden ? 3 : 1) + (tile.giant ? 2 : 0) + (abundant ? 1 : 0));
  if (isManual) {
    addCompanionXp(state.allRun, 'sheepdog', 1);
  }
  advanceOrders(state.currentRun, 'harvest', amount, tile.cropId);

  const unlockedNow = advanceWaveUnlockProgress(state, 1, events);

  events.push({
    kind: 'harvest',
    tileIndex: tile.index,
    cropId: tile.cropId,
    amount,
    golden: tile.golden,
    giant: tile.giant,
    abundant,
    doubled,
  });

  // Check for full wave clear across all unlocked tiles
  const allHarvested = state.currentRun.tiles.every((t) => t.locked || t.stage === 'harvested');
  if (allHarvested) {
    state.currentRun.totalWavesClearedThisRun += 1;
    const unlockedCount = getUnlockedTileCount(state.currentRun);
    const bonusAmount = Math.max(
      1,
      Math.round(
        unlockedCount *
          waveStats.baseYield *
          (abundant ? 0.55 : 0.3) *
          getYieldMultiplier(state, false, tile.cropId),
      ),
    );
    state.currentRun.crops[tile.cropId] += bonusAmount;
    recordLifetimeResource(state.allRun, tile.cropId, bonusAmount, events);
    addSeasonXp(state.currentRun, Math.max(2, Math.round(unlockedCount * 0.5)) + (abundant ? 4 : 0));
    addCompanionXp(state.allRun, 'sheepdog', 2);
    advanceOrders(state.currentRun, 'harvest', bonusAmount, tile.cropId);
    advanceOrders(state.currentRun, 'clear_waves', 1);

    let unlockedNewWave = unlockedNow;
    if (
      state.currentRun.autoAdvanceWave &&
      state.currentRun.currentWave < state.currentRun.maxWaveUnlocked
    ) {
      state.currentRun.currentWave = state.currentRun.maxWaveUnlocked;
      unlockedNewWave = state.currentRun.currentWave;
    }

    const nextStats = getWaveStats(state.currentRun.currentWave);
    events.push({
      kind: 'wave_clear',
      cropId: tile.cropId,
      bonusAmount,
      unlockedNewWave,
      nextIsAbundant: nextStats.isAbundant,
    });
    state.currentRun.tiles = createWaveTiles(
      state.currentRun.currentWave,
      unlockedCount,
      getGoldenChance(state),
      getGiantChance(state),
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
    tile.growth = Math.min(tile.maxGrowth, tile.growth + water);
    events.push({ kind: 'water', tileIndex, amount: water });
    if (tile.growth >= tile.maxGrowth) {
      tile.stage = 'mature';
      events.push({ kind: 'mature', tileIndex });
    }
    return events;
  }

  if (tile.stage === 'mature') {
    const power = getScythePower(state, tile.cropId);
    const targets = [tileIndex];
    if (hasCrossScythe(state)) {
      const col = tileIndex % GRID_SIZE;
      const row = Math.floor(tileIndex / GRID_SIZE);
      if (col > 0) targets.push(tileIndex - 1);
      if (col < GRID_SIZE - 1) targets.push(tileIndex + 1);
      if (row > 0) targets.push(tileIndex - GRID_SIZE);
      if (row < GRID_SIZE - 1) targets.push(tileIndex + GRID_SIZE);
    }
    for (const idx of targets) {
      const targetTile = state.currentRun.tiles[idx];
      if (targetTile && !targetTile.locked && targetTile.stage === 'mature') {
        harvestTileInternal(state, targetTile, power, true, events, rng);
      }
    }
  }

  return events;
}

function tickTools(state: GameState, dt: number): number {
  let restored = 0;
  for (const toolId of ['rain_shower', 'scythe_sweep'] as ToolId[]) {
    const cfg = TOOLS[toolId];
    if (!isFairCompleted(state.allRun, cfg.requiresFair)) continue;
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
  const gift = state.allRun.windGift;
  if (gift.charges >= gift.maxCharges) {
    gift.rechargeProgress = 0;
    return 0;
  }
  let restored = 0;
  gift.rechargeProgress += dt;
  while (gift.rechargeProgress >= WIND_GIFT_RECHARGE_SECONDS && gift.charges < gift.maxCharges) {
    gift.rechargeProgress -= WIND_GIFT_RECHARGE_SECONDS;
    gift.charges += 1;
    restored += 1;
  }
  if (gift.charges >= gift.maxCharges) {
    gift.rechargeProgress = 0;
  }
  return restored;
}

function tickMill(
  state: GameState,
  dt: number,
  craftedOut?: Partial<Record<GoodId, number>>,
  events?: VisualEvent[],
  rng: () => number = Math.random,
): void {
  const allowAuto = state.allRun.almanacLevels.auto_mill_loop > 0;
  const foxDoubleChance = isCompanionUnlocked(state.allRun, 'mill_fox')
    ? Math.min(0.5, (state.allRun.companions.mill_fox.level - 1) * 0.04)
    : 0;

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
      const produced = rng() < foxDoubleChance ? 2 : 1;
      state.currentRun.goods[recipe.id] += produced;
      recordLifetimeResource(state.allRun, recipe.id, produced, events);
      addSeasonXp(state.currentRun, 4 * produced);
      addCompanionXp(state.allRun, 'mill_fox', 3);
      advanceOrders(state.currentRun, 'craft', produced, recipe.id);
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
    1.1,
    3.8 / (1 + (state.allRun.companions.bee_queen.level - 1) * 0.08),
  );
  const moveSpeed = 2.0;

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
          const dmg = Math.max(1, Math.ceil(getScythePower(state, target.cropId) * 0.75));
          harvestTileInternal(state, target, dmg, false, events, rng);
          addCompanionXp(state.allRun, 'bee_queen', 1);
        } else if (target.stage === 'growing') {
          const water = getWaterPower(state) * 0.7;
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

export function stepSimulation(
  state: GameState,
  dt: number,
  events: VisualEvent[] = [],
  rng: () => number = Math.random,
): VisualEvent[] {
  if (dt <= 0) return events;

  state.weatherClockSeconds += dt;

  // 1. Natural crop growth (unlocked tiles only)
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

  // 4. Active tool & Wind Gift recharge
  tickTools(state, dt);
  tickWindGift(state, dt);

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
  const goodsCrafted: Partial<Record<GoodId, number>> = {};

  state.weatherClockSeconds += clamped;
  const chargesRestored = tickTools(state, clamped);
  const windGiftsRestored = tickWindGift(state, clamped);

  tickMill(state, effectiveSeconds, goodsCrafted, undefined, rng);

  const helperCount = state.currentRun.helpers.length;
  const unlockedCount = getUnlockedTileCount(state.currentRun);
  if (effectiveSeconds > 0) {
    const growthSpeed = getGrowthSpeedMultiplier(state);
    for (const tile of state.currentRun.tiles) {
      if (!tile.locked && tile.stage === 'growing') {
        tile.growth = Math.min(tile.maxGrowth, tile.growth + effectiveSeconds * growthSpeed);
        if (tile.growth >= tile.maxGrowth) {
          tile.stage = 'mature';
        }
      }
    }

    if (helperCount > 0) {
      const waveStats = getWaveStats(state.currentRun.currentWave);
      const beePower = Math.max(1, Math.ceil(getScythePower(state, waveStats.cropId) * 0.75));
      const hitsPerCrop = Math.ceil(waveStats.hp / beePower);
      const beeInterval = Math.max(
        1.1,
        3.8 / (1 + (state.allRun.companions.bee_queen.level - 1) * 0.08),
      );
      const beeWorkPerCrop = hitsPerCrop * beeInterval + 2.4;
      const growthFloor = waveStats.growthSeconds / (growthSpeed * unlockedCount);
      const secondsPerCrop = Math.max(growthFloor, beeWorkPerCrop / helperCount);
      const totalCropsHarvested = Math.floor(effectiveSeconds / secondsPerCrop);

      if (totalCropsHarvested > 0) {
        const avgMult =
          getYieldMultiplier(state, false, waveStats.cropId) *
          (waveStats.isAbundant ? 2 : 1) *
          (1 + getDoubleHarvestChance(state)) *
          (1 + getGoldenChance(state) * 2) *
          (1 + getGiantChance(state) * 2);
        const gained = Math.max(1, Math.round(totalCropsHarvested * waveStats.baseYield * avgMult));
        state.currentRun.crops[waveStats.cropId] += gained;
        state.currentRun.totalHarvestsThisRun += totalCropsHarvested;
        state.allRun.totalLifetimeHarvests += totalCropsHarvested;
        recordLifetimeResource(state.allRun, waveStats.cropId, gained);
        addSeasonXp(state.currentRun, totalCropsHarvested);
        addCompanionXp(state.allRun, 'bee_queen', Math.floor(totalCropsHarvested * 0.35));
        advanceOrders(state.currentRun, 'harvest', gained, waveStats.cropId);
        advanceWaveUnlockProgress(state, totalCropsHarvested);

        const waves = Math.floor(totalCropsHarvested / unlockedCount);
        if (waves > 0) {
          state.currentRun.totalWavesClearedThisRun += waves;
          advanceOrders(state.currentRun, 'clear_waves', waves);
        }
      }
    }
  }

  const dewGranted =
    clamped >= 300 ? Math.min(80, Math.max(6, Math.floor((clamped / 3600) * 14))) : 0;
  state.currentRun.dewCharges = Math.min(100, state.currentRun.dewCharges + dewGranted);

  const cropsGained: Partial<Record<CropId, number>> = {};
  for (const id of ['wheat', 'apple', 'berry'] as CropId[]) {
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
    Math.round(crop.sellPrice * stats.baseYield * (8 + state.currentRun.maxWaveUnlocked * 1.5)),
  );
  const dewCharges = 8;
  state.currentRun.coins += coins;
  state.currentRun.dewCharges = Math.min(100, state.currentRun.dewCharges + dewCharges);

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

  const parts = [`+${coins} or`, `+${dewCharges} Rosées`];
  if (rainCharge) parts.push('+1 Averse');
  if (ancestralSeed) parts.push('+1 Graine Ancestrale !');

  return {
    coins,
    dewCharges,
    rainCharge,
    ancestralSeed,
    label: parts.join(' • '),
  };
}

export function catchGoldenButterfly(
  state: GameState,
  events: VisualEvent[] = [],
): { coins: number; cropId: CropId; cropAmount: number } {
  const stats = getWaveStats(state.currentRun.currentWave);
  const crop = CROPS[stats.cropId];

  // Instantly mature up to 3 growing tiles!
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

  state.currentRun.crops[stats.cropId] += cropAmount;
  state.currentRun.coins += coins;
  state.allRun.totalButterfliesCaught += 1;
  recordLifetimeResource(state.allRun, stats.cropId, cropAmount, events);
  addSeasonXp(state.currentRun, 5);
  advanceOrders(state.currentRun, 'harvest', cropAmount, stats.cropId);

  events.push({ kind: 'butterfly_catch', coins, cropId: stats.cropId, cropAmount });
  return { coins, cropId: stats.cropId, cropAmount };
}

export function useActiveTool(
  state: GameState,
  toolId: ToolId,
  events: VisualEvent[] = [],
  rng: () => number = Math.random,
): boolean {
  const cfg = TOOLS[toolId];
  if (!isFairCompleted(state.allRun, cfg.requiresFair)) return false;
  const tool = state.allRun.tools[toolId];
  if (tool.charges <= 0) return false;

  tool.charges -= 1;
  events.push({ kind: 'tool', toolId });
  advanceOrders(state.currentRun, 'use_tool', 1);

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
        harvestTileInternal(state, tile, power, true, events, rng);
      }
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
    getUnlockedTileCount(state.currentRun),
    getGoldenChance(state),
    getGiantChance(state),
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
  const unitPrice = id in CROPS ? CROPS[id as CropId].sellPrice : GOODS[id as GoodId].sellPrice;
  const earned = count * unitPrice;
  addResource(state.currentRun, id, -count);
  state.currentRun.coins += earned;
  return earned;
}

export function buyBenchUpgrade(
  state: GameState,
  id: BenchUpgradeId,
  events: VisualEvent[] = [],
  rng: () => number = Math.random,
): boolean {
  const cfg = BENCH_UPGRADES[id];
  const level = state.currentRun.benchLevels[id];
  if (level >= cfg.maxLevel) return false;
  const costs = cfg.costs[level];
  if (!canAffordCosts(state.currentRun, costs)) return false;

  spendCosts(state.currentRun, costs);
  state.currentRun.benchLevels[id] = level + 1;

  if (id === 'plot_size') {
    const unlockedSet = getUnlockedTileSet(getUnlockedTileCount(state.currentRun));
    const waveStats = getWaveStats(state.currentRun.currentWave);
    const goldenChance = getGoldenChance(state);
    const giantChance = getGiantChance(state);
    for (const tile of state.currentRun.tiles) {
      if (tile.locked && unlockedSet.has(tile.index)) {
        const golden = goldenChance > 0 && rng() < goldenChance;
        const giant = giantChance > 0 && rng() < giantChance;
        const maxHp = giant ? waveStats.hp * 2 : waveStats.hp;
        tile.locked = false;
        tile.cropId = waveStats.cropId;
        tile.stage = 'growing';
        tile.growth = 0;
        tile.maxGrowth = waveStats.growthSeconds;
        tile.hp = maxHp;
        tile.maxHp = maxHp;
        tile.golden = golden;
        tile.giant = giant;
        events.push({ kind: 'unlock_tile', tileIndex: tile.index });
      }
    }
  } else if (id === 'season_bees') {
    state.currentRun.helpers = createInitialHelpers(state.currentRun.benchLevels.season_bees);
  }
  return true;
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
  const cap = getMillQueueCap(state.currentRun);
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

export function toggleMillAutoLoop(state: GameState, slotId: number): boolean {
  if (state.allRun.almanacLevels.auto_mill_loop <= 0) return false;
  const slot = state.currentRun.millSlots.find((s) => s.id === slotId);
  if (!slot) return false;
  slot.autoLoop = !slot.autoLoop;
  return true;
}

export function claimMarketOrder(state: GameState, orderId: string): boolean {
  const idx = state.currentRun.orders.findIndex((o) => o.id === orderId);
  if (idx === -1) return false;
  const order = state.currentRun.orders[idx];
  if (order.progress < order.goal) return false;

  addSeasonXp(state.currentRun, order.rewardXp);
  state.currentRun.coins += order.rewardCoins;
  state.currentRun.ordersCompletedThisRun += 1;

  const nextSeq = state.currentRun.ordersCompletedThisRun + state.currentRun.orders.length + 1;
  state.currentRun.orders[idx] = makeOrder(nextSeq, state.allRun, state.currentRun.seasonLevel);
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
  events.push({ kind: 'fair_complete', fairId });
  return true;
}

export function triggerNewYearPrestige(state: GameState): number {
  const seeds = getAncestralSeedPreview(state);
  if (seeds <= 0) return 0;

  state.allRun.ancestralSeeds += seeds;
  state.allRun.year += 1;
  state.currentRun = createCurrentRunState(state.allRun);
  return seeds;
}

export function buyAlmanacUpgrade(state: GameState, id: AlmanacUpgradeId): boolean {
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
    for (const toolId of ['rain_shower', 'scythe_sweep'] as ToolId[]) {
      state.allRun.tools[toolId].maxCharges = getToolMaxCharges(toolId, state.allRun);
    }
  }
  return true;
}
