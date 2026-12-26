import type { CalendarSeasonId, GameState, MillSlotState } from '../types';
import { createEmptyContractUpgradeLevels } from './market';
import {
  getContractSlotCount,
  getEligibleAscensionRank,
  getMillSlotCount,
  getNextCalendarSeason,
  getSolsticeAmberPreview,
  getYearRingPreview,
  isCalendarUnlocked,
  willAscensionTriggerNewYear,
} from './modifiers';
import { addSolarAmber } from './resources';
import { createCurrentRunState } from './state';
import { canAscend, getAncestralSeedPreview } from './stats';

export function triggerNewYearPrestige(
  state: GameState,
  rng: () => number = Math.random,
): {
  seedsGained: number;
  newRank: number;
  rankUp: boolean;
  nextSeason: CalendarSeasonId;
  newYear: boolean;
  ringsGained: number;
  solsticeAmber: number;
  isRadiant: boolean;
} {
  const seeds = getAncestralSeedPreview(state);
  const eligibleRank = getEligibleAscensionRank(state);
  const rankUp = canAscend(state) && eligibleRank > state.allRun.ascensionRank;
  if (!canAscend(state) || (seeds <= 0 && !rankUp)) {
    return {
      seedsGained: 0,
      newRank: state.allRun.ascensionRank,
      rankUp: false,
      nextSeason: state.allRun.calendarSeason,
      newYear: false,
      ringsGained: 0,
      solsticeAmber: 0,
      isRadiant: state.allRun.isRadiantSeason,
    };
  }

  const wasCalendarActive = isCalendarUnlocked(state.allRun);
  const triggersNewYear = willAscensionTriggerNewYear(state.allRun);
  const nextSeason = getNextCalendarSeason(state.allRun);

  state.allRun.ancestralSeeds += seeds;
  state.allRun.totalAscensions += 1;
  state.allRun.highestWaveEver = Math.max(
    state.allRun.highestWaveEver,
    state.currentRun.maxWaveUnlocked,
  );
  state.allRun.ascensionRank = Math.max(state.allRun.ascensionRank, eligibleRank);

  let newYear = false;
  let ringsGained = 0;
  let solsticeAmber = 0;

  if (triggersNewYear) {
    newYear = true;
    ringsGained = getYearRingPreview(state);
    solsticeAmber = getSolsticeAmberPreview(state.allRun);
    state.allRun.year += 1;
    state.allRun.seasonsCompletedThisYear = 0;
    state.allRun.yearRings += ringsGained;
    state.allRun.totalLifetimeYearRings += ringsGained;
    addSolarAmber(state.allRun, solsticeAmber);
  } else if (wasCalendarActive) {
    state.allRun.seasonsCompletedThisYear = Math.min(3, state.allRun.seasonsCompletedThisYear + 1);
  }

  state.allRun.calendarSeason = nextSeason;
  const radiantChance = Math.min(
    0.75,
    (state.allRun.year >= 3 ? 0.15 : 0) + state.allRun.yearUpgradeLevels.radiant_seasons * 0.05,
  );
  const isRadiant = radiantChance > 0 && rng() < radiantChance;
  state.allRun.isRadiantSeason = isRadiant;

  // Mill is Permanent: preserve crafted goods & active mill slot queues/recipes/progress across Ascension!
  const preservedGoods = { ...state.currentRun.goods };
  const preservedMillSlots: MillSlotState[] = state.currentRun.millSlots.map((slot) => ({
    ...slot,
  }));
  // Active contracts & their scaled quantities do NOT reset on Ascension!
  const preservedContracts = state.currentRun.market.contracts
    .slice(0, getContractSlotCount(createEmptyContractUpgradeLevels()))
    .map((c) => ({ ...c }));

  const nextRun = createCurrentRunState(state.allRun);
  nextRun.goods = preservedGoods;
  const targetSlotCount = getMillSlotCount(state.allRun);
  while (preservedMillSlots.length < targetSlotCount) {
    preservedMillSlots.push({
      id: preservedMillSlots.length,
      recipeId: null,
      queued: 0,
      progress: 0,
      autoLoop: false,
    });
  }
  nextRun.millSlots = preservedMillSlots;
  if (preservedContracts.length > 0) {
    nextRun.market.contracts = preservedContracts;
  }
  state.currentRun = nextRun;

  return {
    seedsGained: seeds,
    newRank: state.allRun.ascensionRank,
    rankUp,
    nextSeason,
    newYear,
    ringsGained,
    solsticeAmber,
    isRadiant,
  };
}
