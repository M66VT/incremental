import { describe, expect, it } from 'vitest';
import {
  BARN_UPGRADES,
  BARN_UPGRADE_ORDER,
  BEE_ORDER,
  BEE_UPGRADES,
  BEE_UPGRADE_ORDER,
  BOSS_ORDER,
  MAX_BOSS_STARS,
  MAX_WAVE,
  MILL_GOOD_ORDER,
  MILL_UPGRADES,
  MILL_UPGRADE_ORDER,
  PLOT_COUNT,
  PRESTIGE_UPGRADES,
  PRESTIGE_UPGRADE_ORDER,
  SHOP_UPGRADES,
  SHOP_UPGRADE_ORDER,
  TALENT_ORDER,
  UPGRADES,
  UPGRADE_ORDER,
  getWaveConfig,
} from './config';
import { formatNumber } from './format';
import { deserializeState, serializeState } from './save';
import {
  activateItem,
  buyAllUpgrades,
  buyBarnUpgrade,
  buyBeeUpgradeBulk,
  buyMillUpgradeBulk,
  buyPrestigeUpgradeBulk,
  buyShopUpgradeBulk,
  catchButterfly,
  claimPearls,
  createInitialState,
  getActiveBossId,
  getBlockingBoss,
  getPendingAmber,
  getScytheDamage,
  getUnlockedPlotCount,
  goToWave,
  interactPlot,
  isBossDefeated,
  learnTalent,
  performPrestige,
  recordBossStars,
  recordBossVictory,
  sellAllCrops,
  simulateOfflineProgress,
  stepSimulation,
  strikePlot,
  toggleGoldenPlot,
  toggleMillRecipe,
} from './simulation';
import { brokenNumbers, createRng, openPlots, stateAfter } from './testStates';
import type { FieldEvent, GameState } from './types';

/** Everything bought, on the last wave, with a whole field. */
function endGame(): GameState {
  const state = stateAfter('amber_dragon');
  for (const id of UPGRADE_ORDER) state.upgrades[id] = UPGRADES[id].maxLevel;
  for (const id of PRESTIGE_UPGRADE_ORDER) state.prestigeUpgrades[id] = PRESTIGE_UPGRADES[id].maxLevel;
  for (const id of SHOP_UPGRADE_ORDER) state.shopUpgrades[id] = SHOP_UPGRADES[id].maxLevel;
  for (const id of BEE_UPGRADE_ORDER) state.beeUpgrades[id] = BEE_UPGRADES[id].maxLevel;
  for (const id of MILL_UPGRADE_ORDER) state.millUpgrades[id] = MILL_UPGRADES[id].maxLevel;
  for (const id of BARN_UPGRADE_ORDER) state.barnUpgrades[id] = BARN_UPGRADES[id].maxLevel;
  for (const id of BOSS_ORDER) recordBossStars(state, id, MAX_BOSS_STARS);
  for (const id of BEE_ORDER) state.bees[id] = { unlocked: true, deployed: true };
  for (const id of MILL_GOOD_ORDER) state.millActive[id] = true;
  state.totalAmber = 1e20;
  state.maxWaveUnlocked = state.bestWave = MAX_WAVE;
  goToWave(state, MAX_WAVE);
  return state;
}

describe('Numbers of the last waves', () => {
  it('always go down when hit, however large', () => {
    const state = endGame();
    const { baseHp } = getWaveConfig(MAX_WAVE);
    expect(getUnlockedPlotCount(state)).toBe(PLOT_COUNT);
    const plot = state.plots[12];
    Object.assign(plot, { stage: 'mature', hp: baseHp, maxHp: baseHp });
    let hits = 0;
    while (plot.stage === 'mature' && hits < 1e5) {
      const before = plot.hp;
      strikePlot(state, 12, 1, 0, [], () => 0.99);
      if (plot.stage === 'mature') expect(plot.hp).toBeLessThan(before);
      hits += 1;
    }
    expect(plot.stage).toBe('stubble');
    expect(hits).toBeGreaterThanOrEqual(Math.floor(baseHp / (getScytheDamage(state) * 2)));
  });

  it('stay finite and readable through a night, a save and a Prestige', () => {
    const state = endGame();
    simulateOfflineProgress(state, 3600, createRng(1));
    expect(state.totalReaped).toBeGreaterThan(0);
    expect(brokenNumbers(state)).toEqual([]);
    const loaded = deserializeState(serializeState(state))!;
    expect(loaded.crops).toEqual(state.crops);
    expect(loaded.totalAmber).toBe(state.totalAmber);
    for (const value of [...Object.values(state.crops), getScytheDamage(state), getPendingAmber(state)]) {
      expect(formatNumber(value)).toMatch(/^(\d{1,3}(,\d{1,2})?[a-z]+|\d[\d\u202f]*)$/);
    }
    expect(performPrestige(state)).toBeGreaterThan(0);
    expect(brokenNumbers(state)).toEqual([]);
  });

  it('are quick to simulate with the whole field', () => {
    const state = endGame();
    const start = performance.now();
    for (let i = 0; i < 10_000; i++) stepSimulation(state, 1 / 60);
    // About 0.1 s here: the limit only catches a change of order of magnitude
    expect(performance.now() - start).toBeLessThan(2000);
  });
});

