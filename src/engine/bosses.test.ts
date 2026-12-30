import { describe, expect, it } from 'vitest';
import {
  BOSSES,
  BOSS_ORDER,
  BOSS_READY_MARGIN,
  BOSS_SKILL_FACTOR,
  CROPS,
  CROP_ORDER,
  CROWN_MULTIPLIER,
  MAX_BOSS_STARS,
  MAX_WAVE,
  SHOP_UPGRADES,
  STAR_BONUS_PCT,
  UPGRADES,
  UPGRADE_ORDER,
  getBossFightSeconds,
  getBossMaxHp,
  getBossRegenPerSecond,
  getWaveBoss,
} from './config';
import {
  createInitialState,
  getWaveQuota,
  getActiveBossId,
  getBossOutlook,
  getBossRequiredDps,
  getBossStarCount,
  getEstimatedBossDps,
  getExpectedHarvestYield,
  getScreenLockBoss,
  getScytheDamage,
  getTrophyMultiplier,
  isBenchUpgradeUnlocked,
  isBossDefeated,
  isBossUnlocked,
  isShopUnlocked,
  recordBossStars,
  recordBossVictory,
} from './simulation';
import { stateAfter } from './testStates';
import type { FieldEvent } from './types';

describe('Boss table', () => {
  it('sets twenty-one Bosses along the road, each tougher than the last', () => {
    expect(BOSS_ORDER).toHaveLength(21);
    expect(Object.keys(BOSSES)).toHaveLength(BOSS_ORDER.length);
    for (const [i, id] of BOSS_ORDER.entries()) {
      expect(BOSSES[id]).toMatchObject({ id, order: i + 1 });
      expect(getWaveBoss(BOSSES[id].wave)).toBe(id);
      expect(getBossRegenPerSecond(id)).toBeGreaterThan(0);
      if (i === 0) continue;
      expect(BOSSES[id].wave).toBeGreaterThan(BOSSES[BOSS_ORDER[i - 1]].wave);
      expect(getBossMaxHp(id)).toBeGreaterThan(getBossMaxHp(BOSS_ORDER[i - 1]));
    }
    expect(BOSSES[BOSS_ORDER[BOSS_ORDER.length - 1]].wave).toBe(MAX_WAVE);
  });
});

describe('Boss order', () => {
  it('opens each Boss at its wave, once the previous one is beaten', () => {
    const state = createInitialState(() => 0.5);
    expect(isBossUnlocked(state, 'amber_marmot')).toBe(false);
    state.bestWave = BOSSES.amber_marmot.wave;
    expect(isBossUnlocked(state, 'amber_marmot')).toBe(true);
    state.bestWave = MAX_WAVE;
    expect(isBossUnlocked(state, 'orchard_boar')).toBe(false);
    expect(recordBossVictory(state, 'orchard_boar')).toBe(false);

    const events: FieldEvent[] = [];
    expect(recordBossVictory(state, 'amber_marmot', events)).toBe(true);
    expect(recordBossVictory(state, 'amber_marmot', events)).toBe(false);
    expect(events.filter((e) => e.kind === 'boss_defeat')).toHaveLength(1);
    expect(getActiveBossId(state)).toBe('barn_ram');
    expect(isBossUnlocked(state, 'barn_ram')).toBe(true);
    expect(isBossUnlocked(state, 'orchard_boar')).toBe(false);
  });

  it('opens the next wave at once when the Boss falls with the quota met', () => {
    const met = createInitialState();
    met.currentWave = met.maxWaveUnlocked = met.bestWave = BOSSES.amber_marmot.wave;
    met.waveProgress = getWaveQuota(met, met.maxWaveUnlocked);
    recordBossVictory(met, 'amber_marmot', [], () => 0.5);
    expect(met).toMatchObject({ maxWaveUnlocked: 4, currentWave: 4, waveProgress: 0 });

    const early = createInitialState();
    early.currentWave = early.maxWaveUnlocked = early.bestWave = BOSSES.amber_marmot.wave;
    early.waveProgress = 1;
    recordBossVictory(early, 'amber_marmot', [], () => 0.5);
    expect(early).toMatchObject({ maxWaveUnlocked: 3, waveProgress: 1 });
  });

  it('keeps a Boss open after a Prestige, thanks to the record', () => {
    const state = stateAfter('bramble_hedgehog');
    state.bestWave = BOSSES.pond_toad.wave;
    state.maxWaveUnlocked = 1;
    expect(isBossUnlocked(state, 'pond_toad')).toBe(true);
    expect(isBossUnlocked(state, 'amber_marmot')).toBe(true); // Can be fought again for its stars
  });

  it('names the Boss that locks a menu screen', () => {
    const state = createInitialState();
    expect(getScreenLockBoss(state, 'stats')).toBeNull();
    for (const [screen, boss] of [
      ['shop', 'amber_marmot'],
      ['barn', 'barn_ram'],
      ['hive', 'golden_crow'],
      ['mill', 'granary_rat_king'],
      ['prestige', 'bramble_hedgehog'],
      ['market', 'merchant_badger'],
      ['plan', 'cursed_scarecrow'],
    ] as const) {
      expect(getScreenLockBoss(state, screen)).toBe(boss);
      expect(getScreenLockBoss(stateAfter(boss), screen)).toBeNull();
    }
  });
});

