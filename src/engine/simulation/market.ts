import {
  CONTRACT_UPGRADE_ORDER,
  CONTRACT_UPGRADES,
  CROP_ORDER,
  CROPS,
  GOOD_ORDER,
  GOODS,
  getWaveStats,
} from '../config';
import type {
  AllRunState,
  ContractUpgradeId,
  CropId,
  GameState,
  GoodId,
  MarketContract,
  MarketState,
  ResourceId,
} from '../types';
import {
  getContractRerollCooldownSeconds,
  getContractSlotCount,
  getGoldenContractChance,
  getMarketPriceMultiplier,
  getMarketRefreshSeconds,
  getSeasonModifiers,
} from './modifiers';
import {
  addPlayerXp,
  addResource,
  addSeasonXp,
  addSolarAmber,
  getResourceAmount,
  isCropId,
  isFairCompleted,
  zeroRecord,
} from './resources';

export function getAccessibleCrops(maxWaveUnlocked: number, crops?: Record<CropId, number>): CropId[] {
  const list = CROP_ORDER.filter(
    (id) => maxWaveUnlocked >= CROPS[id].unlockWave || (crops ? crops[id] > 0 : false),
  );
  return list.length > 0 ? list : ['wheat'];
}

export function getAccessibleGoods(
  allRun: AllRunState,
  maxWaveUnlocked: number,
  goods?: Record<GoodId, number>,
): GoodId[] {
  const list = GOOD_ORDER.filter((id) => {
    const cfg = GOODS[id];
    if (goods && goods[id] > 0) return true;
    if (!isFairCompleted(allRun, cfg.requiresFair)) return false;
    if (isCropId(cfg.inputId)) {
      return maxWaveUnlocked >= CROPS[cfg.inputId].unlockWave;
    }
    return true;
  });
  return list.length > 0 ? list : ['flour'];
}

export function createEmptyContractUpgradeLevels(): Record<ContractUpgradeId, number> {
  return zeroRecord(CONTRACT_UPGRADE_ORDER);
}

export function rollBoostedOffers(
  allRun: AllRunState,
  maxWaveUnlocked: number,
  crops?: Record<CropId, number>,
  goods?: Record<GoodId, number>,
  rng: () => number = Math.random,
): {
  boostedCrop: CropId;
  boostedGood: GoodId;
  boostedCropMult: number;
  boostedGoodMult: number;
} {
  const accessibleCrops = getAccessibleCrops(maxWaveUnlocked, crops);
  const accessibleGoods = getAccessibleGoods(allRun, maxWaveUnlocked, goods);
  return {
    boostedCrop: accessibleCrops[Math.floor(rng() * accessibleCrops.length)],
    boostedGood: accessibleGoods[Math.floor(rng() * accessibleGoods.length)],
    boostedCropMult: Number((1.6 + rng() * 0.7).toFixed(1)),
    boostedGoodMult: Number((1.5 + rng() * 0.6).toFixed(1)),
  };
}

