import {
  getAmberIconUrl,
  getGoldIconUrl,
  getMillGoodIconUrl,
  getPearlIconUrl,
} from '../canvas/menuIcons';
import { getSpriteDataUrl } from '../canvas/sprites';
import {
  isCropRevealed,
  isMarketUnlocked,
  isMillGoodRevealed,
  isPrestigeUnlocked,
  isShopUnlocked,
} from '../engine/simulation';
import type { CropId, GameState, MenuScreenId, MillGoodId } from '../engine/types';

export type WalletId = CropId | MillGoodId | 'gold' | 'amber' | 'pearls';

interface WalletEntry {
  label: string;
  icon: () => string;
  amount: (state: GameState) => number;
  visible: (state: GameState) => boolean;
}

const always = () => true;

export const WALLET: Record<WalletId, WalletEntry> = {
  wheat: {
    label: 'Blé',
    icon: () => getSpriteDataUrl('wheat'),
    amount: (s) => s.crops.wheat,
    visible: always,
  },
  apple: {
    label: 'Pommes-Braise',
    icon: () => getSpriteDataUrl('apple'),
    amount: (s) => s.crops.apple,
    visible: (s) => isCropRevealed(s, 'apple'),
  },
  berry: {
    label: 'Baies de Rosée',
    icon: () => getSpriteDataUrl('berry'),
    amount: (s) => s.crops.berry,
    visible: (s) => isCropRevealed(s, 'berry'),
  },
  gold: {
    label: 'Or',
    icon: getGoldIconUrl,
    amount: (s) => s.gold,
    visible: (s) => isMarketUnlocked(s) || s.gold > 0 || s.totalGold > 0,
  },
  amber: {
    label: 'Ambre',
    icon: getAmberIconUrl,
    amount: (s) => s.amber,
    visible: (s) => isPrestigeUnlocked(s) || s.amber > 0 || s.totalAmber > 0,
  },
  pearls: {
    label: 'Perles de Rosée',
    icon: getPearlIconUrl,
    amount: (s) => s.pearls,
    visible: (s) => isShopUnlocked(s) || s.pearls > 0 || s.totalPearls > 0,
  },
  flour: {
    label: 'Farine',
    icon: () => getMillGoodIconUrl('flour'),
    amount: (s) => s.millGoods.flour,
    visible: always,
  },
  bread: {
    label: 'Pain',
    icon: () => getMillGoodIconUrl('bread'),
    amount: (s) => s.millGoods.bread,
    visible: always,
  },
  compote: {
    label: 'Compote',
    icon: () => getMillGoodIconUrl('compote'),
    amount: (s) => s.millGoods.compote,
    visible: (s) => isMillGoodRevealed(s, 'compote'),
  },
  tart: {
    label: 'Tarte',
    icon: () => getMillGoodIconUrl('tart'),
    amount: (s) => s.millGoods.tart,
    visible: (s) => isMillGoodRevealed(s, 'tart'),
  },
  turnover: {
    label: 'Chausson',
    icon: () => getMillGoodIconUrl('turnover'),
    amount: (s) => s.millGoods.turnover,
    visible: (s) => isMillGoodRevealed(s, 'turnover'),
  },
};

const WALLET_IDS = Object.keys(WALLET) as WalletId[];

/** Resources worth seeing on each screen: what it spends or produces. */
export const SCREEN_WALLET: Record<MenuScreenId, readonly WalletId[]> = {
  hub: ['wheat', 'apple', 'berry', 'gold', 'amber', 'pearls'],
  bench: ['wheat', 'apple', 'gold'],
  prestige: ['amber'],
  shop: ['pearls'],
  hive: ['gold'],
  market: ['wheat', 'apple', 'berry', 'gold'],
  mill: ['flour', 'bread', 'compote', 'tart', 'turnover'], // Crops are shown on the stations
  stats: [],
  settings: [],
};

export type WalletAmounts = Record<WalletId, number>;
export type Spending = Partial<WalletAmounts>;

export function readWallet(state: GameState): WalletAmounts {
  return Object.fromEntries(
    WALLET_IDS.map((id) => [id, WALLET[id].amount(state)]),
  ) as WalletAmounts;
}

/** What left the wallet between `before` and now. */
export function getSpending(before: WalletAmounts, state: GameState): Spending {
  const spent: Spending = {};
  for (const id of WALLET_IDS) {
    const diff = before[id] - WALLET[id].amount(state);
    if (diff > 0) spent[id] = diff;
  }
  return spent;
}
