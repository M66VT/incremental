import type { MutableRefObject } from 'react';
import { haptics } from '../../audio/haptics';
import { sfx } from '../../audio/sfx';
import { markPlayerActive } from '../../dev/runLogger';
import { saveToLocalStorage } from '../../engine/save';
import {
  activateItem,
  buyAllUpgrades,
  buyBarnUpgrade,
  buyBeeUpgradeBulk,
  buyMarketUpgradeBulk,
  buyMillUpgradeBulk,
  buyPrestigeUpgradeBulk,
  buyShopUpgradeBulk,
  buyUpgradeBulk,
  claimPearls,
  clearLot,
  enlargeBuilding,
  foundBuilding,
  goToWave,
  hammerSite,
  learnTalent,
  moveBuilding,
  performPrestige,
  openMillStation,
  openWithPearls,
  sellAllCrops,
  sellCrop,
  toggleAutoAdvanceWave,
  toggleBeeDeployed,
  toggleGoldenPlot,
  tapGlint,
  toggleMillRecipe,
  unloadDelivery,
} from '../../engine/simulation';
import { UPGRADE_ORDER } from '../../engine/config';
import type {
  ActiveItemId,
  BarnUpgradeId,
  MarketUpgradeId,
  PearlLockId,
  BeeId,
  BeeUpgradeId,
  BuyMode,
  CropId,
  FieldEvent,
  GameState,
  MillGoodId,
  MillUpgradeId,
  PrestigeUpgradeId,
  ShopUpgradeId,
  TalentId,
  UpgradeId,
  VillageBuildingId,
} from '../../engine/types';
import { getSpending, readWallet, type Spending } from '../wallet';
import { usePopped } from './usePopped';

type Sound = 'tap' | 'denied' | 'upgrade' | 'expand' | 'pearlClaim' | 'bossVictory';
type Haptic = 'tap' | 'special' | 'milestone';

