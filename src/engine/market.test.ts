import { describe, expect, it } from 'vitest';
import { BOSS_ORDER, CROPS, MARKET_CONTRACT_SLOTS, UPGRADES } from './config';
import { deserializeState, serializeState } from './save';
import {
  createInitialState,
  fulfillMarketContract,
  getContractGoldReward,
  getMarketSellValue,
  isBenchUpgradeRevealed,
  isMarketUnlocked,
  performPrestige,
  recordBossVictory,
  sellAllCrops,
  sellCrop,
} from './simulation';
import type { GameState } from './types';

function marketState(): GameState {
  const state = createInitialState(() => 0.5);
  state.defeatedBosses = BOSS_ORDER.slice(0, BOSS_ORDER.indexOf('merchant_badger'));
  recordBossVictory(state, 'merchant_badger', [], () => 0.5);
  return state;
}

describe('Market', () => {
  it('opens with the Merchant Badger, contracts ready', () => {
    const state = createInitialState(() => 0.5);
    state.crops.wheat = 100;
    expect(isMarketUnlocked(state)).toBe(false);
    expect(sellCrop(state, 'wheat', 100)).toBe(0);

    const open = marketState();
    expect(isMarketUnlocked(open)).toBe(true);
    expect(open.marketContracts).toHaveLength(MARKET_CONTRACT_SLOTS);
    for (const id of ['blade_temper', 'orchard_harvest', 'sale_gold'] as const) {
      expect(isBenchUpgradeRevealed(state, id)).toBe(false);
      expect(isBenchUpgradeRevealed(open, id)).toBe(true);
    }
  });

  it('buys every crop at its own price', () => {
    const state = marketState();
    state.crops = { wheat: 10, apple: 10, berry: 10 };
    const expected = 10 * (CROPS.wheat.sellPrice + CROPS.apple.sellPrice + CROPS.berry.sellPrice);
    expect(sellAllCrops(state)).toBe(expected);
    expect(state.gold).toBe(expected);
    expect(state.crops).toEqual({ wheat: 0, apple: 0, berry: 0 });
  });

  it('pays up to 50% more with the Bench, on direct sales only', () => {
    const state = marketState();
    const contract = getContractGoldReward('apple', 100);
    state.upgrades.sale_gold = UPGRADES.sale_gold.maxLevel;
    state.crops.apple = 100;
    const base = 100 * CROPS.apple.sellPrice;
    expect(getMarketSellValue(state, 'apple', 100)).toBe(base * 1.5);
    expect(sellCrop(state, 'apple', 100)).toBe(base * 1.5);
    expect(getContractGoldReward('apple', 100)).toBe(contract);
  });

  it('trades a contract for Gold and one item, then offers another', () => {
    const state = marketState();
    const [contract] = state.marketContracts;
    state.crops[contract.crop] = contract.quantity;
    const stock = state.itemStock[contract.rewardItem];
    expect(fulfillMarketContract(state, contract.id, [], () => 0.5)).toEqual(contract);
    expect(state.gold).toBe(contract.goldReward);
    expect(state.itemStock[contract.rewardItem]).toBe(stock + 1);
    expect(state.marketContracts[0].id).not.toBe(contract.id);
    expect(deserializeState(serializeState(state))?.marketContracts).toEqual(state.marketContracts);
  });

  it('loses its Gold at Prestige but stays open', () => {
    const state = marketState();
    state.gold = 500;
    state.maxWaveUnlocked = 8;
    expect(performPrestige(state)).toBeGreaterThan(0);
    expect(state.gold).toBe(0);
    expect(isMarketUnlocked(state)).toBe(true);
    expect(state.marketContracts).toHaveLength(MARKET_CONTRACT_SLOTS);
  });
});
