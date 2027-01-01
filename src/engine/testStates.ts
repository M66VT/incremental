/** States and dice shared by the engine tests. Never imported by the game. */
import { BENCH_FAMILIES, BOSS_ORDER, BOSSES, CROP_ORDER, PLOT_COUNT, UPGRADES } from './config';
import { createInitialState, recordBossVictory } from './simulation';
import { openNewPlots } from './simulation/state';
import type { BossId, CropId, GameState } from './types';

/** Repeatable dice (LCG). */
export function createRng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Beats every Boss up to this one, as the player would. */
export function beatBosses(state: GameState, last: BossId): GameState {
  for (const id of BOSS_ORDER.slice(0, BOSS_ORDER.indexOf(last) + 1)) {
    state.bestWave = Math.max(state.bestWave, BOSSES[id].wave);
    recordBossVictory(state, id);
  }
  return state;
}

/** A new game in which every Boss up to this one is beaten. */
export function stateAfter(last?: BossId): GameState {
  const state = createInitialState(() => 0.5);
  return last ? beatBosses(state, last) : state;
}

/** Buys every Scythe level of the Bench, whatever the crop. */
export function sharpenScythe(state: GameState): void {
  for (const id of BENCH_FAMILIES.scythe_damage) state.upgrades[id] = UPGRADES[id].maxLevel;
}

/** Opens this many more plots, as if they had been bought at the Barn. */
export function openBarnPlots(state: GameState, count: number): GameState {
  state.barnUpgrades.barn_plot += count;
  openNewPlots(state, [], () => 0.5);
  return state;
}

export function cropCounts(amounts: Partial<Record<CropId, number>>): Record<CropId, number> {
  return Object.fromEntries(CROP_ORDER.map((id) => [id, amounts[id] ?? 0])) as Record<CropId, number>;
}

export function openPlots(state: GameState): number[] {
  return state.plots.filter((p) => p.unlocked).map((p) => p.index);
}

/** Opens every plot and makes the whole field ripe, with this much HP. */
export function ripenAll(state: GameState, hp: number): void {
  for (let i = 0; i < PLOT_COUNT; i++) {
    Object.assign(state.plots[i], { unlocked: true, stage: 'mature', hp, maxHp: hp });
  }
}

/** Makes this plot ready to fall at the next hit. */
export function ripen(state: GameState, index: number): void {
  Object.assign(state.plots[index], { stage: 'mature', hp: 0.1, giant: false, golden: false });
}

/** Paths of the numbers of a state that are not finite, or negative where that makes no sense. */
export function brokenNumbers(value: unknown, path = 'state'): string[] {
  if (typeof value === 'number') {
    const signed = /\.(v?[xy])$/.test(path); // A Butterfly flies in and out of the frame
    return Number.isFinite(value) && (signed || value >= 0) ? [] : [`${path}=${value}`];
  }
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, child]) => brokenNumbers(child, `${path}.${key}`));
}
