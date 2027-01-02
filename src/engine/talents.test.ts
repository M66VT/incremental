import { describe, expect, it } from 'vitest';
import {
  CLOVER_PIECES,
  MILL_UPGRADES,
  SHOP_UPGRADES,
  TALENT_BRANCH_ORDER,
  TALENT_CHANCE_BY_SHOP_LEVEL,
  TALENT_CHANCE_MAX,
  TALENT_COLS,
  TALENT_ORDER,
  TALENT_ROW_POINTS,
  TALENT_ROWS,
  TALENTS,
  VILLAGE_MAX_LEVEL,
} from './config';
import { deserializeState, serializeState } from './save';
import {
  canBuyShopUpgrade,
  canLearnTalent,
  claimPearls,
  getBranchPoints,
  getHarvestBonusPct,
  getMaxPearlCharges,
  getNextTalentRow,
  getScytheDamage,
  getTalentChance,
  hasAnyTalentAction,
  isTalentOpen,
  learnTalent,
  performPrestige,
  recordBossVictory,
} from './simulation';
import { sharpenScythe, stateAfter } from './testStates';
import type { FieldEvent, GameState, VillageBuildingId } from './types';

const always = () => 0;
const never = () => 0.999;

function build(state: GameState, lot: number, building: VillageBuildingId, level: number): void {
  Object.assign(state.village.lots[lot], { open: true, building, level });
}

describe('Pieces of clover', () => {
  it('wait for the Fox', () => {
    const before = stateAfter('orchard_boar');
    before.pearlCharges = 1;
    before.pearls = 1e6;
    expect(getTalentChance(before)).toBe(0);
    expect(claimPearls(before, [], always)).toBe(1);
    expect(before.cloverPieces).toBe(0);
    expect(canBuyShopUpgrade(before, 'shop_talent')).toBe(false);

    const after = stateAfter('copper_fox');
    after.pearls = 1e6;
    expect(getTalentChance(after)).toBe(TALENT_CHANCE_BY_SHOP_LEVEL[0]);
    expect(after).toMatchObject({ cloverPieces: 0, talentPoints: 0 }); // None is given
    expect(canBuyShopUpgrade(after, 'shop_talent')).toBe(true);
  });

  it('are rolled once per vial, and follow the Pearls it held', () => {
    const state = stateAfter('copper_fox');
    state.pearlCharges = 3;
    const rolls = [0, 0];
    const events: FieldEvent[] = [];
    claimPearls(state, events, () => rolls.shift()!);
    expect(rolls).toHaveLength(1);
    expect(state).toMatchObject({ cloverPieces: 3, talentPoints: 0 });
    expect(events).toContainEqual({ kind: 'clover_found', pieces: 3, clovers: 0 });

    state.pearlCharges = 3;
    events.length = 0;
    claimPearls(state, events, never);
    expect(state.cloverPieces).toBe(3);
    expect(events.map(({ kind }) => kind)).toEqual(['pearl_claim']);
  });

  it('never come with Pearls given as a gift', () => {
    const state = stateAfter('golden_crow');
    const pearls = state.pearls;
    recordBossVictory(state, 'granary_rat_king', [], always);
    expect(state.pearls).toBeGreaterThan(pearls);
    expect(state.cloverPieces).toBe(0);
  });

  it('go from one in a hundred to one in ten, with the Shop, the Mill and the Village', () => {
    const state = stateAfter('amber_dragon');
    expect(TALENT_CHANCE_BY_SHOP_LEVEL).toHaveLength(SHOP_UPGRADES.shop_talent.maxLevel + 1);
    expect(getTalentChance(state)).toBe(0.01);
    const chances = [getTalentChance(state)];
    state.shopUpgrades.shop_talent = SHOP_UPGRADES.shop_talent.maxLevel;
    chances.push(getTalentChance(state));
    state.millUpgrades.mill_clover = MILL_UPGRADES.mill_clover.maxLevel;
    chances.push(getTalentChance(state));
    build(state, 0, 'garden', VILLAGE_MAX_LEVEL);
    chances.push(getTalentChance(state));
    expect(chances).toEqual([...chances].sort((a, b) => a - b));
    expect(new Set(chances).size).toBe(4);
    expect(chances[3]).toBeCloseTo(TALENT_CHANCE_MAX, 6);
    build(state, 1, 'well', 1); // A neighbour it likes would take it further
    expect(getTalentChance(state)).toBe(TALENT_CHANCE_MAX);
  });
});

describe('Well', () => {
  it('keeps one more Pearl per level, a save included', () => {
    const state = stateAfter('silk_spider');
    const before = getMaxPearlCharges(state);
    build(state, 0, 'well', 4);
    expect(getMaxPearlCharges(state)).toBe(before + 4);
    state.pearlCharges = before + 4;
    expect(deserializeState(serializeState(state))!.pearlCharges).toBe(before + 4);
  });
});

