import {
  BASE_PLOT_GROWTH_SECONDS,
  BASE_PLOT_HP,
  BLOOM_COMBO_WINDOW_SECONDS,
  FIELD_TIERS,
  GRID_SIZE,
  HARVEST_COMBO_WINDOW_SECONDS,
  PLOT_COUNT,
  SAVE_VERSION,
  STUBBLE_DURATION_SECONDS,
  UPGRADE_ORDER,
  UPGRADES,
  WETNESS_DECAY_PER_SECOND,
} from './config';
import type { FieldEvent, GameState, PlotState, PlotVariant, UpgradeId } from './types';

export function getUnlockedSet(fieldLevel: number): Set<number> {
  const clamped = Math.max(0, Math.min(FIELD_TIERS.length - 1, Math.floor(fieldLevel)));
  return new Set(FIELD_TIERS[clamped]);
}

export function getScytheDamage(state: GameState): number {
  const lvl = state.upgrades.scythe;
  return Math.round(10 * Math.pow(1.28, lvl) + lvl * 2);
}

export function getCritChance(state: GameState): number {
  return Math.min(0.45, 0.1 + state.upgrades.scythe * 0.022);
}

export function getScytheSweepRadiusPx(state: GameState, tileSize: number): number {
  const lvl = state.upgrades.scythe;
  // Smoothly feels wider as you sharpen the blade!
  const factor = lvl >= 8 ? 0.68 : lvl >= 4 ? 0.56 : 0.44;
  return tileSize * factor;
}

export function getWaterSurge(state: GameState): number {
  const lvl = state.upgrades.watering;
  return 1.35 * (1 + lvl * 0.22);
}

export function getWetGrowthMultiplier(state: GameState): number {
  return 2.4 + state.upgrades.watering * 0.16;
}

export function getBloomSplashFraction(state: GameState): number {
  return Math.min(0.65, 0.22 + state.upgrades.watering * 0.03);
}

export function getNaturalGrowthSpeed(state: GameState): number {
  return 1 + state.upgrades.soil * 0.15;
}

export function getBaseHarvestYield(state: GameState): number {
  return 1 + state.upgrades.soil * 0.35;
}

export function getSpecialVariantChances(state: GameState): { giant: number; golden: number } {
  const soil = state.upgrades.soil;
  return {
    giant: Math.min(0.24, 0.05 + soil * 0.012),
    golden: Math.min(0.22, 0.04 + soil * 0.011),
  };
}

