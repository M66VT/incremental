import {
  BLOOM_COMBO_WINDOW_SECONDS,
  CRIT_DAMAGE_MULTIPLIER,
  CROPS,
  FIELD_TIERS,
  GIANT_HP_MULTIPLIER,
  GIANT_XP_MULTIPLIER,
  GIANT_YIELD_MULTIPLIER,
  GRID_SIZE,
  HARVEST_COMBO_WINDOW_SECONDS,
  MAX_WAVE_ZONE_1,
  PLOT_COUNT,
  PRESTIGE_UPGRADE_ORDER,
  PRESTIGE_UPGRADES,
  SAVE_VERSION,
  STUBBLE_DURATION_SECONDS,
  UPGRADE_ORDER,
  UPGRADES,
  WETNESS_DECAY_PER_SECOND,
  getWaveConfig,
} from './config';
import type {
  BossId,
  BuyMode,
  CropCost,
  CropId,
  FieldEvent,
  GameState,
  PlotState,
  PrestigeUpgradeId,
  UpgradeId,
} from './types';

export function getUnlockedSet(extraPlotCount: number): Set<number> {
  const clamped = Math.max(0, Math.min(FIELD_TIERS.length - 1, Math.floor(extraPlotCount)));
  return new Set(FIELD_TIERS[clamped]);
}

export function getUnlockedPlotCount(state: GameState): number {
  return Math.max(1, Math.min(PLOT_COUNT, 1 + state.prestigeUpgrades.extra_plot));
}

export function getScytheDamageAtLevel(level: number): number {
  const safe = Math.max(0, Math.floor(level));
  // Starts at exactly 1.0 dmg, climbing smoothly across 50 levels (1.0 -> 48.5)
  const raw = 1 + safe * 0.2 + safe * safe * 0.015;
  return raw < 10 ? Number(raw.toFixed(1)) : Math.round(raw);
}

export function getPrestigeDamageBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * 5;
}

export function getScytheDamage(state: GameState): number {
  const bench = getScytheDamageAtLevel(state.upgrades.scythe_damage);
  const mult = 1 + getPrestigeDamageBonusPct(state.prestigeUpgrades.prestige_damage) / 100;
  const raw = bench * mult;
  return raw < 10 ? Number(raw.toFixed(1)) : Math.round(raw);
}

export function getCritChanceAtLevel(level: number): number {
  // Crits start strictly at 0% in Bench and cap at 20% via Bench (40 x 0.5%)
  return Math.min(0.2, Math.max(0, Math.floor(level)) * 0.005);
}

export function getPrestigeCritChanceAtLevel(level: number): number {
  // Prestige Palier 1 adds +0.5% / lvl up to +15% permanent crit chance
  return Math.min(0.15, Math.max(0, Math.floor(level)) * 0.005);
}

export function getCritChance(state: GameState): number {
  return Number(
    (
      getCritChanceAtLevel(state.upgrades.crit_chance) +
      getPrestigeCritChanceAtLevel(state.prestigeUpgrades.prestige_crit)
    ).toFixed(4),
  );
}

export function getScytheSweepRadiusPx(state: GameState, tileSize: number): number {
  const lvl = state.upgrades.scythe_damage;
  const factor = lvl >= 30 ? 0.64 : lvl >= 15 ? 0.54 : 0.44;
  return tileSize * factor;
}

export function getWaterPowerBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * 5;
}

export function getPrestigeWaterBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * 5;
}

export function getWaterSurge(state: GameState): number {
  const benchMult = 1 + getWaterPowerBonusPct(state.upgrades.water_power) / 100;
  const prestigeMult = 1 + getPrestigeWaterBonusPct(state.prestigeUpgrades.prestige_water) / 100;
  return 0.58 * benchMult * prestigeMult;
}

export function getWetGrowthMultiplier(state: GameState): number {
  return 1.55 + state.upgrades.water_power * 0.035;
}

export function getWaterSplashRatioAtLevel(level: number): number {
  // Bench unlocks neighbor splash 0% -> 30% (+1% / level)
  return Math.min(0.3, Math.max(0, Math.floor(level)) * 0.01);
}

export function getPrestigeSplashRatioAtLevel(level: number): number {
  // Prestige Palier 1 completes splash +1% / level up to +20% permanent (50% total!)
  return Math.min(0.2, Math.max(0, Math.floor(level)) * 0.01);
}

export function getWaterSplashRatio(state: GameState): number {
  return Number(
    (
      getWaterSplashRatioAtLevel(state.upgrades.water_splash) +
      getPrestigeSplashRatioAtLevel(state.prestigeUpgrades.prestige_splash)
    ).toFixed(4),
  );
}

