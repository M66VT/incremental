import {
  isHiveUnlocked,
  isMillUnlocked,
  isPrestigeUnlocked,
  isSatchelUnlocked,
  isShopUnlocked,
} from '../../engine/simulation';
import type { GameState } from '../../engine/types';
import { getGiantStats, getWaveStats } from './cropStats';
import { getHarvestStats, getScytheStats, getWaterStats } from './fieldStats';
import {
  getBeeStats,
  getButterflyStats,
  getDewStats,
  getMillStats,
  getPrestigeStats,
  getRecordStats,
} from './systemStats';
import type { StatEntry, StatTab, StatTabId } from './types';

const always = () => true;

const TABS: readonly {
  id: StatTabId;
  label: string;
  visible: (state: GameState) => boolean;
  stats: (state: GameState) => StatEntry[];
}[] = [
  { id: 'scythe', label: 'Faux', visible: always, stats: getScytheStats },
  { id: 'water', label: 'Arrosage', visible: always, stats: getWaterStats },
  { id: 'harvest', label: 'Récolte', visible: always, stats: getHarvestStats },
  { id: 'giant', label: 'Cultures géantes', visible: always, stats: getGiantStats },
  { id: 'wave', label: 'Vague', visible: always, stats: getWaveStats },
  {
    id: 'butterfly',
    label: 'Papillons et objets',
    visible: isSatchelUnlocked,
    stats: getButterflyStats,
  },
  { id: 'bee', label: 'Abeille Faucheuse', visible: isHiveUnlocked, stats: getBeeStats },
  { id: 'dew', label: 'Rosée', visible: isShopUnlocked, stats: getDewStats },
  { id: 'prestige', label: 'Prestige', visible: isPrestigeUnlocked, stats: getPrestigeStats },
  { id: 'mill', label: 'Moulin', visible: isMillUnlocked, stats: getMillStats },
  { id: 'record', label: 'Bilan', visible: always, stats: getRecordStats },
];

/** Tabs of the systems the player owns. Only the selected one needs its values. */
export function getStatTabs(state: GameState): Omit<StatTab, 'stats'>[] {
  return TABS.filter((tab) => tab.visible(state)).map(({ id, label }) => ({ id, label }));
}

export function getStatTab(state: GameState, id: StatTabId): StatTab {
  const tab = TABS.find((t) => t.id === id && t.visible(state)) ?? TABS[0];
  return { id: tab.id, label: tab.label, stats: tab.stats(state) };
}