describe('Boss outlook', () => {
  it('requires enough damage to outpace regeneration within the timer', () => {
    for (const id of BOSS_ORDER) {
      const expected = getBossMaxHp(id) / getBossFightSeconds(id) + getBossRegenPerSecond(id);
      expect(getBossRequiredDps(id) / expected).toBeCloseTo(1, 6);
    }
  });

  it('goes from outmatched to tight to ready as damage grows', () => {
    const state = createInitialState();
    const seen = new Set<string>();
    for (let level = 0; level <= UPGRADES.scythe_damage.maxLevel; level++) {
      state.upgrades.scythe_damage = level;
      const outlook = getBossOutlook(state, 'orchard_boar');
      seen.add(outlook);
      const share = getEstimatedBossDps(state) / getBossRequiredDps('orchard_boar');
      expect(outlook).toBe(share >= BOSS_READY_MARGIN ? 'ready' : share * BOSS_SKILL_FACTOR >= 1 ? 'tight' : 'outmatched');
    }
    expect([...seen]).toEqual(['outmatched', 'tight', 'ready']);
  });

  // Before the first Prestige nothing else makes the player stronger: a wall here ends the game
  it.each(BOSS_ORDER.slice(0, BOSSES.bramble_hedgehog.order))(
    'lets %s fall with what is on sale at its wave',
    (boss) => {
      const { wave, order } = BOSSES[boss];
      const state = order > 1 ? stateAfter(BOSS_ORDER[order - 2]) : stateAfter();
      state.runLevel = 100;
      const known = CROP_ORDER.filter((c) => c === 'wheat' || CROPS[c].startWave - 2 <= wave);
      for (const crop of known) state.totalCrops[crop] = 1;
      for (const id of UPGRADE_ORDER) {
        if (!isBenchUpgradeUnlocked(state, id)) continue;
        const { costs } = UPGRADES[id];
        const wall = costs.findIndex((cost) => !known.includes(cost.crop));
        state.upgrades[id] = wall < 0 ? costs.length : wall;
      }
      if (isShopUnlocked(state)) {
        state.shopUpgrades.shop_damage = Math.floor(SHOP_UPGRADES.shop_damage.maxLevel / 2);
      }
      expect(getBossOutlook(state, boss)).not.toBe('outmatched');
    },
  );
});

describe('Trophies', () => {
  it('keeps the best rank only, for beaten Bosses only', () => {
    const state = stateAfter('amber_marmot');
    const events: FieldEvent[] = [];
    expect(recordBossStars(state, 'orchard_boar', 3, events)).toBe(false);
    expect(recordBossStars(state, 'amber_marmot', 2, events)).toBe(true);
    expect(recordBossStars(state, 'amber_marmot', 1, events)).toBe(false);
    expect(recordBossStars(state, 'amber_marmot', 2, events)).toBe(false);
    expect(recordBossStars(state, 'amber_marmot', 99, events)).toBe(true);
    expect(state.bossStars).toEqual({ amber_marmot: MAX_BOSS_STARS });
    expect(events.filter((e) => e.kind === 'boss_stars')).toHaveLength(2);
  });

  it('adds stars to damage and harvest, then doubles all with the Crown', () => {
    const state = stateAfter('frost_bear');
    state.upgrades.scythe_damage = 30;
    const damage = getScytheDamage(state);
    const harvest = getExpectedHarvestYield(state, 'wheat');
    for (const id of state.defeatedBosses) recordBossStars(state, id, MAX_BOSS_STARS);
    const stars = MAX_BOSS_STARS * (BOSS_ORDER.length - 1);
    expect(getBossStarCount(state)).toBe(stars);
    const starred = 1 + (stars * STAR_BONUS_PCT) / 100;
    expect(getTrophyMultiplier(state)).toBeCloseTo(starred, 6);

    state.bestWave = MAX_WAVE;
    expect(recordBossVictory(state, 'amber_dragon')).toBe(true);
    expect(isBossDefeated(state, 'amber_dragon')).toBe(true);
    expect(getTrophyMultiplier(state)).toBeCloseTo(starred * CROWN_MULTIPLIER, 6);
    expect(getScytheDamage(state) / damage).toBeCloseTo(starred * CROWN_MULTIPLIER, 1);
    expect(getExpectedHarvestYield(state, 'wheat') / harvest).toBeCloseTo(starred * CROWN_MULTIPLIER, 6);
  });
});