export function getGiantChanceAtLevel(level: number): number {
  // Bench unlocks Giant crops at Lv.20: +0.25% / level up to 10% max (40 levels)
  return Math.min(0.1, Math.max(0, Math.floor(level)) * 0.0025);
}

export function getPrestigeGiantChanceAtLevel(level: number): number {
  // Prestige Tier 1 adds +0.5% / level up to +20% permanent (30% combined max!)
  return Math.min(0.2, Math.max(0, Math.floor(level)) * 0.005);
}

export function getGiantChance(state: GameState): number {
  return Number(
    (
      getGiantChanceAtLevel(state.upgrades.giant_chance) +
      getPrestigeGiantChanceAtLevel(state.prestigeUpgrades.prestige_giant)
    ).toFixed(4),
  );
}

export function getBloomSplashFraction(state: GameState): number {
  const totalSplash = getWaterSplashRatio(state);
  if (totalSplash <= 0) return 0;
  return Math.min(0.35, 0.05 + totalSplash * 0.65);
}

export function getGrowthSpeedBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * 4;
}

export function getNaturalGrowthSpeed(state: GameState): number {
  return 1 + getGrowthSpeedBonusPct(state.upgrades.growth_speed) / 100;
}

export function getBaseHarvestYieldAtLevel(level: number): number {
  // Reduced, steady yield scaling: +4% per level across 40 levels (1.00 -> 2.60)
  return Number((1 + Math.max(0, Math.floor(level)) * 0.04).toFixed(2));
}

export function getBaseHarvestYield(state: GameState): number {
  return getBaseHarvestYieldAtLevel(state.upgrades.harvest_yield);
}

export function getPrestigeXpBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * 5;
}

export function getXpMultiplier(state: GameState): number {
  return 1 + getPrestigeXpBonusPct(state.prestigeUpgrades.prestige_xp) / 100;
}

export function getXpForNextLevel(level: number): number {
  const safe = Math.max(1, Math.floor(level));
  return Math.round(12 * Math.pow(1.26, safe - 1));
}

export function getWaveBaseXp(wave: number): number {
  const safe = Math.max(1, Math.floor(wave));
  return Math.round(2 * Math.pow(1.38, safe - 1));
}

export function getHarvestXp(state: GameState, crop: CropId, giant = false): number {
  const giantMult = giant ? GIANT_XP_MULTIPLIER : 1;
  const raw =
    getWaveBaseXp(state.currentWave) *
    CROPS[crop].xpMultiplier *
    giantMult *
    getXpMultiplier(state);
  return Math.max(1, Math.round(raw));
}

export function getComboYieldMultiplier(combo: number): number {
  if (combo <= 1) return 1;
  return 1 + Math.min(1.0, (combo - 1) * 0.08);
}

export function isCurrentWaveTough(state: GameState): boolean {
  const w = getWaveConfig(state.currentWave);
  const effectiveHp = w.appleChance >= 0.5 ? w.baseHp * CROPS.apple.hpMultiplier : w.baseHp;
  return Math.ceil(effectiveHp / getScytheDamage(state)) >= 8;
}

export function isBossDefeated(state: GameState, bossId: BossId): boolean {
  return state.defeatedBosses.includes(bossId);
}

export function isPrestigeUnlocked(state: GameState): boolean {
  return isBossDefeated(state, 'amber_marmot');
}

export function isPrestigeTierUnlocked(state: GameState, tier: 1 | 2): boolean {
  if (tier === 1) return isPrestigeUnlocked(state);
  return false; // Palier 2 unlocks in a later chapter!
}

export interface PendingAmberBreakdown {
  total: number;
  wavePart: number;
  volumePart: number;
  nextWaveGain: number | null;
}

/**
 * Detailed breakdown for the Prestige help tooltip (single source of truth!).
 */
export function getPendingAmberBreakdown(state: GameState): PendingAmberBreakdown {
  const runVolume = state.runCropsHarvested.wheat + state.runCropsHarvested.apple * 5;
  const volumePart = runVolume > 0 ? Math.pow(runVolume, 0.38) * 0.25 : 0;
  const wavePart =
    state.maxWaveUnlocked >= 2 ? Math.pow(state.maxWaveUnlocked - 1, 2.1) * 0.35 : 0;
  const total = Math.max(0, Math.floor(wavePart + volumePart));

  let nextWaveGain: number | null = null;
  if (state.maxWaveUnlocked < MAX_WAVE_ZONE_1) {
    const nextWavePart = Math.pow(state.maxWaveUnlocked, 2.1) * 0.35;
    nextWaveGain = Math.max(0, Math.floor(nextWavePart + volumePart) - total);
  }

  return {
    total,
    wavePart: Number(wavePart.toFixed(1)),
    volumePart: Number(volumePart.toFixed(1)),
    nextWaveGain,
  };
}