export function getComboYieldMultiplier(combo: number): number {
  if (combo <= 1) return 1;
  return 1 + Math.min(1.0, (combo - 1) * 0.08);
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

function rollPlotVariant(state: GameState, rng: () => number): PlotVariant {
  const { giant, golden } = getSpecialVariantChances(state);
  const r = rng();
  if (r < golden) return 'golden';
  if (r < golden + giant) return 'giant';
  return 'normal';
}

function createFreshPlot(
  index: number,
  unlocked: boolean,
  variant: PlotVariant,
  initialGrowthFrac: number,
): PlotState {
  const hpMult = variant === 'giant' ? 2.2 : variant === 'golden' ? 1.4 : 1;
  const maxHp = Math.round(BASE_PLOT_HP * hpMult);
  const maxGrowth = BASE_PLOT_GROWTH_SECONDS * (variant === 'giant' ? 1.15 : 1);
  const growth = unlocked ? Math.min(maxGrowth, maxGrowth * initialGrowthFrac) : 0;
  const isMature = unlocked && growth >= maxGrowth;
  return {
    index,
    unlocked,
    stage: isMature ? 'mature' : 'growing',
    growth,
    maxGrowth,
    wetness: 0,
    hp: maxHp,
    maxHp,
    variant,
    stubbleTimer: 0,
  };
}

export function createInitialState(rng: () => number = Math.random): GameState {
  const upgrades: Record<UpgradeId, number> = {
    scythe: 0,
    watering: 0,
    soil: 0,
    field: 0,
  };

  const state: GameState = {
    version: SAVE_VERSION,
    wheat: 0,
    totalWheat: 0,
    totalReaped: 0,
    bestCombo: 0,
    harvestCombo: 0,
    harvestComboTimer: 0,
    bloomCombo: 0,
    bloomComboTimer: 0,
    upgrades,
    plots: [],
    settings: {
      soundEnabled: true,
      reducedMotion: false,
    },
  };

  const unlockedSet = getUnlockedSet(0);
  // Start with a lively mix: 4 ready-to-reap golden plots + 5 growing sprouts so the player
  // can IMMEDIATELY feel both scythe reaping AND watering/blooming on second 0!
  const starterMature = new Set([6, 8, 12, 17]);
  for (let i = 0; i < PLOT_COUNT; i++) {
    const unlocked = unlockedSet.has(i);
    const variant: PlotVariant = i === 12 ? 'golden' : 'normal';
    const frac = !unlocked ? 0 : starterMature.has(i) ? 1 : 0.25 + rng() * 0.45;
    state.plots.push(createFreshPlot(i, unlocked, variant, frac));
  }

  return state;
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
    state.bloomCombo += 1;
    state.bloomComboTimer = BLOOM_COMBO_WINDOW_SECONDS;

    // Domino Bloom Splash: blooming under water (or wet soil) splashes moisture & growth to neighbors!
    const splashedNeighbors: number[] = [];
    if ((fromPlayerWater || plot.wetness > 0.25) && splashDepth < 2) {
      const splashFrac = getBloomSplashFraction(state);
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
      variant: plot.variant,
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

  advanceGrowth(state, plot, getWaterSurge(state), true, events, rng, 0);

  // Subtle wet mist to orthogonal growing neighbors at Arrosoir lvl 2+
  if (state.upgrades.watering >= 2) {
    const mistPower = getWaterSurge(state) * (0.2 + Math.min(0.35, state.upgrades.watering * 0.025));
    for (const nIdx of getOrthogonalNeighbors(tileIndex)) {
      const neighbor = state.plots[nIdx];
      if (!neighbor || !neighbor.unlocked || neighbor.stage !== 'growing') continue;
      neighbor.wetness = Math.min(1, neighbor.wetness + 0.45);
      events.push({
        kind: 'water',
        tileIndex: nIdx,
        splash: true,
        combo: state.bloomCombo,
      });
      advanceGrowth(state, neighbor, mistPower, false, events, rng, 1);
    }
  }

  return true;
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

  const baseDmg = getScytheDamage(state);
  const crit = rng() < getCritChance(state);
  const damage = Math.round(crit ? baseDmg * 2.2 : baseDmg);

  plot.hp = Math.max(0, plot.hp - damage);
  const hpRatio = plot.maxHp > 0 ? plot.hp / plot.maxHp : 0;

  events.push({
    kind: 'hit',
    tileIndex,
    damage,
    crit,
    dx: ndx,
    dy: ndy,
    hpRatio,
    combo: Math.max(1, state.harvestCombo),
  });

  if (plot.hp <= 0) {
    state.harvestCombo += 1;
    state.harvestComboTimer = HARVEST_COMBO_WINDOW_SECONDS;
    if (state.harvestCombo > state.bestCombo) {
      state.bestCombo = state.harvestCombo;
    }

    const variantMult = plot.variant === 'golden' ? 5 : plot.variant === 'giant' ? 4 : 1;
    const comboMult = getComboYieldMultiplier(state.harvestCombo);
    const rawAmount = getBaseHarvestYield(state) * variantMult * comboMult;
    const whole = Math.floor(rawAmount);
    const frac = rawAmount - whole;
    const amount = Math.max(1, whole + (frac > 0 && rng() < frac ? 1 : 0));

    state.wheat += amount;
    state.totalWheat += amount;
    state.totalReaped += 1;

    plot.stage = 'stubble';
    plot.stubbleTimer = STUBBLE_DURATION_SECONDS;

    events.push({
      kind: 'reap',
      tileIndex,
      amount,
      variant: plot.variant,
      crit,
      dx: ndx,
      dy: ndy,
      combo: state.harvestCombo,
    });
  }

  return true;
}

/**
 * Unified 1-thumb interaction:
 * - On a growing plot -> waters & triggers bloom splashes.
 * - On a mature plot -> strikes with scythe along thumb velocity vector (dx, dy).
 */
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
    }
  }
  if (state.bloomComboTimer > 0) {
    state.bloomComboTimer = Math.max(0, state.bloomComboTimer - dt);
    if (state.bloomComboTimer <= 0) {
      state.bloomCombo = 0;
    }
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
        const variant = rollPlotVariant(state, rng);
        const fresh = createFreshPlot(plot.index, true, variant, 0.04);
        fresh.wetness = plot.wetness * 0.6;
        Object.assign(plot, fresh);
        events.push({ kind: 'replant', tileIndex: plot.index });
      }
      continue;
    }

    if (plot.stage === 'growing') {
      const mult = 1 + plot.wetness * (wetMult - 1);
      advanceGrowth(state, plot, dt * baseSpeed * mult, false, events, rng, 0);
    }
  }

  return events;
}

export function getUpgradeCost(state: GameState, id: UpgradeId): number | null {
  const cfg = UPGRADES[id];
  const lvl = state.upgrades[id];
  if (lvl >= cfg.maxLevel) return null;
  return cfg.costs[lvl] ?? null;
}

export function canBuyUpgrade(state: GameState, id: UpgradeId): boolean {
  const cost = getUpgradeCost(state, id);
  return cost !== null && state.wheat >= cost;
}

export function buyUpgrade(
  state: GameState,
  id: UpgradeId,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): boolean {
  const cost = getUpgradeCost(state, id);
  if (cost === null || state.wheat < cost) return false;

  state.wheat -= cost;
  state.upgrades[id] += 1;
  const newLevel = state.upgrades[id];
  events.push({ kind: 'upgrade', id, level: newLevel });

  if (id === 'field') {
    const unlockedSet = getUnlockedSet(newLevel);
    const newlyUnlocked: number[] = [];
    for (const plot of state.plots) {
      if (!plot.unlocked && unlockedSet.has(plot.index)) {
        const variant = rollPlotVariant(state, rng);
        Object.assign(plot, createFreshPlot(plot.index, true, variant, 0.55));
        newlyUnlocked.push(plot.index);
      }
    }
    if (newlyUnlocked.length > 0) {
      events.push({ kind: 'unlock_plots', indices: newlyUnlocked });
    }
  }

  return true;
}

export function getUpgradeIds(): readonly UpgradeId[] {
  return UPGRADE_ORDER;
}
