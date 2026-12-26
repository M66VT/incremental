import {
  CROPS,
  GOODS,
  GRID_SIZE,
  MAX_WAVE,
  getMilestoneAtWave,
  getWaveStats,
  type WaveStats,
} from '../config';
import type { CropId, GameState, GoodId, TileState, VisualEvent } from '../types';
import {
  getAmberDropChance,
  getEffectiveWaveQuota,
  getGiantMultiplier,
  getGoldenMultiplier,
  getInitialGrowthBonus,
  getSeasonModifiers,
  getUnlockedTileCount,
  getWaveSkipChance,
  isWaveMechanicUnlocked,
} from './modifiers';
import {
  addCompanionXp,
  addPlayerXp,
  addSeasonXp,
  addSolarAmber,
  isFairCompleted,
  recordLifetimeResource,
} from './resources';
import { createWaveTiles } from './state';
import {
  getAstralCritChance,
  getBeeActionInterval,
  getChainScytheChance,
  getCritChance,
  getDoubleHarvestChance,
  getEffectiveClickZoneLevel,
  getGiantChance,
  getGoldenChance,
  getScythePower,
  getWaterPower,
  getYieldMultiplier,
  getZoneTargetIndices,
} from './stats';

/**
 * Advances growth on a growing unlocked tile, optionally emitting a `'water'` event
 * and transitioning to `'mature'` (with a `'mature'` event) once `growth >= maxGrowth`.
 */
export function growTile(
  tile: TileState,
  amount: number,
  events?: VisualEvent[],
  options?: { emitWater?: boolean; tag?: string },
): boolean {
  if (tile.locked || tile.stage !== 'growing') return false;
  tile.growth = Math.min(tile.maxGrowth, tile.growth + amount);
  if (events && options?.emitWater) {
    events.push(
      options.tag
        ? { kind: 'water', tileIndex: tile.index, amount, tag: options.tag }
        : { kind: 'water', tileIndex: tile.index, amount },
    );
  }
  if (tile.growth >= tile.maxGrowth) {
    tile.stage = 'mature';
    if (events) {
      events.push({ kind: 'mature', tileIndex: tile.index });
    }
    return true;
  }
  return false;
}

export function advanceWaveUnlockProgress(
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

    // Check if we crossed a wave milestone during the unlock (even if skipped over!)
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

function rollHitDamage(
  state: GameState,
  tile: TileState,
  baseDamage: number,
  isManual: boolean,
  eternalSap: boolean,
  waveStats: WaveStats,
  critDamageMult: number,
  rng: () => number,
): { damage: number; crit: boolean; astral: boolean } {
  // Wall Breaker bonus against Wall waves, Sanctuary 100, and Giant crops!
  const wallBreakerLvl = state.allRun.almanacLevels.wall_breaker;
  const wallMult =
    wallBreakerLvl > 0 && (tile.giant || waveStats.isWall || waveStats.isSanctuary)
      ? 1 + wallBreakerLvl * 0.1
      : 1;
  const effectiveBase = Math.max(0.01, Number((baseDamage * wallMult).toFixed(2)));

  const canCrit = isManual || eternalSap;
  const crit = canCrit && rng() < getCritChance(state);
  const astral = crit && rng() < getAstralCritChance(state);
  const damage = astral
    ? Number((effectiveBase * 5 * critDamageMult).toFixed(2))
    : crit
      ? Number((effectiveBase * 2.5 * critDamageMult).toFixed(2))
      : effectiveBase;

  return { damage, crit, astral };
}

function resolveWaveClear(
  state: GameState,
  cropId: CropId,
  waveStats: WaveStats,
  unlockedNow: number | null,
  events: VisualEvent[],
  rng: () => number,
): void {
  const abundant = waveStats.isAbundant;
  state.currentRun.totalWavesClearedThisRun += 1;
  const unlockedCount = getUnlockedTileCount(state.allRun);
  const bonusAmount = Math.max(
    1,
    Math.round(
      unlockedCount *
        waveStats.baseYield *
        (waveStats.isSanctuary ? 1.5 : abundant ? 0.55 : 0.3) *
        getYieldMultiplier(state, false, cropId),
    ),
  );
  state.currentRun.crops[cropId] += bonusAmount;
  recordLifetimeResource(state.allRun, cropId, bonusAmount, events);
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
    cropId,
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

function resolveTileHarvest(
  state: GameState,
  tile: TileState,
  isManual: boolean,
  waveStats: WaveStats,
  momentumMult: number,
  momentumHold: number,
  regrowChance: number,
  events: VisualEvent[],
  rng: () => number,
): void {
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

  // Parallel Solar Amber Crystallization (unlocked at Wave 13 or Fair 1!)
  const amberChance = getAmberDropChance(state, tile.giant || tile.golden);
  if (amberChance > 0 && rng() < amberChance) {
    addSolarAmber(state.allRun, 1);
    events.push({ kind: 'amber_drop', tileIndex: tile.index, amount: 1 });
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
  });

  // Spring signature mechanic: regrow chance sprouts harvested tile straight to 50% immediately!
  if (
    regrowChance > 0 &&
    !state.currentRun.tiles.every((t) => t.locked || t.stage === 'harvested') &&
    rng() < regrowChance
  ) {
    tile.stage = 'growing';
    tile.growth = tile.maxGrowth * 0.5;
    tile.hp = tile.maxHp;
    events.push({ kind: 'water', tileIndex: tile.index, amount: tile.growth, tag: 'regrow' });
  }

  // Check for full wave clear across all unlocked tiles
  const allHarvested = state.currentRun.tiles.every((t) => t.locked || t.stage === 'harvested');
  if (allHarvested) {
    resolveWaveClear(state, tile.cropId, waveStats, unlockedNow, events, rng);
  }
}

export function harvestTileInternal(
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
  const seasonMods = getSeasonModifiers(state.allRun);

  const { damage, crit, astral } = rollHitDamage(
    state,
    tile,
    baseDamage,
    isManual,
    eternalSap,
    waveStats,
    seasonMods.critDamageMult,
    rng,
  );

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
        growTile(pick, addG, events, { emitWater: true, tag: 'crit_ripen' });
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

  resolveTileHarvest(
    state,
    tile,
    isManual,
    waveStats,
    momentumMult,
    momentumHold,
    seasonMods.regrowChance,
    events,
    rng,
  );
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
      if (targetTile) {
        growTile(targetTile, water, events, { emitWater: true });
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

export function tickHelpers(
  state: GameState,
  dt: number,
  events: VisualEvent[],
  rng: () => number,
): void {
  const helpers = state.currentRun.helpers;
  if (helpers.length === 0) return;

  const beeInterval = getBeeActionInterval(state.allRun);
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
          growTile(target, water, events, { emitWater: true });
          addCompanionXp(state.allRun, 'bee_queen', 1);
        }
        if (target.stage === 'harvested') {
          helper.targetIndex = null;
        }
      }
    }
  }
}
