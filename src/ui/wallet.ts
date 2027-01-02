import {
  getAmberIconUrl,
  getGoldIconUrl,
  getMillGoodIconUrl,
  getPearlIconUrl,
  getTalentPointIconUrl,
  getVillageMaterialIconUrl,
} from '../canvas/menuIcons';
import { getSpriteDataUrl } from '../canvas/sprites';
import {
  BEE_UPGRADE_ORDER,
  CROP_ORDER,
  CROPS,
  MILL_GOOD_ORDER,
  MILL_GOODS,
  UPGRADE_ORDER,
  VILLAGE_MATERIAL_ORDER,
  VILLAGE_MATERIALS,
  getWaveCrops,
} from '../engine/config';
import {
  areTalentsUnlocked,
  getPearlLockPrice,
  getUpgradeCost,
  isBeeUpgradeOpen,
  isBenchUpgradeUnlocked,
  isCropRevealed,
  isMarketUnlocked,
  isMillGoodRevealed,
  isPrestigeUnlocked,
  isShopUnlocked,
  isVillageUnlocked,
} from '../engine/simulation';
import type { CropId, GameState, MenuScreenId, MillGoodId, VillageMaterialId } from '../engine/types';

export type WalletId = CropId | MillGoodId | VillageMaterialId | 'gold' | 'amber' | 'pearls' | 'talentPoints';

interface WalletEntry {
  label: string;
  icon: () => string;
  amount: (state: GameState) => number;
  visible: (state: GameState) => boolean;
}

const cropEntries = Object.fromEntries(
  CROP_ORDER.map((id): [CropId, WalletEntry] => [
    id,
    {
      label: CROPS[id].name,
      icon: () => getSpriteDataUrl(id),
      amount: (s) => s.crops[id],
      visible: (s) => isCropRevealed(s, id),
    },
  ]),
) as Record<CropId, WalletEntry>;

const goodEntries = Object.fromEntries(
  MILL_GOOD_ORDER.map((id): [MillGoodId, WalletEntry] => [
    id,
    {
      label: MILL_GOODS[id].name,
      icon: () => getMillGoodIconUrl(id),
      amount: (s) => s.millGoods[id],
      visible: (s) => isMillGoodRevealed(s, id),
    },
  ]),
) as Record<MillGoodId, WalletEntry>;

const materialEntries = Object.fromEntries(
  VILLAGE_MATERIAL_ORDER.map((id): [VillageMaterialId, WalletEntry] => [
    id,
    {
      label: VILLAGE_MATERIALS[id].name,
      icon: () => getVillageMaterialIconUrl(id),
      amount: (s) => s.village.materials[id],
      visible: (s) => isVillageUnlocked(s) && s.village.road.bestStage >= VILLAGE_MATERIALS[id].fromStage,
    },
  ]),
) as Record<VillageMaterialId, WalletEntry>;

export const WALLET: Record<WalletId, WalletEntry> = {
  ...cropEntries,
  ...goodEntries,
  ...materialEntries,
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
  talentPoints: {
    label: 'Trèfles de talent',
    icon: getTalentPointIconUrl,
    amount: (s) => s.talentPoints,
    visible: areTalentsUnlocked,
  },
};

const WALLET_IDS = Object.keys(WALLET) as WalletId[];

/** What the next level of each open Bench upgrade is paid with. */
function getBenchWallet(state: GameState): WalletId[] {
  const costs = UPGRADE_ORDER.filter((id) => isBenchUpgradeUnlocked(state, id)).flatMap(
    (id) => getUpgradeCost(state, id) ?? [],
  );
  const used = new Set<CropId>(costs.map(({ crop }) => crop));
  return CROP_ORDER.filter((crop) => used.has(crop));
}

function getScreenResources(screen: MenuScreenId, state: GameState): readonly WalletId[] {
  switch (screen) {
    case 'hub':
      return [...getWaveCrops(state.currentWave), 'gold', 'amber', 'pearls'];
    case 'bench':
      return getBenchWallet(state);
    case 'prestige':
      return ['amber'];
    case 'shop':
      return ['pearls', 'talentPoints'];
    case 'talents':
      return ['talentPoints'];
    case 'hive':
      return BEE_UPGRADE_ORDER.some((id) => isBeeUpgradeOpen(state, id) && getPearlLockPrice(state, id) !== null)
        ? ['apple', 'gold', 'pearls']
        : ['apple', 'gold'];
    case 'market': // Its cards already show every crop
      return ['gold'];
    case 'mill':
      return ['pearls', ...MILL_GOOD_ORDER]; // Crops are shown on the stations
    case 'village':
      return ['pearls', ...VILLAGE_MATERIAL_ORDER];
    case 'barn': // Its card already shows what the player owns
    case 'plan':
    case 'stats':
    case 'settings':
      return [];
  }
}

/** Resources worth seeing on each screen: what it spends or produces, once known. */
export function getScreenWallet(screen: MenuScreenId, state: GameState): WalletId[] {
  return getScreenResources(screen, state).filter((id) => WALLET[id].visible(state));
}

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
