import { describe, expect, it } from 'vitest';
import { BOSS_ORDER } from '../../engine/config';
import { activateItem, createInitialState } from '../../engine/simulation';
import type { GameState } from '../../engine/types';
import { getStatTab, getStatTabs } from './statTabs';

function lateGame(): GameState {
  const state = createInitialState();
  state.defeatedBosses = [...BOSS_ORDER];
  state.bees.reaper = { unlocked: true, level: 7, xp: 3, deployed: true };
  state.totalCrops.apple = 10;
  state.currentWave = 9;
  state.maxWaveUnlocked = 9;
  state.upgrades.giant_chance = 4;
  state.prestigeUpgrades.prestige_giant = 2;
  state.prestigeUpgrades.prestige_combo = 1;
  return state;
}

describe('stat tabs', () => {
  it('hides the systems the player does not own yet', () => {
    const ids = getStatTabs(createInitialState()).map((t) => t.id);
    expect(ids).toEqual(['scythe', 'water', 'harvest', 'giant', 'wave', 'record']);
    expect(getStatTabs(lateGame())).toHaveLength(11);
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

  it('breaks the giant chance down by source, active item included', () => {
    const state = lateGame();
    const giant = () => getStatTab(state, 'giant').stats[0];
    expect(giant().value).toBe('5 %');
    expect(giant().sources?.map((s) => s.value)).toEqual(['1 %', '4 %']);
    expect(giant().max).toBe('30 %');

    state.itemStock.giant_dew = 1;
    activateItem(state, 'giant_dew');
    expect(giant().value).toBe('30 %');
    expect(giant().boosted).toBe(true);
    expect(giant().sources).toHaveLength(3);
  });
});