export function makeContract(
  seq: number,
  slot: number,
  allRun: AllRunState,
  contractLevels: Record<ContractUpgradeId, number>,
  maxWaveUnlocked: number,
  crops?: Record<CropId, number>,
  goods?: Record<GoodId, number>,
  rng: () => number = Math.random,
): MarketContract {
  const accessibleCrops = getAccessibleCrops(maxWaveUnlocked, crops);
  const accessibleGoods = getAccessibleGoods(allRun, maxWaveUnlocked, goods);
  // Persistent contract scaling: quantities never reset backwards on Ascension!
  const permanentWaveRef = Math.max(maxWaveUnlocked, allRun.highestWaveEver);
  const completedStep = Math.floor(allRun.totalContractsFulfilled / 3);
  const permanentScale = Math.pow(
    1.16,
    Math.min(18, Math.max(0, allRun.playerLevel - 1) * 0.45 + completedStep * 0.55),
  );
  const waveYieldFactor = Math.max(1, getWaveStats(permanentWaveRef).baseYield);
  const seasonMods = getSeasonModifiers(allRun);
  const marketScale =
    getMarketPriceMultiplier(allRun) *
    (1 + contractLevels.gold_bounty * 0.08) *
    seasonMods.contractGoldMult;
  const negotiationMult = Math.max(0.55, 1 - contractLevels.negotiation * 0.03);
  const xpScale = Math.pow(1.12, Math.min(20, allRun.playerLevel - 1));
  const isGolden = rng() < getGoldenContractChance(contractLevels);
  const goldenMult = isGolden ? 3 : 1;

  const slotType: MarketContract['rarity'] =
    slot === 2 ? 'royal' : slot % 2 === 0 ? 'common' : 'choice';

  let resourceId: ResourceId;
  let amount: number;
  let unitPrice: number;
  let coinMult: number;
  let baseXp: number;
  let rewardPoints: number;
  let rewardSeeds = 0;
  let rewardAmber = isGolden ? 1 : 0;

  if (slotType === 'common') {
    const cropId = accessibleCrops[Math.floor(rng() * accessibleCrops.length)];
    resourceId = cropId;
    amount = Math.max(5, Math.round(14 * waveYieldFactor * permanentScale * negotiationMult));
    unitPrice = CROPS[cropId].sellPrice;
    coinMult = 1.95;
    baseXp = 12;
    rewardPoints = 1 * goldenMult;
  } else if (slotType === 'choice') {
    const useGood = accessibleGoods.length > 0 && rng() < 0.55;
    if (useGood) {
      const goodId = accessibleGoods[Math.floor(rng() * accessibleGoods.length)];
      resourceId = goodId;
      amount = Math.max(
        1,
        Math.round(2.5 * Math.pow(1.11, Math.min(18, completedStep)) * negotiationMult),
      );
      unitPrice = GOODS[goodId].sellPrice;
      coinMult = 2.15;
      baseXp = 18;
    } else {
      const cropId = accessibleCrops[accessibleCrops.length - 1];
      resourceId = cropId;
      amount = Math.max(8, Math.round(24 * waveYieldFactor * permanentScale * negotiationMult));
      unitPrice = CROPS[cropId].sellPrice;
      coinMult = 2.1;
      baseXp = 16;
    }
    rewardPoints = 2 * goldenMult + seasonMods.contractBonusPt;
  } else {
    // Royal Village Order — big payout + Contract Points + bonus Ancestral Seeds once V8+ or ascended!
    const goodId = accessibleGoods[accessibleGoods.length - 1] ?? 'flour';
    resourceId = goodId;
    amount = Math.max(
      2,
      Math.round(4 * Math.pow(1.12, Math.min(18, completedStep)) * negotiationMult),
    );
    unitPrice = GOODS[goodId].sellPrice;
    coinMult = 2.4;
    baseXp = 26;
    rewardPoints = 3 * goldenMult + seasonMods.contractBonusPt;
    const grantSeeds = permanentWaveRef >= 8 || allRun.totalAscensions > 0;
    rewardSeeds = grantSeeds
      ? Math.max(1, Math.floor(1 + permanentWaveRef / 30)) * (isGolden ? 2 : 1)
      : 0;
    rewardAmber = isGolden ? 2 : 0;
  }

  return {
    id: `contract-${seq}-${slot}`,
    resourceId,
    amount,
    rewardCoins: Math.round(amount * unitPrice * coinMult * marketScale * goldenMult),
    rewardXp: Math.round(baseXp * xpScale * goldenMult),
    rewardPoints,
    rewardSeeds,
    rewardAmber,
    rarity: slotType,
    golden: isGolden,
  };
}