describe('Talent tree', () => {
  it('sells each level for its points, up to the last', () => {
    const state = stateAfter('copper_fox');
    const { costs, maxLevel } = TALENTS.talent_blade;
    expect(hasAnyTalentAction(state)).toBe(false);
    state.talentPoints = costs.reduce((sum, cost) => sum + cost, 0) + 7;
    for (let level = 1; level <= maxLevel; level++) expect(learnTalent(state, 'talent_blade')).toBe(true);
    expect(state.talentPoints).toBe(7);
    expect(TALENT_BRANCH_ORDER.map((id) => getBranchPoints(state, id))).toEqual([144, 0, 0]);
    state.talentPoints = 1e5;
    expect(learnTalent(state, 'talent_blade')).toBe(false);

    const locked = stateAfter('orchard_boar');
    locked.talentPoints = 100;
    expect(canLearnTalent(locked, 'talent_blade')).toBe(false);
  });

  it('strengthens the base damage of the Scythe by 10 % per level', () => {
    const state = stateAfter('copper_fox');
    sharpenScythe(state);
    const before = getScytheDamage(state);
    for (let level = 1; level <= TALENTS.talent_blade.maxLevel; level++) {
      state.talents.talent_blade = level;
      expect(getScytheDamage(state) / before).toBeCloseTo(1 + level * 0.1, 3);
    }
  });

  it('gives each talent its own place, under the one it grows from', () => {
    const places = TALENT_ORDER.map((id) => `${TALENTS[id].branch} ${TALENTS[id].row} ${TALENTS[id].col}`);
    expect(new Set(places).size).toBe(places.length);
    TALENT_ORDER.forEach((id, i) => {
      const { branch, row, col, requires } = TALENTS[id];
      expect(TALENT_BRANCH_ORDER).toContain(branch);
      expect(row).toBeGreaterThanOrEqual(0);
      expect(row).toBeLessThan(TALENT_ROWS);
      expect(col).toBeGreaterThanOrEqual(0);
      expect(col).toBeLessThan(TALENT_COLS);
      if (!requires) return;
      expect(TALENT_ORDER.slice(0, i)).toContain(requires);
      expect(TALENTS[requires].branch).toBe(branch);
      expect(TALENTS[requires].row).toBeLessThan(row);
    });
  });

  it('opens a row once enough was spent in its branch', () => {
    const state = stateAfter('copper_fox');
    expect(TALENT_ROW_POINTS[TALENTS.talent_harvest.row]).toBe(5);
    state.talentPoints = 100; // Owning points is not enough
    state.talents.talent_blade = 2; // 4 points
    expect(getNextTalentRow(state, 'harvest')).toBe(1);
    expect(isTalentOpen(state, 'talent_harvest')).toBe(false);
    expect(learnTalent(state, 'talent_harvest')).toBe(false);
    state.talents.talent_blade = 3; // 14 points
    expect(getNextTalentRow(state, 'harvest')).toBeNull(); // Nothing waits further down yet
    expect(learnTalent(state, 'talent_harvest')).toBe(true);
  });

  it('adds its harvest to the other bonuses, without multiplying them', () => {
    const state = stateAfter('copper_fox');
    state.upgrades.harvest_yield = 10;
    const before = getHarvestBonusPct(state);
    state.talents.talent_harvest = TALENTS.talent_harvest.maxLevel;
    expect(getHarvestBonusPct(state)).toBeCloseTo(before + 25, 6);
  });

  it('never closes a row for good: the rows above can take all the points it asks', () => {
    expect(TALENT_ROW_POINTS[0]).toBe(0);
    expect(TALENT_ROW_POINTS).toEqual([...TALENT_ROW_POINTS].sort((a, b) => a - b));
    for (const id of TALENT_ORDER) {
      const { branch, row } = TALENTS[id];
      const above = TALENT_ORDER.filter((other) => TALENTS[other].branch === branch && TALENTS[other].row < row);
      const points = above.flatMap((other) => TALENTS[other].costs).reduce((sum, cost) => sum + cost, 0);
      expect(points, id).toBeGreaterThanOrEqual(TALENT_ROW_POINTS[row]);
    }
  });

  it('stays through a Prestige and a save, within its limits', () => {
    const state = stateAfter('bramble_hedgehog');
    Object.assign(state, { cloverPieces: 3, talentPoints: 12, totalTalentPoints: 16, currentWave: 20, maxWaveUnlocked: 20, bestWave: 20 });
    state.talents.talent_blade = 2;
    expect(performPrestige(state)).toBeGreaterThan(0);
    const kept = { cloverPieces: 3, talentPoints: 12, totalTalentPoints: 16, talents: { talent_blade: 2 } };
    expect(state).toMatchObject(kept);
    expect(deserializeState(serializeState(state))).toMatchObject(kept);

    const raw = JSON.parse(serializeState(state));
    raw.talents.talent_blade = 99;
    raw.cloverPieces = 99;
    expect(deserializeState(JSON.stringify(raw))!.cloverPieces).toBe(CLOVER_PIECES - 1);
    expect(deserializeState(JSON.stringify(raw))!.talents.talent_blade).toBe(TALENTS.talent_blade.maxLevel);
    for (const key of ['talents', 'cloverPieces', 'talentPoints', 'totalTalentPoints']) delete raw[key]; // Saves from before the Talents
    expect(deserializeState(JSON.stringify(raw))).toMatchObject({ cloverPieces: 0, talentPoints: 0, talents: { talent_blade: 0 } });
  });
});