/**
 * Pending Amber accumulates right from Wave 1 (combining highest wave pushed + run harvest volume),
 * and becomes claimable as soon as Boss #1 (La Marmotte d'Ambre) is defeated!
 */
export function getPendingAmber(state: GameState): number {
  return getPendingAmberBreakdown(state).total;
}

/**
 * Estimates average sustained DPS while holding/swiping in the Boss Arena
 * (used by the Boss pre-fight readiness indicator so UI never hardcodes formulas).
 */
export function getEstimatedBossDps(state: GameState, strikesPerSecond = 6): number {
  const avgMult = 1 + getCritChance(state) * (CRIT_DAMAGE_MULTIPLIER - 1);
  return Number((getScytheDamage(state) * avgMult * strikesPerSecond).toFixed(1));
}

export function canPrestige(state: GameState): boolean {
  return isPrestigeUnlocked(state) && getPendingAmber(state) >= 1;
}

/**
 * Shared single-source-of-truth scythe hit roll used by BOTH the Field and the Boss Arena!
 */
export function rollScytheStrike(
  state: GameState,
  rng: () => number = Math.random,
): { damage: number; crit: boolean } {
  const baseDmg = getScytheDamage(state);
  const critChance = getCritChance(state);
  const crit = critChance > 0 && rng() < critChance;
  const rawDmg = crit ? baseDmg * CRIT_DAMAGE_MULTIPLIER : baseDmg;
  const damage = rawDmg < 10 ? Number(rawDmg.toFixed(1)) : Math.round(rawDmg);
  return { damage, crit };
}

export function getOrthogonalNeighbors(index: number): number[] {
  const col = index % GRID_SIZE;
  const row = Math.floor(index / GRID_SIZE);
  const out: number[] = [];
  if (col > 0) out.push(index - 1);
  if (col < GRID_SIZE - 1) out.push(index + 1);
  if (row > 0) out.push(index - GRID_SIZE);
  if (row < GRID_SIZE - 1) out.push(index + GRID_SIZE);
  return out;
}

function rollWaveCrop(wave: number, rng: () => number): CropId {
  const cfg = getWaveConfig(wave);
  if (cfg.appleChance > 0 && rng() < cfg.appleChance) {
    return 'apple';
  }
  return 'wheat';
}

function createPlotForWave(
  index: number,
  unlocked: boolean,
  wave: number,
  crop: CropId,
  initialGrowthFrac: number,
): PlotState {
  const wCfg = getWaveConfig(wave);
  const cCfg = CROPS[crop];
  const maxHp = Math.max(1, Math.round(wCfg.baseHp * cCfg.hpMultiplier));
  const maxGrowth = cCfg.growthSeconds;
  const growth = unlocked ? Math.min(maxGrowth, maxGrowth * initialGrowthFrac) : 0;
  const isMature = unlocked && growth >= maxGrowth;

  return {
    index,
    unlocked,
    crop,
    stage: isMature ? 'mature' : 'growing',
    growth,
    maxGrowth,
    wetness: 0,
    hp: maxHp,
    maxHp,
    giant: false,
    stubbleTimer: 0,
  };
}

function populateWavePlots(
  state: GameState,
  wave: number,
  rng: () => number,
  starterMix = false,
): PlotState[] {
  const unlockedCount = getUnlockedPlotCount(state);
  const unlockedSet = getUnlockedSet(unlockedCount - 1);
  const wCfg = getWaveConfig(wave);

  const unlockedList = Array.from(unlockedSet);
  const guaranteedAppleIdx =
    wCfg.appleChance > 0 ? unlockedList[Math.floor(rng() * unlockedList.length)] : -1;

  const plots: PlotState[] = [];
  for (let i = 0; i < PLOT_COUNT; i++) {
    const unlocked = unlockedSet.has(i);
    const crop: CropId =
      !unlocked
        ? 'wheat'
        : i === guaranteedAppleIdx
          ? 'apple'
          : rollWaveCrop(wave, rng);
    const frac = !unlocked
      ? 0
      : starterMix
        ? 1
        : 0.2 + rng() * 0.55;
    plots.push(createPlotForWave(i, unlocked, wave, crop, frac));
  }
  return plots;
}

