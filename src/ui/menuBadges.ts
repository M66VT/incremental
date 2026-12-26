import {
  ALMANAC_ORDER,
  ALMANAC_UPGRADES,
  AMBER_ORDER,
  AMBER_UPGRADES,
  BENCH_ORDER,
  BENCH_UPGRADES,
} from '../engine/config';
import {
  canAffordCosts,
  canCompleteFair,
  canFulfillMarketContract,
  canMillAnythingIdle,
  getAncestralSeedPreview,
  getEligibleAscensionRank,
  getNextFair,
  hasAnyContractUpgradeAffordable,
  hasAnyWorkshopAffordable,
  hasAnyYearUpgradeAffordable,
  isAlmanacUpgradeVisible,
  isAmberShakeUnlocked,
  isBenchUpgradeVisible,
  isMenuUnlockMet,
  isObeliskChallengeReady,
} from '../engine/simulation';
import type { GameState, MenuScreenId } from '../engine/types';

export interface MenuBadgeSummary {
  badges: Partial<Record<MenuScreenId, boolean>>;
  badgeCount: number;
}

export function computeMenuBadges(state: GameState): MenuBadgeSummary {
  const hasBenchAffordable = BENCH_ORDER.some((id) => {
    if (!isBenchUpgradeVisible(state, id)) return false;
    const lvl = Math.max(0, Math.floor(state.currentRun.benchLevels[id] ?? 0));
    const cfg = BENCH_UPGRADES[id];
    return lvl < cfg.maxLevel && canAffordCosts(state.currentRun, cfg.costs[lvl]);
  });

  const hasMillIdleReady = canMillAnythingIdle(state) || hasAnyWorkshopAffordable(state);

  const hasContractReady =
    state.currentRun.market.contracts.some((c) => canFulfillMarketContract(state, c.id)) ||
    hasAnyContractUpgradeAffordable(state);

  const nextFairId = getNextFair(state.allRun);
  const hasFairReady = nextFairId !== null && canCompleteFair(state, nextFairId);

  const hasAmberAffordable =
    isMenuUnlockMet(state, 'amber') &&
    (AMBER_ORDER.some((id) => {
      const lvl = state.allRun.amberShopLevels[id];
      const cfg = AMBER_UPGRADES[id];
      return lvl < cfg.maxLevel && state.allRun.solarAmber >= cfg.amberCosts[lvl];
    }) ||
      (isAmberShakeUnlocked(state.allRun) && state.allRun.tools.amber_shake.charges > 0));

  const hasAlmanacAffordable =
    isMenuUnlockMet(state, 'almanac') &&
    ALMANAC_ORDER.some((id) => {
      if (!isAlmanacUpgradeVisible(state, id)) return false;
      const lvl = state.allRun.almanacLevels[id];
      const cfg = ALMANAC_UPGRADES[id];
      return lvl < cfg.maxLevel && state.allRun.ancestralSeeds >= cfg.seedCosts[lvl];
    });

  const hasPrestigeReady =
    isMenuUnlockMet(state, 'prestige') &&
    (getAncestralSeedPreview(state) > 0 ||
      getEligibleAscensionRank(state) > state.allRun.ascensionRank);

  const badges: Partial<Record<MenuScreenId, boolean>> = {
    bench: hasBenchAffordable,
    obelisk: isObeliskChallengeReady(state),
    mill: isMenuUnlockMet(state, 'mill') && hasMillIdleReady,
    market: isMenuUnlockMet(state, 'market') && hasContractReady,
    amber: hasAmberAffordable,
    fairs: isMenuUnlockMet(state, 'fairs') && hasFairReady,
    seasons: isMenuUnlockMet(state, 'seasons') && hasAnyYearUpgradeAffordable(state),
    almanac: hasAlmanacAffordable,
    prestige: hasPrestigeReady,
  };

  return {
    badges,
    badgeCount: Object.values(badges).filter(Boolean).length,
  };
}
