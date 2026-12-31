/** Market upgrades: permanent, paid in Gold. */
import type { MarketUpgradeId } from '../types';

export interface MarketUpgradeConfig {
  id: MarketUpgradeId;
  name: string;
  /** What the numbers of the row stand for. */
  effect: string;
  maxLevel: number;
  costs: readonly number[];
}

const rising = (count: number, first: number, ratio: number) =>
  Array.from({ length: count }, (_, i) => Math.round(first * Math.pow(ratio, i)));

/** The Market takes over from the Bench: harvest first, with Berries, then damage, with Pumpkins. */
export const MARKET_UPGRADES: Record<MarketUpgradeId, MarketUpgradeConfig> = {
  market_basket: {
    id: 'market_basket',
    name: 'Récolte du Verger',
    effect: 'quantité récoltée',
    maxLevel: 25, // x1.1 / lvl -> x10.8
    costs: [...rising(10, 2e9, 2.2), ...rising(15, 1e14, 8)],
  },
  market_blade: {
    id: 'market_blade',
    name: 'Lame Dorée',
    effect: 'dégâts de Faux',
    maxLevel: 25, // x1.35 / lvl -> x1800
    costs: [...rising(15, 2e10, 1.9), ...rising(10, 1e17, 10)],
  },
  market_sale: {
    id: 'market_sale',
    name: 'Sens du commerce',
    effect: 'Or des ventes',
    maxLevel: 10, // +5% / lvl -> +50% Gold on direct sales
    costs: rising(10, 1e11, 50),
  },
};

export const MARKET_UPGRADE_ORDER: readonly MarketUpgradeId[] = ['market_basket', 'market_blade', 'market_sale'];