export function createInitialState(rng: () => number = Math.random): GameState {
  const state: GameState = {
    version: SAVE_VERSION,
    currentWave: 1,
    maxWaveUnlocked: 1,
    waveProgress: 0,
    autoAdvanceWave: true,
    crops: { wheat: 0, apple: 0 },
    runCropsHarvested: { wheat: 0, apple: 0 },
    totalCrops: { wheat: 0, apple: 0 },
    totalReaped: 0,
    bestCombo: 0,
    harvestCombo: 0,
    harvestComboTimer: 0,
    lastReapedTile: null,
    bloomCombo: 0,
    bloomComboTimer: 0,
    runLevel: 1,
    runXp: 0,
    amber: 0,
    totalAmber: 0,
    prestigeCount: 0,
    defeatedBosses: [],
    upgrades: {
      scythe_damage: 0,
      water_power: 0,
      growth_speed: 0,
      harvest_yield: 0,
      crit_chance: 0,
      water_splash: 0,
      giant_chance: 0,
    },
    prestigeUpgrades: {
      prestige_damage: 0,
      prestige_water: 0,
      extra_plot: 0,
      prestige_xp: 0,
      prestige_giant: 0,
      prestige_crit: 0,
      prestige_splash: 0,
    },
    plots: [],
    settings: {
      soundEnabled: true,
      reducedMotion: false,
    },
    lastSavedAt: Date.now(),
  };

  state.plots = populateWavePlots(state, 1, rng, true);
  return state;
}

export function goToWave(
  state: GameState,
  targetWave: number,
  rng: () => number = Math.random,
): boolean {
  const clamped = Math.max(1, Math.min(state.maxWaveUnlocked, Math.floor(targetWave)));
  if (clamped === state.currentWave) return false;

  if (clamped < state.currentWave) {
    state.autoAdvanceWave = false;
  } else if (clamped === state.maxWaveUnlocked) {
    state.autoAdvanceWave = true;
  }

  state.currentWave = clamped;
  state.plots = populateWavePlots(state, clamped, rng, false);
  return true;
}

export function toggleAutoAdvanceWave(state: GameState): void {
  state.autoAdvanceWave = !state.autoAdvanceWave;
}

function advanceGrowth(
  state: GameState,
  plot: PlotState,
  amount: number,
  fromPlayerWater: boolean,
  events: FieldEvent[],
  rng: () => number,
  splashDepth = 0,
): void {
  if (!plot.unlocked || plot.stage !== 'growing') return;
  plot.growth = Math.min(plot.maxGrowth, plot.growth + amount);

  if (plot.growth >= plot.maxGrowth) {
    plot.stage = 'mature';
    plot.growth = plot.maxGrowth;

    const giantChance = getGiantChance(state);
    const isGiant = giantChance > 0 && rng() < giantChance;
    plot.giant = isGiant;
    if (isGiant) {
      plot.maxHp = Math.max(1, Math.round(plot.maxHp * GIANT_HP_MULTIPLIER));
      plot.hp = plot.maxHp;
    }

    state.bloomCombo += 1;
    state.bloomComboTimer = BLOOM_COMBO_WINDOW_SECONDS;

    const splashedNeighbors: number[] = [];
    const splashFrac = getBloomSplashFraction(state);
    if (splashFrac > 0 && (fromPlayerWater || plot.wetness > 0.25) && splashDepth < 2) {
      for (const nIdx of getOrthogonalNeighbors(plot.index)) {
        const neighbor = state.plots[nIdx];
        if (!neighbor || !neighbor.unlocked || neighbor.stage !== 'growing') continue;
        neighbor.wetness = Math.min(1, neighbor.wetness + 0.65);
        splashedNeighbors.push(nIdx);
        advanceGrowth(
          state,
          neighbor,
          neighbor.maxGrowth * splashFrac,
          false,
          events,
          rng,
          splashDepth + 1,
        );
      }
    }

    events.push({
      kind: 'bloom',
      tileIndex: plot.index,
      crop: plot.crop,
      giant: isGiant,
      combo: state.bloomCombo,
      splashedNeighbors,
    });
  }
}

