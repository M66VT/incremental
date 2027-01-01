import { describe, expect, it } from 'vitest';
import { BEE_ORDER, BOSS_ORDER } from '../../engine/config';
import { activateItem, createInitialState } from '../../engine/simulation';
import type { GameState } from '../../engine/types';
import { getStatTab, getStatTabs } from './statTabs';

function lateGame(): GameState {
  const state = createInitialState();
  state.defeatedBosses = [...BOSS_ORDER];
  for (const id of BEE_ORDER) state.bees[id] = { unlocked: true, deployed: true };
  for (const id of BOSS_ORDER) state.bossStars[id] = 1;
  state.totalCrops.apple = 10;
  state.currentWave = 9;
  state.maxWaveUnlocked = 9;
  state.upgrades.giant_chance = 1;
  state.prestigeUpgrades.prestige_giant = 2;
  state.prestigeUpgrades.prestige_combo = 1;
  return state;
}

describe('stat tabs', () => {
  it('hides the systems the player does not own yet', () => {
    const ids = getStatTabs(createInitialState()).map((t) => t.id);
    expect(ids).toEqual(['scythe', 'water', 'harvest', 'giant', 'wave', 'boss', 'record']);
    expect(getStatTabs(lateGame())).toHaveLength(15);
  });

  it.each([
    ['new game', createInitialState()],
    ['late game', lateGame()],
  ])('gives readable values and unique names (%s)', (_label, state) => {
    for (const { id } of getStatTabs(state)) {
      const { stats } = getStatTab(state, id);
      expect(stats.length).toBeGreaterThan(0);
      expect(new Set(stats.map((s) => s.label)).size).toBe(stats.length);
      const texts = stats.flatMap((s) => [s.value, s.max ?? '', ...(s.sources ?? []).map((l) => l.value)]);
      expect(texts.join(' ')).not.toMatch(/NaN|Infinity|undefined/);
    }
  });

  it('shows the strength won for good among the sources of the damage', () => {
    const state = lateGame();
    state.totalAmber = 1000;
    const labels = getStatTab(state, 'scythe').stats[0].sources?.map((s) => s.label);
    expect(labels).toEqual(expect.arrayContaining(['Aura d’Ambre', 'Trophées de Boss']));
  });

  it('breaks the giant chance down by source, active item included', () => {
    const state = lateGame();
    const giant = () => getStatTab(state, 'giant').stats[0];
    expect(giant().value).toBe('4,7 %');
    expect(giant().sources?.map((s) => s.value)).toEqual(['0,7 %', '4 %']);
    expect(giant().max).toBe('30,5 %');

    state.itemStock.giant_dew = 1;
    activateItem(state, 'giant_dew');
    expect(giant().value).toBe('29,7 %');
    expect(giant().boosted).toBe(true);
    expect(giant().sources).toHaveLength(3);
  });
});
