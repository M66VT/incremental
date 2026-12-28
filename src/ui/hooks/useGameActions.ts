import type { MutableRefObject } from 'react';
import { haptics } from '../../audio/haptics';
import { sfx } from '../../audio/sfx';
import { saveToLocalStorage } from '../../engine/save';
import {
  activateItem,
  buyMillUpgradeBulk,
  buyPrestigeUpgradeBulk,
  buyShopUpgradeBulk,
  buyUpgradeBulk,
  claimPearls,
  fulfillMarketContract,
  goToWave,
  performPrestige,
  sellAllCrops,
  sellCrop,
  toggleAutoAdvanceWave,
  toggleBeeDeployed,
  toggleMillRecipe,
} from '../../engine/simulation';
import type {
  ActiveItemId,
  BeeId,
  BuyMode,
  CropId,
  FieldEvent,
  GameState,
  MillGoodId,
  MillUpgradeId,
  PrestigeUpgradeId,
  ShopUpgradeId,
  UpgradeId,
} from '../../engine/types';
import { usePopped } from './usePopped';

type Sound = 'upgrade' | 'expand' | 'pearlClaim' | 'bossVictory';
type Haptic = 'tap' | 'special' | 'milestone';

/** Player actions: each one changes the state, saves it, gives feedback and refreshes the UI. */
export function useGameActions(
  stateRef: MutableRefObject<GameState>,
  pendingEventsRef: MutableRefObject<FieldEvent[]>,
  syncUi: () => void,
) {
  const [poppedUpgrade, popUpgrade] = usePopped<UpgradeId>();
  const [poppedPrestige, popPrestige] = usePopped<PrestigeUpgradeId>();
  const [poppedShop, popShop] = usePopped<ShopUpgradeId>();
  const [poppedMill, popMill] = usePopped<MillUpgradeId>();

  const commit = (haptic: Haptic | null, sound?: Sound) => {
    const state = stateRef.current;
    saveToLocalStorage(state);
    if (sound) sfx[sound](state.settings.soundEnabled);
    if (haptic) haptics[haptic](!state.settings.reducedMotion);
    syncUi();
  };

  return {
    poppedUpgrade,
    poppedPrestige,
    poppedShop,
    poppedMill,

    buyUpgrade(id: UpgradeId, mode: BuyMode) {
      if (buyUpgradeBulk(stateRef.current, id, mode, pendingEventsRef.current) <= 0) return;
      popUpgrade(id);
      commit('special', 'upgrade');
    },

    buyPrestigeUpgrade(id: PrestigeUpgradeId, mode: BuyMode) {
      if (buyPrestigeUpgradeBulk(stateRef.current, id, mode, pendingEventsRef.current) <= 0) return;
      popPrestige(id);
      if (id === 'extra_plot') commit('milestone', 'expand');
      else commit('special', 'upgrade');
    },

    buyShopUpgrade(id: ShopUpgradeId, mode: BuyMode) {
      if (buyShopUpgradeBulk(stateRef.current, id, mode, pendingEventsRef.current) <= 0) return;
      popShop(id);
      commit('special', 'upgrade');
    },

    buyMillUpgrade(id: MillUpgradeId, mode: BuyMode) {
      if (buyMillUpgradeBulk(stateRef.current, id, mode, pendingEventsRef.current) <= 0) return;
      popMill(id);
      commit('special', 'upgrade');
    },

    prestige() {
      if (performPrestige(stateRef.current, pendingEventsRef.current) <= 0) return;
      commit('milestone', 'bossVictory');
    },

    claimPearls() {
      if (claimPearls(stateRef.current, pendingEventsRef.current) <= 0) return;
      commit('milestone', 'pearlClaim');
    },

    sellCrop(crop: CropId, quantity: number) {
      if (sellCrop(stateRef.current, crop, quantity, pendingEventsRef.current) <= 0) return;
      commit('tap', 'upgrade');
    },

    sellAllCrops() {
      if (sellAllCrops(stateRef.current, pendingEventsRef.current) <= 0) return;
      commit('special', 'pearlClaim');
    },

    fulfillContract(contractId: number) {
      if (!fulfillMarketContract(stateRef.current, contractId, pendingEventsRef.current)) return;
      commit('milestone', 'pearlClaim');
    },

    activateItem(id: ActiveItemId) {
      if (!activateItem(stateRef.current, id, pendingEventsRef.current)) return;
      commit('milestone', 'expand');
    },

    toggleMillRecipe(id: MillGoodId) {
      toggleMillRecipe(stateRef.current, id);
      commit('tap');
    },

    toggleBee(id: BeeId) {
      toggleBeeDeployed(stateRef.current, id);
      commit('tap');
    },

    stepWave(delta: number) {
      const state = stateRef.current;
      if (goToWave(state, state.currentWave + delta)) commit('tap');
    },

    toggleAutoWave() {
      toggleAutoAdvanceWave(stateRef.current);
      commit('tap');
    },

    toggleSound() {
      const { settings } = stateRef.current;
      settings.soundEnabled = !settings.soundEnabled;
      commit(null);
    },

    toggleReducedMotion() {
      const { settings } = stateRef.current;
      settings.reducedMotion = !settings.reducedMotion;
      commit(null);
    },
  };
}

export type GameActions = ReturnType<typeof useGameActions>;