export function waterPlot(
  state: GameState,
  tileIndex: number,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): boolean {
  const plot = state.plots[tileIndex];
  if (!plot || !plot.unlocked || plot.stage !== 'growing') return false;

  plot.wetness = 1;
  events.push({
    kind: 'water',
    tileIndex,
    splash: false,
    combo: state.bloomCombo,
  });

  const surge = getWaterSurge(state);
  advanceGrowth(state, plot, surge, true, events, rng, 0);

  const splashRatio = getWaterSplashRatio(state);
  if (splashRatio > 0) {
    const splashPower = surge * splashRatio;
    for (const nIdx of getOrthogonalNeighbors(tileIndex)) {
      const neighbor = state.plots[nIdx];
      if (!neighbor || !neighbor.unlocked || neighbor.stage !== 'growing') continue;
      neighbor.wetness = Math.min(1, neighbor.wetness + 0.5);
      events.push({
        kind: 'water',
        tileIndex: nIdx,
        splash: true,
        combo: state.bloomCombo,
      });
      advanceGrowth(state, neighbor, splashPower, false, events, rng, 1);
    }
  }

  return true;
}

function grantRunXp(state: GameState, amount: number, events: FieldEvent[]): void {
  if (amount <= 0) return;
  state.runXp += amount;
  let need = getXpForNextLevel(state.runLevel);
  while (state.runXp >= need) {
    state.runXp -= need;
    state.runLevel += 1;
    events.push({ kind: 'level_up', level: state.runLevel });
    need = getXpForNextLevel(state.runLevel);
  }
}

export function strikePlot(
  state: GameState,
  tileIndex: number,
  dx = 1,
  dy = 0,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): boolean {
  const plot = state.plots[tileIndex];
  if (!plot || !plot.unlocked || plot.stage !== 'mature') return false;

  const mag = Math.hypot(dx, dy);
  const ndx = mag > 0.001 ? dx / mag : 1;
  const ndy = mag > 0.001 ? dy / mag : 0;

  const { damage, crit } = rollScytheStrike(state, rng);

  plot.hp = Math.max(0, Number((plot.hp - damage).toFixed(2)));
  const hpRatio = plot.maxHp > 0 ? plot.hp / plot.maxHp : 0;

  events.push({
    kind: 'hit',
    tileIndex,
    crop: plot.crop,
    giant: plot.giant,
    damage,
    crit,
    dx: ndx,
    dy: ndy,
    hpRatio,
    combo: Math.max(1, state.harvestCombo),
  });

  if (plot.hp <= 0) {
    if (
      state.lastReapedTile !== null &&
      state.lastReapedTile !== tileIndex &&
      state.harvestComboTimer > 0
    ) {
      state.harvestCombo += 1;
    } else {
      state.harvestCombo = 1;
    }
    state.lastReapedTile = tileIndex;
    state.harvestComboTimer = HARVEST_COMBO_WINDOW_SECONDS;
    if (state.harvestCombo > state.bestCombo) {
      state.bestCombo = state.harvestCombo;
    }

    const wasGiant = plot.giant;
    const comboMult = getComboYieldMultiplier(state.harvestCombo);
    const giantYieldMult = wasGiant ? GIANT_YIELD_MULTIPLIER : 1;
    const rawAmount = getBaseHarvestYield(state) * comboMult * giantYieldMult;
    const whole = Math.floor(rawAmount);
    const frac = rawAmount - whole;
    const amount = Math.max(1, whole + (frac > 0 && rng() < frac ? 1 : 0));

    state.crops[plot.crop] += amount;
    state.runCropsHarvested[plot.crop] += amount;
    state.totalCrops[plot.crop] += amount;
    state.totalReaped += 1;

    const xpGained = getHarvestXp(state, plot.crop, wasGiant);
    grantRunXp(state, xpGained, events);

    plot.stage = 'stubble';
    plot.giant = false;
    plot.stubbleTimer = STUBBLE_DURATION_SECONDS;

    events.push({
      kind: 'reap',
      tileIndex,
      crop: plot.crop,
      giant: wasGiant,
      amount,
      xpGained,
      crit,
      dx: ndx,
      dy: ndy,
      combo: state.harvestCombo,
    });

    if (
      state.currentWave === state.maxWaveUnlocked &&
      state.maxWaveUnlocked < MAX_WAVE_ZONE_1
    ) {
      const wCfg = getWaveConfig(state.maxWaveUnlocked);
      state.waveProgress += 1;
      if (wCfg.quota > 0 && state.waveProgress >= wCfg.quota) {
        state.waveProgress = 0;
        state.maxWaveUnlocked = Math.min(MAX_WAVE_ZONE_1, state.maxWaveUnlocked + 1);
        events.push({ kind: 'wave_unlock', wave: state.maxWaveUnlocked });

        if (state.autoAdvanceWave) {
          state.currentWave = state.maxWaveUnlocked;
          state.plots = populateWavePlots(state, state.currentWave, rng, false);
        }
      }
    }
  }

  return true;
}