describe('Random play', () => {
  /** Plays anything that the screens allow, Bosses falling now and then. */
  function playRandomly(seed: number, turns: number): GameState {
    const rng = createRng(seed);
    const pick = <T,>(list: readonly T[]): T => list[Math.floor(rng() * list.length)];
    const state = createInitialState(rng);
    const modes = ['1', '5', 'max'] as const;
    const events: FieldEvent[] = [];
    const actions: (() => void)[] = [
      () => void buyAllUpgrades(state, events),
      () => void buyPrestigeUpgradeBulk(state, pick(PRESTIGE_UPGRADE_ORDER), pick(modes), events),
      () => void buyBarnUpgrade(state, pick(BARN_UPGRADE_ORDER), events, rng),
      () => void buyShopUpgradeBulk(state, pick(SHOP_UPGRADE_ORDER), pick(modes), events),
      () => void buyBeeUpgradeBulk(state, pick(BEE_UPGRADE_ORDER), pick(modes), events),
      () => void buyMillUpgradeBulk(state, pick(MILL_UPGRADE_ORDER), pick(modes), events),
      () => void claimPearls(state, events, rng),
      () => void learnTalent(state, pick(TALENT_ORDER), events),
      () => void (rng() < 0.2 && sellAllCrops(state, events)),
      () => void toggleMillRecipe(state, pick(MILL_GOOD_ORDER)),
      () => void activateItem(state, pick(['wide_scythe', 'giant_dew', 'royal_nectar']), events),
      () => void (state.butterflies[0] && catchButterfly(state, state.butterflies[0], events)),
      () => void toggleGoldenPlot(state, pick(openPlots(state))),
      () => void (rng() < 0.05 && performPrestige(state, events, rng)),
      () => void goToWave(state, state.maxWaveUnlocked - Math.floor(rng() * 3), rng),
      () => void simulateOfflineProgress(state, rng() * 300, rng),
      () => {
        if (!getBlockingBoss(state)) return;
        const boss = getActiveBossId(state);
        if (recordBossVictory(state, boss, events)) recordBossStars(state, boss, 1 + Math.floor(rng() * 3), events);
      },
    ];
    for (let turn = 0; turn < turns; turn++) {
      if (rng() < 0.3) pick(actions)();
      for (const index of openPlots(state)) interactPlot(state, index, 1, 0, events, rng);
      stepSimulation(state, 0.25, events, rng);
      events.length = 0;
      expect(state.currentWave).toBeLessThanOrEqual(state.maxWaveUnlocked);
      expect(state.maxWaveUnlocked).toBeLessThanOrEqual(state.bestWave);
      expect(openPlots(state)).toHaveLength(getUnlockedPlotCount(state));
      if (turn % 200 === 0) expect(brokenNumbers(state)).toEqual([]);
    }
    return state;
  }

  it.each([1, 2, 3, 4])('never breaks a number nor stops the road (seed %i)', (seed) => {
    const state = playRandomly(seed, 8000);
    expect(state.bestWave).toBeGreaterThan(5);
    expect(isBossDefeated(state, 'amber_marmot')).toBe(true);
    const loaded = deserializeState(serializeState(state))!;
    expect(loaded.crops).toEqual(state.crops);
    expect(loaded.upgrades).toEqual(state.upgrades);
    expect(openPlots(loaded)).toEqual(openPlots(state));
  });
});

describe('Engine modules', () => {
  const sources = import.meta.glob<string>('./**/*.ts', { query: '?raw', import: 'default', eager: true });
  const files = Object.keys(sources).filter((path) => !/\.test\.ts$|testStates/.test(path));

  function importsOf(path: string): string[] {
    const folder = path.split('/').slice(0, -1);
    return [...sources[path].matchAll(/^(?:import|export)\s(?!type\b)[^;]*?from '([^']+)'/gm)].map(([, target]) => {
      const parts = [...folder];
      for (const step of target.split('/')) {
        if (step === '..') parts.pop();
        else if (step !== '.') parts.push(step);
      }
      return `${parts.join('/')}.ts`;
    });
  }

  it('import nothing from outside the engine', () => {
    expect(files.length).toBeGreaterThan(15);
    for (const path of files) {
      for (const target of importsOf(path)) expect(files, `${path} -> ${target}`).toContain(target);
    }
  });

  it('have no import cycle', () => {
    const done = new Set<string>();
    const visit = (path: string, trail: string[]) => {
      expect(trail, [...trail, path].join(' -> ')).not.toContain(path);
      if (done.has(path)) return;
      for (const target of importsOf(path)) visit(target, [...trail, path]);
      done.add(path);
    };
    for (const path of files) visit(path, []);
  });
});