export function createInitialMarketState(
  allRun: AllRunState,
  maxWaveUnlocked: number,
  rng: () => number = Math.random,
  contractLevels: Record<ContractUpgradeId, number> = createEmptyContractUpgradeLevels(),
): MarketState {
  const offers = rollBoostedOffers(allRun, maxWaveUnlocked, undefined, undefined, rng);
  const slotCount = getContractSlotCount(contractLevels);
  const contracts: MarketContract[] = [];
  for (let i = 0; i < slotCount; i++) {
    contracts.push(
      makeContract(
        i + 1,
        i,
        allRun,
        contractLevels,
        maxWaveUnlocked,
        undefined,
        undefined,
        rng,
      ),
    );
  }

  return {
    ...offers,
    refreshTimer: getMarketRefreshSeconds(allRun),
    rerollCooldown: 0,
    contracts,
    contractsCompletedThisRun: 0,
  };
}

export function getEffectiveSellPrice(state: GameState, id: ResourceId): {
  price: number;
  basePrice: number;
  multiplier: number;
  isBoosted: boolean;
} {
  const isCrop = isCropId(id);
  const basePrice = isCrop ? CROPS[id].sellPrice : GOODS[id].sellPrice;
  const { market } = state.currentRun;
  const isBoosted = isCrop ? market.boostedCrop === id : market.boostedGood === id;
  const multiplier = isBoosted
    ? isCrop
      ? market.boostedCropMult
      : market.boostedGoodMult
    : 1;
  const scaleMult = getMarketPriceMultiplier(state.allRun);
  return {
    price: Math.max(1, Math.round(basePrice * multiplier * scaleMult)),
    basePrice,
    multiplier,
    isBoosted,
  };
}

export function sellResource(state: GameState, id: ResourceId, fraction: number = 1): number {
  const available = getResourceAmount(state.currentRun, id);
  if (available <= 0) return 0;
  const count = Math.max(1, Math.floor(available * fraction));
  const { price } = getEffectiveSellPrice(state, id);
  const earned = count * price;
  addResource(state.currentRun, id, -count);
  state.currentRun.coins += earned;
  return earned;
}

export function canFulfillMarketContract(state: GameState, contractId: string): boolean {
  const c = state.currentRun.market.contracts.find((item) => item.id === contractId);
  if (!c) return false;
  return getResourceAmount(state.currentRun, c.resourceId) >= c.amount;
}

export function fulfillMarketContract(
  state: GameState,
  contractId: string,
  rng: () => number = Math.random,
): MarketContract | null {
  const contracts = state.currentRun.market.contracts;
  const idx = contracts.findIndex((c) => c.id === contractId);
  if (idx === -1) return null;
  const contract = contracts[idx];
  if (getResourceAmount(state.currentRun, contract.resourceId) < contract.amount) return null;

  addResource(state.currentRun, contract.resourceId, -contract.amount);
  state.currentRun.coins += contract.rewardCoins;
  addSeasonXp(state.currentRun, contract.rewardXp);
  addPlayerXp(state.allRun, contract.rewardXp);
  state.currentRun.contractPoints += contract.rewardPoints ?? 1;
  if (contract.rewardSeeds > 0) {
    state.allRun.ancestralSeeds += contract.rewardSeeds;
  }
  if (contract.rewardAmber > 0) {
    addSolarAmber(state.allRun, contract.rewardAmber);
  }
  state.currentRun.market.contractsCompletedThisRun += 1;
  state.allRun.totalContractsFulfilled += 1;

  const nextSeq = state.currentRun.market.contractsCompletedThisRun + 10 + idx;
  contracts[idx] = makeContract(
    nextSeq,
    idx,
    state.allRun,
    state.currentRun.contractUpgradeLevels,
    state.currentRun.maxWaveUnlocked,
    state.currentRun.crops,
    state.currentRun.goods,
    rng,
  );
  return contract;
}