export function interactPlot(
  state: GameState,
  tileIndex: number,
  dx = 1,
  dy = 0,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): boolean {
  const plot = state.plots[tileIndex];
  if (!plot || !plot.unlocked) return false;
  if (plot.stage === 'growing') {
    return waterPlot(state, tileIndex, events, rng);
  }
  if (plot.stage === 'mature') {
    return strikePlot(state, tileIndex, dx, dy, events, rng);
  }
  return false;
}

export function stepSimulation(
  state: GameState,
  dt: number,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): FieldEvent[] {
  if (dt <= 0) return events;

  if (state.harvestComboTimer > 0) {
    state.harvestComboTimer = Math.max(0, state.harvestComboTimer - dt);
    if (state.harvestComboTimer <= 0) {
      state.harvestCombo = 0;
      state.lastReapedTile = null;
    }
  }
  if (state.bloomComboTimer > 0) {
    state.bloomComboTimer = Math.max(0, state.bloomComboTimer - dt);
    if (state.bloomComboTimer <= 0) state.bloomCombo = 0;
  }

  const baseSpeed = getNaturalGrowthSpeed(state);
  const wetMult = getWetGrowthMultiplier(state);

  for (const plot of state.plots) {
    if (!plot.unlocked) continue;

    if (plot.wetness > 0) {
      plot.wetness = Math.max(0, plot.wetness - dt * WETNESS_DECAY_PER_SECOND);
    }

    if (plot.stage === 'stubble') {
      plot.stubbleTimer -= dt;
      if (plot.stubbleTimer <= 0) {
        const nextCrop = rollWaveCrop(state.currentWave, rng);
        const fresh = createPlotForWave(plot.index, true, state.currentWave, nextCrop, 0.04);
        fresh.wetness = plot.wetness * 0.6;
        Object.assign(plot, fresh);
        events.push({ kind: 'replant', tileIndex: plot.index });
      }
      continue;
    }

    if (plot.stage === 'growing') {
      const wetFactor = 1 + plot.wetness * (wetMult - 1);
      advanceGrowth(state, plot, dt * baseSpeed * wetFactor, false, events, rng, 0);
    }
  }

  return events;
}

export function isBenchUpgradeUnlocked(state: GameState, id: UpgradeId): boolean {
  return state.runLevel >= UPGRADES[id].minRunLevel;
}

export function getUpgradeCost(state: GameState, id: UpgradeId): CropCost | null {
  const cfg = UPGRADES[id];
  const lvl = state.upgrades[id];
  if (lvl >= cfg.maxLevel) return null;
  return cfg.costs[lvl] ?? null;
}

export function canBuyUpgrade(state: GameState, id: UpgradeId): boolean {
  if (!isBenchUpgradeUnlocked(state, id)) return false;
  const cost = getUpgradeCost(state, id);
  return cost !== null && state.crops[cost.crop] >= cost.amount;
}

export function buyUpgrade(
  state: GameState,
  id: UpgradeId,
  events: FieldEvent[] = [],
): boolean {
  if (!isBenchUpgradeUnlocked(state, id)) return false;
  const cost = getUpgradeCost(state, id);
  if (cost === null || state.crops[cost.crop] < cost.amount) return false;

  state.crops[cost.crop] -= cost.amount;
  state.upgrades[id] += 1;
  events.push({ kind: 'upgrade', id, level: state.upgrades[id] });
  return true;
}

export interface BulkBenchQuote {
  crop: CropId;
  count: number; // levels to buy (>= 1 unless maxed)
  totalCost: number;
  canAfford: boolean;
  maxed: boolean;
}

export function getBenchBulkQuote(
  state: GameState,
  id: UpgradeId,
  mode: BuyMode,
): BulkBenchQuote {
  const cfg = UPGRADES[id];
  const lvl = state.upgrades[id];
  const remaining = cfg.maxLevel - lvl;
  const baseCrop: CropId = cfg.costs[0]?.crop ?? 'wheat';
  if (remaining <= 0) {
    return { crop: baseCrop, count: 0, totalCost: 0, canAfford: false, maxed: true };
  }

  const unlocked = isBenchUpgradeUnlocked(state, id);
  const available = state.crops[baseCrop];

  if (mode === 'max') {
    let count = 0;
    let totalCost = 0;
    while (lvl + count < cfg.maxLevel) {
      const nextCost = cfg.costs[lvl + count].amount;
      if (totalCost + nextCost > available) break;
      totalCost += nextCost;
      count += 1;
    }
    if (count === 0) {
      return {
        crop: baseCrop,
        count: 1,
        totalCost: cfg.costs[lvl].amount,
        canAfford: false,
        maxed: false,
      };
    }
    return { crop: baseCrop, count, totalCost, canAfford: unlocked, maxed: false };
  }

  const targetCount = Math.min(remaining, mode === '5' ? 5 : 1);
  let totalCost = 0;
  for (let i = 0; i < targetCount; i++) {
    totalCost += cfg.costs[lvl + i].amount;
  }
  return {
    crop: baseCrop,
    count: targetCount,
    totalCost,
    canAfford: unlocked && available >= totalCost,
    maxed: false,
  };
}