/** Player actions: each one changes the state, saves it, gives feedback and refreshes the UI. */
export function useGameActions(
  stateRef: MutableRefObject<GameState>,
  pendingEventsRef: MutableRefObject<FieldEvent[]>,
  syncUi: () => void,
) {
  const [poppedUpgrade, popUpgrade] = usePopped<readonly UpgradeId[]>();
  const [poppedPrestige, popPrestige] = usePopped<PrestigeUpgradeId>();
  const [poppedShop, popShop] = usePopped<ShopUpgradeId>();
  const [poppedTalent, popTalent] = usePopped<TalentId>();
  const [poppedMill, popMill] = usePopped<MillUpgradeId>();
  const [poppedBee, popBee] = usePopped<BeeUpgradeId>();
  const [poppedMarket, popMarket] = usePopped<MarketUpgradeId>();
  const [poppedBarn, popBarn] = usePopped<BarnUpgradeId>();
  const [spent, popSpent] = usePopped<Spending>(700);

  const commit = (haptic: Haptic | null, sound?: Sound) => {
    const state = stateRef.current;
    markPlayerActive();
    saveToLocalStorage(state);
    if (sound) sfx[sound](state.settings.soundEnabled);
    if (haptic) haptics[haptic](state.settings.hapticsEnabled);
    syncUi();
  };

  /** Runs a purchase, then shows what it cost, or answers that it is refused. */
  const purchase = (
    buy: (state: GameState, events: FieldEvent[]) => number,
    onBought: () => void,
    haptic: Haptic = 'special',
    sound: Sound = 'upgrade',
  ): boolean => {
    const state = stateRef.current;
    const before = readWallet(state);
    if (buy(state, pendingEventsRef.current) <= 0) {
      sfx.denied(state.settings.soundEnabled);
      haptics.tap(state.settings.hapticsEnabled);
      return false;
    }
    popSpent(getSpending(before, state));
    onBought();
    commit(haptic, sound);
    return true;
  };

  return {
    spent,
    poppedUpgrade,
    poppedPrestige,
    poppedShop,
    poppedTalent,
    poppedMill,
    poppedBee,
    poppedBarn,
    poppedMarket,

    buyUpgrade: (id: UpgradeId, mode: BuyMode) =>
      purchase((s, ev) => buyUpgradeBulk(s, id, mode, ev), () => popUpgrade([id])),

    buyAllUpgrades() {
      const before = { ...stateRef.current.upgrades };
      purchase(buyAllUpgrades, () =>
        popUpgrade(UPGRADE_ORDER.filter((id) => stateRef.current.upgrades[id] > before[id])),
      );
    },

    buyPrestigeUpgrade: (id: PrestigeUpgradeId, mode: BuyMode) =>
      purchase((s, ev) => buyPrestigeUpgradeBulk(s, id, mode, ev), () => popPrestige(id)),

    buyBarnUpgrade: (id: BarnUpgradeId) =>
      purchase((s, ev) => Number(buyBarnUpgrade(s, id, ev)), () => popBarn(id), 'milestone', 'expand'),

    buyShopUpgrade: (id: ShopUpgradeId, mode: BuyMode) =>
      purchase((s, ev) => buyShopUpgradeBulk(s, id, mode, ev), () => popShop(id)),

    learnTalent: (id: TalentId) =>
      purchase((s, ev) => Number(learnTalent(s, id, ev)), () => popTalent(id)),

    buyMillUpgrade: (id: MillUpgradeId, mode: BuyMode) =>
      purchase((s, ev) => buyMillUpgradeBulk(s, id, mode, ev), () => popMill(id)),

    openMillStation: (id: MillGoodId) =>
      purchase((s, ev) => Number(openMillStation(s, id, ev)), () => undefined, 'milestone', 'expand'),

    openWithPearls: (id: PearlLockId) =>
      purchase((s, ev) => Number(openWithPearls(s, id, ev)), () => undefined, 'milestone', 'expand'),

    buyMarketUpgrade: (id: MarketUpgradeId, mode: BuyMode) =>
      purchase((s, ev) => buyMarketUpgradeBulk(s, id, mode, ev), () => popMarket(id)),

    buyBeeUpgrade: (id: BeeUpgradeId, mode: BuyMode) =>
      purchase((s, ev) => buyBeeUpgradeBulk(s, id, mode, ev), () => popBee(id)),

    clearLot: (lot: number) =>
      purchase((s, ev) => Number(clearLot(s, lot, ev)), () => undefined, 'milestone', 'expand'),

    foundBuilding: (lot: number, id: VillageBuildingId) =>
      purchase((s) => Number(foundBuilding(s, lot, id)), () => undefined),

    enlargeBuilding: (lot: number) =>
      purchase((s) => Number(enlargeBuilding(s, lot)), () => undefined),

    moveBuilding(from: number, to: number): boolean {
      if (!moveBuilding(stateRef.current, from, to)) return false;
      commit('special', 'upgrade');
      return true;
    },

    /** Saved by the next automatic save: a player hammers several times a second. */
    hammerSite(): boolean {
      const state = stateRef.current;
      if (!hammerSite(state, pendingEventsRef.current)) return false;
      markPlayerActive();
      sfx.hammer(state.settings.soundEnabled);
      haptics.tap(state.settings.hapticsEnabled);
      syncUi();
      return true;
    },

    tapGlint(): boolean {
      if (!tapGlint(stateRef.current)) return false;
      commit('special', 'upgrade');
      return true;
    },

    unloadDelivery() {
      if (unloadDelivery(stateRef.current)) commit('milestone', 'pearlClaim');
    },

    prestige(): boolean {
      if (performPrestige(stateRef.current, pendingEventsRef.current) <= 0) return false;
      commit('milestone', 'bossVictory');
      return true;
    },

    /** Feedback for plain navigation: opening, closing, switching screens. */
    navTap() {
      const { settings } = stateRef.current;
      sfx.tap(settings.soundEnabled);
      haptics.tap(settings.hapticsEnabled);
    },

    claimPearls: (): boolean => {
      const state = stateRef.current;
      if (claimPearls(state, pendingEventsRef.current) <= 0) {
        sfx.denied(state.settings.soundEnabled);
        haptics.tap(state.settings.hapticsEnabled);
        return false;
      }
      commit('milestone', 'pearlClaim');
      return true;
    },

    sellCrop(crop: CropId, quantity: number) {
      if (sellCrop(stateRef.current, crop, quantity, pendingEventsRef.current) <= 0) return;
      commit('tap', 'upgrade');
    },

    sellAllCrops() {
      if (sellAllCrops(stateRef.current, pendingEventsRef.current) <= 0) return;
      commit('special', 'pearlClaim');
    },

    activateItem(id: ActiveItemId) {
      if (!activateItem(stateRef.current, id, pendingEventsRef.current)) return;
      commit('milestone', 'expand');
    },

    toggleMillRecipe(id: MillGoodId) {
      toggleMillRecipe(stateRef.current, id);
      commit('tap', 'tap');
    },

    toggleBee(id: BeeId) {
      toggleBeeDeployed(stateRef.current, id);
      commit('tap', 'tap');
    },

    /** Gilds a plot or gives it back. Refused when no golden plot is left. */
    toggleGoldenPlot(tileIndex: number): boolean {
      const state = stateRef.current;
      if (!toggleGoldenPlot(state, tileIndex)) {
        sfx.denied(state.settings.soundEnabled);
        haptics.tap(state.settings.hapticsEnabled);
        return false;
      }
      if (state.goldenPlots.includes(tileIndex)) commit('special', 'upgrade');
      else commit('tap', 'tap');
      return true;
    },

    stepWave(delta: number) {
      const state = stateRef.current;
      if (goToWave(state, state.currentWave + delta)) commit('tap', 'tap');
    },

    toggleAutoWave() {
      toggleAutoAdvanceWave(stateRef.current);
      commit('tap', 'tap');
    },

    toggleSound() {
      const { settings } = stateRef.current;
      settings.soundEnabled = !settings.soundEnabled;
      commit(null, 'tap');
    },

    toggleHaptics() {
      const { settings } = stateRef.current;
      settings.hapticsEnabled = !settings.hapticsEnabled;
      commit('special', 'tap');
    },

    toggleReducedMotion() {
      const { settings } = stateRef.current;
      settings.reducedMotion = !settings.reducedMotion;
      commit(null, 'tap');
    },
  };
}

export type GameActions = ReturnType<typeof useGameActions>;
