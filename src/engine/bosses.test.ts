import { describe, expect, it } from 'vitest';
import { BOSS_ORDER, BOSSES, UPGRADES } from './config';
import {
  createInitialState,
  getBossOutlook,
  getBossRequiredDps,
  getEstimatedBossDps,
  getScreenLockBoss,
} from './simulation';

describe('Boss outlook', () => {
  it('requires enough damage to outpace regeneration within the timer', () => {
    for (const id of BOSS_ORDER) {
      const { maxHp, durationSeconds, regenPerSecond } = BOSSES[id];
      expect(getBossRequiredDps(id)).toBeCloseTo(maxHp / durationSeconds + regenPerSecond, 1);
    }
  });

  it('goes from outmatched to tight to ready as scythe damage grows', () => {
    const state = createInitialState();
    const seen = new Set<string>();
    let previous = 0;
    const rank = { outmatched: 0, tight: 1, ready: 2 };
    for (let level = 0; level <= UPGRADES.scythe_damage.maxLevel; level++) {
      state.upgrades.scythe_damage = level;
      const outlook = getBossOutlook(state, 'orchard_boar');
      expect(rank[outlook]).toBeGreaterThanOrEqual(previous);
      previous = rank[outlook];
      seen.add(outlook);
      expect(outlook === 'ready').toBe(
        getEstimatedBossDps(state) >= getBossRequiredDps('orchard_boar'),
      );
    }
    expect([...seen]).toEqual(['outmatched', 'tight', 'ready']);
  });

  it('does not call a boss ready just because the wave is reached', () => {
    const state = createInitialState();
    state.maxWaveUnlocked = 10;
    expect(getBossOutlook(state, 'amber_marmot')).toBe('outmatched');
  });
});

describe('menu screens locked behind a Boss', () => {
  it('names the Boss to beat until it is defeated', () => {
    const state = createInitialState();
    expect(getScreenLockBoss(state, 'shop')).toBe('amber_marmot');
    expect(getScreenLockBoss(state, 'mill')).toBe('granary_rat_king');
    expect(getScreenLockBoss(state, 'stats')).toBeNull();

    state.defeatedBosses = ['amber_marmot'];
    expect(getScreenLockBoss(state, 'shop')).toBeNull();
    expect(getScreenLockBoss(state, 'prestige')).toBe('orchard_boar');
  });
});