export function buyUpgradeBulk(
  state: GameState,
  id: UpgradeId,
  mode: BuyMode,
  events: FieldEvent[] = [],
): number {
  const quote = getBenchBulkQuote(state, id, mode);
  if (!quote.canAfford || quote.count <= 0) return 0;

  let bought = 0;
  for (let i = 0; i < quote.count; i++) {
    if (!buyUpgrade(state, id, events)) break;
    bought += 1;
  }
  return bought;
}

export function getPrestigeUpgradeCost(state: GameState, id: PrestigeUpgradeId): number | null {
  const cfg = PRESTIGE_UPGRADES[id];
  const lvl = state.prestigeUpgrades[id];
  if (lvl >= cfg.maxLevel) return null;
  return cfg.costs[lvl] ?? null;
}

export function canBuyPrestigeUpgrade(state: GameState, id: PrestigeUpgradeId): boolean {
  if (!isPrestigeTierUnlocked(state, PRESTIGE_UPGRADES[id].tier)) return false;
  const cost = getPrestigeUpgradeCost(state, id);
  return cost !== null && state.amber >= cost;
}

export function buyPrestigeUpgrade(
  state: GameState,
  id: PrestigeUpgradeId,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): boolean {
  if (!isPrestigeTierUnlocked(state, PRESTIGE_UPGRADES[id].tier)) return false;
  const cost = getPrestigeUpgradeCost(state, id);
  if (cost === null || state.amber < cost) return false;

  state.amber -= cost;
  state.prestigeUpgrades[id] += 1;
  events.push({ kind: 'prestige_upgrade', id, level: state.prestigeUpgrades[id] });

  if (id === 'extra_plot') {
    const nextSet = getUnlockedSet(state.prestigeUpgrades.extra_plot);
    const newlyUnlocked: number[] = [];
    for (const plot of state.plots) {
      if (!plot.unlocked && nextSet.has(plot.index)) {
        const crop = rollWaveCrop(state.currentWave, rng);
        Object.assign(plot, createPlotForWave(plot.index, true, state.currentWave, crop, 0.7));
        newlyUnlocked.push(plot.index);
      }
    }
    if (newlyUnlocked.length > 0) {
      events.push({ kind: 'unlock_plots', indices: newlyUnlocked });
    }
  }

  return true;
}

export interface BulkPrestigeQuote {
  count: number;
  totalCost: number;
  canAfford: boolean;
  maxed: boolean;
}

export function getPrestigeBulkQuote(
  state: GameState,
  id: PrestigeUpgradeId,
  mode: BuyMode,
): BulkPrestigeQuote {
  const cfg = PRESTIGE_UPGRADES[id];
  const lvl = state.prestigeUpgrades[id];
  const remaining = cfg.maxLevel - lvl;
  if (remaining <= 0) {
    return { count: 0, totalCost: 0, canAfford: false, maxed: true };
  }

  const unlocked = isPrestigeTierUnlocked(state, cfg.tier);
  const available = state.amber;

  if (mode === 'max') {
    let count = 0;
    let totalCost = 0;
    while (lvl + count < cfg.maxLevel) {
      const nextCost = cfg.costs[lvl + count];
      if (totalCost + nextCost > available) break;
      totalCost += nextCost;
      count += 1;
    }
    if (count === 0) {
      return { count: 1, totalCost: cfg.costs[lvl], canAfford: false, maxed: false };
    }
    return { count, totalCost, canAfford: unlocked, maxed: false };
  }

  const targetCount = Math.min(remaining, mode === '5' ? 5 : 1);
  let totalCost = 0;
  for (let i = 0; i < targetCount; i++) {
    totalCost += cfg.costs[lvl + i];
  }
  return {
    count: targetCount,
    totalCost,
    canAfford: unlocked && available >= totalCost,
    maxed: false,
  };
}

export function buyPrestigeUpgradeBulk(
  state: GameState,
  id: PrestigeUpgradeId,
  mode: BuyMode,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): number {
  const quote = getPrestigeBulkQuote(state, id, mode);
  if (!quote.canAfford || quote.count <= 0) return 0;

  let bought = 0;
  for (let i = 0; i < quote.count; i++) {
    if (!buyPrestigeUpgrade(state, id, events, rng)) break;
    bought += 1;
  }
  return bought;
}

