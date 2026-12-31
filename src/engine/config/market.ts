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

/** From the first price to the last one, by an even ratio. */
const climb = (count: number, first: number, last: number) =>
  Array.from({ length: count }, (_, i) => Math.round(first * Math.pow(last / first, i / (count - 1))));

/** The Market takes over from the Bench: harvest first, with Berries, then damage, with Pumpkins. */
export const MARKET_UPGRADES: Record<MarketUpgradeId, MarketUpgradeConfig> = {
  market_basket: {
    id: 'market_basket',
    name: 'Récolte du Verger',
    effect: 'quantité récoltée',
    maxLevel: 25, // +3% / lvl -> +75%
    costs: [...climb(10, 20_000, 1.5e6), ...climb(15, 5e6, 1e9)],
  },
  market_blade: {
    id: 'market_blade',
    name: 'Lame Dorée',
    effect: 'dégâts de Faux',
    maxLevel: 25, // x1.35 / lvl -> x1800
    costs: [...climb(15, 100_000, 3e6), ...climb(10, 3e7, 1.5e9)],
  },
  market_sale: {
    id: 'market_sale',
    name: 'Sens du commerce',
    effect: 'Or des ventes',
    maxLevel: 10, // +5% / lvl -> +50% Gold on direct sales
    costs: climb(10, 200_000, 1e9),
  },
};

export const MARKET_UPGRADE_ORDER: readonly MarketUpgradeId[] = ['market_basket', 'market_blade', 'market_sale'];
