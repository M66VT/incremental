/** Crop selling and village contracts (locked until Zone 2). */
import {
  ACTIVE_ITEM_ORDER,
  CROP_ORDER,
  CROPS,
  MARKET_CONTRACT_GOLD_RATIO,
  MARKET_CONTRACT_SLOTS,
} from '../config';
import type { ActiveItemId, CropId, FieldEvent, GameState, MarketContract } from '../types';
import { getItemStock } from './items';
import { isMarketUnlocked } from './unlocks';

export function getCropSellPrice(crop: CropId): number {
  return CROPS[crop].sellPrice;
}

export function getMarketSellValue(crop: CropId, quantity: number): number {
  const qty = Math.max(0, Math.floor(quantity));
  return qty * getCropSellPrice(crop);
}

export function getTotalMarketSellValue(state: GameState): number {
  let total = 0;
  for (const crop of CROP_ORDER) {
    total += getMarketSellValue(crop, state.crops[crop]);
  }
  return total;
}

function generateMarketContract(
  state: GameState,
  slotIndex: number,
  excludeItem: ActiveItemId | null,
  rng: () => number,
): MarketContract {
  const applesAvailable =
    state.maxWaveUnlocked >= 8 || state.crops.apple > 0 || state.totalCrops.apple > 0;
  const crop: CropId = slotIndex === 1 && applesAvailable ? 'apple' : 'wheat';
  const wave = Math.max(1, state.maxWaveUnlocked);
  const runScale = Math.pow(1.22, state.contractsCompletedRun);

  const quantity =
    crop === 'apple'
      ? Math.max(4, Math.round((4 + Math.max(0, wave - 7) * 3) * runScale))
      : Math.max(40, Math.round((45 + wave * 18) * runScale));

  const pool = excludeItem
    ? ACTIVE_ITEM_ORDER.filter((id) => id !== excludeItem)
    : ACTIVE_ITEM_ORDER;
  const rewardItem = pool[Math.floor(rng() * pool.length)] ?? ACTIVE_ITEM_ORDER[0];
  const goldReward = Math.max(
    1,
    Math.round(getMarketSellValue(crop, quantity) * MARKET_CONTRACT_GOLD_RATIO),
  );

  const id = state.nextContractId;
  state.nextContractId += 1;

  return {
    id,
    crop,
    quantity,
    rewardItem,
    goldReward,
  };
}

export function ensureMarketContracts(
  state: GameState,
  rng: () => number = Math.random,
): void {
  if (state.marketContracts.length > MARKET_CONTRACT_SLOTS) {
    state.marketContracts = state.marketContracts.slice(0, MARKET_CONTRACT_SLOTS);
  }
  while (state.marketContracts.length < MARKET_CONTRACT_SLOTS) {
    const slot = state.marketContracts.length;
    const otherItem = state.marketContracts[0]?.rewardItem ?? null;
    state.marketContracts.push(generateMarketContract(state, slot, otherItem, rng));
  }
}

export function canFulfillMarketContract(state: GameState, contractId: number): boolean {
  if (!isMarketUnlocked(state)) return false;
  const contract = state.marketContracts.find((c) => c.id === contractId);
  if (!contract) return false;
  return Math.floor(state.crops[contract.crop]) >= contract.quantity;
}

export function fulfillMarketContract(
  state: GameState,
  contractId: number,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): MarketContract | null {
  if (!isMarketUnlocked(state)) return null;
  const idx = state.marketContracts.findIndex((c) => c.id === contractId);
  if (idx < 0) return null;
  const contract = state.marketContracts[idx];
  if (Math.floor(state.crops[contract.crop]) < contract.quantity) return null;

  state.crops[contract.crop] -= contract.quantity;
  state.gold += contract.goldReward;
  state.totalGold += contract.goldReward;
  state.itemStock[contract.rewardItem] = getItemStock(state, contract.rewardItem) + 1;
  state.contractsCompletedRun += 1;
  state.contractsCompletedTotal += 1;

  events.push({
    kind: 'contract_fulfill',
    contractId: contract.id,
    crop: contract.crop,
    quantity: contract.quantity,
    goldEarned: contract.goldReward,
    rewardItem: contract.rewardItem,
  });

  const otherSlot = idx === 0 ? 1 : 0;
  const otherItem = state.marketContracts[otherSlot]?.rewardItem ?? null;
  state.marketContracts[idx] = generateMarketContract(state, idx, otherItem, rng);
  return contract;
}

export function sellCrop(
  state: GameState,
  crop: CropId,
  quantity: number,
  events: FieldEvent[] = [],
): number {
  if (!isMarketUnlocked(state)) return 0;
  const available = Math.max(0, Math.floor(state.crops[crop]));
  const sold = Math.min(available, Math.max(0, Math.floor(quantity)));
  if (sold <= 0) return 0;

  const goldEarned = getMarketSellValue(crop, sold);
  state.crops[crop] -= sold;
  state.gold += goldEarned;
  state.totalGold += goldEarned;
  events.push({ kind: 'sell', crop, sold, goldEarned });
  return goldEarned;
}

export function sellAllCrops(state: GameState, events: FieldEvent[] = []): number {
  if (!isMarketUnlocked(state)) return 0;
  let earned = 0;
  for (const crop of CROP_ORDER) {
    earned += sellCrop(state, crop, state.crops[crop], events);
  }
  return earned;
}

export function hasAnyMarketAction(state: GameState): boolean {
  if (!isMarketUnlocked(state)) return false;
  if (state.marketContracts.some((c) => canFulfillMarketContract(state, c.id))) return true;
  return getTotalMarketSellValue(state) > 0;
}