/**
 * Light offline natural growth upon returning to the game (no auto-harvesting):
 * Finishes stubble replants and grows crops naturally up to maturity so your field
 * greets you freshly bloomed and ready to reap!
 */
export function applyOfflineNaturalGrowth(
  state: GameState,
  elapsedSeconds: number,
  rng: () => number = Math.random,
): number {
  const clamped = Math.max(0, Math.min(3600, elapsedSeconds));
  if (clamped < 1) return 0;

  const baseSpeed = getNaturalGrowthSpeed(state);
  let newlyBloomed = 0;

  for (const plot of state.plots) {
    if (!plot.unlocked) continue;
    let remaining = clamped;

    if (plot.stage === 'stubble') {
      if (remaining >= plot.stubbleTimer) {
        remaining -= plot.stubbleTimer;
        const nextCrop = rollWaveCrop(state.currentWave, rng);
        const fresh = createPlotForWave(plot.index, true, state.currentWave, nextCrop, 0.04);
        Object.assign(plot, fresh);
      } else {
        plot.stubbleTimer -= remaining;
        remaining = 0;
      }
    }

    if (plot.wetness > 0) {
      plot.wetness = Math.max(0, plot.wetness - clamped * WETNESS_DECAY_PER_SECOND);
    }

    if (plot.stage === 'growing' && remaining > 0) {
      plot.growth = Math.min(plot.maxGrowth, plot.growth + remaining * baseSpeed);
      if (plot.growth >= plot.maxGrowth) {
        plot.stage = 'mature';
        plot.growth = plot.maxGrowth;
        const giantChance = getGiantChance(state);
        const isGiant = giantChance > 0 && rng() < giantChance;
        plot.giant = isGiant;
        if (isGiant) {
          plot.maxHp = Math.max(1, Math.round(plot.maxHp * GIANT_HP_MULTIPLIER));
          plot.hp = plot.maxHp;
        }
        newlyBloomed += 1;
      }
    }
  }

  return newlyBloomed;
}

export function recordBossVictory(
  state: GameState,
  bossId: BossId,
  events: FieldEvent[] = [],
): boolean {
  if (state.defeatedBosses.includes(bossId)) return false;
  state.defeatedBosses.push(bossId);
  events.push({ kind: 'boss_defeat', bossId });
  return true;
}

/**
 * Executes a Prestige reset:
 * - Awards pending Amber (already accumulating since Wave 1)
 * - Resets Run Level & XP to 1, Bench upgrades to 0, Crops to 0, Wave to 1
 * - Keeps Amber, Prestige upgrades (including permanent field plots!), and defeated Bosses
 */
export function performPrestige(
  state: GameState,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): number {
  if (!canPrestige(state)) return 0;
  const earned = getPendingAmber(state);
  if (earned <= 0) return 0;

  state.amber += earned;
  state.totalAmber += earned;
  state.prestigeCount += 1;

  state.currentWave = 1;
  state.maxWaveUnlocked = 1;
  state.waveProgress = 0;
  state.autoAdvanceWave = true;
  state.crops = { wheat: 0, apple: 0 };
  state.runCropsHarvested = { wheat: 0, apple: 0 };
  state.runLevel = 1;
  state.runXp = 0;
  state.harvestCombo = 0;
  state.harvestComboTimer = 0;
  state.lastReapedTile = null;
  state.bloomCombo = 0;
  state.bloomComboTimer = 0;

  for (const id of UPGRADE_ORDER) {
    state.upgrades[id] = 0;
  }

  state.plots = populateWavePlots(state, 1, rng, true);
  events.push({ kind: 'prestige', amberEarned: earned, prestigeCount: state.prestigeCount });
  return earned;
}

export function hasAnyUpgradeAffordable(state: GameState): boolean {
  return UPGRADE_ORDER.some((id) => canBuyUpgrade(state, id));
}

export function hasAnyPrestigeAction(state: GameState): boolean {
  if (!isPrestigeUnlocked(state)) return false;
  return (
    canPrestige(state) ||
    PRESTIGE_UPGRADE_ORDER.some((id) => canBuyPrestigeUpgrade(state, id))
  );
}

export function isBossChallengeRecommended(state: GameState): boolean {
  if (isBossDefeated(state, 'amber_marmot')) return false;
  return state.maxWaveUnlocked >= 4 || state.runLevel >= 5;
}

export function getUpgradeIds(): readonly UpgradeId[] {
  return UPGRADE_ORDER;
}