export function fulfillAllReadyContracts(
  state: GameState,
  rng: () => number = Math.random,
): {
  count: number;
  totalCoins: number;
  totalPoints: number;
  totalSeeds: number;
  totalAmber: number;
} {
  let count = 0;
  let totalCoins = 0;
  let totalPoints = 0;
  let totalSeeds = 0;
  let totalAmber = 0;
  let guard = 0;

  while (guard < 25) {
    guard += 1;
    const ready = state.currentRun.market.contracts.find((c) =>
      canFulfillMarketContract(state, c.id),
    );
    if (!ready) break;
    const done = fulfillMarketContract(state, ready.id, rng);
    if (!done) break;
    count += 1;
    totalCoins += done.rewardCoins;
    totalPoints += done.rewardPoints;
    totalSeeds += done.rewardSeeds;
    totalAmber += done.rewardAmber;
  }

  return { count, totalCoins, totalPoints, totalSeeds, totalAmber };
}

export function buyContractUpgrade(
  state: GameState,
  id: ContractUpgradeId,
  rng: () => number = Math.random,
): boolean {
  const cfg = CONTRACT_UPGRADES[id];
  const level = state.currentRun.contractUpgradeLevels[id];
  if (level >= cfg.maxLevel) return false;
  const cost = cfg.pointCosts[level];
  if (state.currentRun.contractPoints < cost) return false;

  state.currentRun.contractPoints -= cost;
  state.currentRun.contractUpgradeLevels[id] = level + 1;

  if (id === 'contract_slots') {
    const newSlotIdx = state.currentRun.market.contracts.length;
    const seq = state.currentRun.market.contractsCompletedThisRun + 100 + newSlotIdx;
    state.currentRun.market.contracts.push(
      makeContract(
        seq,
        newSlotIdx,
        state.allRun,
        state.currentRun.contractUpgradeLevels,
        state.currentRun.maxWaveUnlocked,
        state.currentRun.crops,
        state.currentRun.goods,
        rng,
      ),
    );
  } else if (id === 'auto_deliver') {
    state.currentRun.autoContractEnabled = true;
  }
  return true;
}

export function toggleAutoContract(state: GameState): boolean {
  if (state.currentRun.contractUpgradeLevels.auto_deliver <= 0) return false;
  state.currentRun.autoContractEnabled = !state.currentRun.autoContractEnabled;
  return state.currentRun.autoContractEnabled;
}

export function rerollMarketOffers(
  state: GameState,
  force = false,
  rng: () => number = Math.random,
): boolean {
  const m = state.currentRun.market;
  if (!force && m.rerollCooldown > 0) return false;

  const offers = rollBoostedOffers(
    state.allRun,
    state.currentRun.maxWaveUnlocked,
    state.currentRun.crops,
    state.currentRun.goods,
    rng,
  );
  m.boostedCrop = offers.boostedCrop;
  m.boostedGood = offers.boostedGood;
  m.boostedCropMult = offers.boostedCropMult;
  m.boostedGoodMult = offers.boostedGoodMult;
  m.refreshTimer = getMarketRefreshSeconds(state.allRun);

  if (!force) {
    m.rerollCooldown = getContractRerollCooldownSeconds(state.allRun);
    const baseSeq = m.contractsCompletedThisRun + Math.floor(rng() * 1000) + 20;
    const slotCount = getContractSlotCount(state.currentRun.contractUpgradeLevels);
    m.contracts = [];
    for (let i = 0; i < slotCount; i++) {
      m.contracts.push(
        makeContract(
          baseSeq + i,
          i,
          state.allRun,
          state.currentRun.contractUpgradeLevels,
          state.currentRun.maxWaveUnlocked,
          state.currentRun.crops,
          state.currentRun.goods,
          rng,
        ),
      );
    }
  }
  return true;
}

export function tickMarket(state: GameState, dt: number, rng: () => number): void {
  const m = state.currentRun.market;
  if (m.rerollCooldown > 0) {
    m.rerollCooldown = Math.max(0, m.rerollCooldown - dt);
  }
  m.refreshTimer -= dt;
  if (m.refreshTimer <= 0) {
    rerollMarketOffers(state, true, rng);
  }
}
