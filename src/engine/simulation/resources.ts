import {
  COMPANIONS,
  CROP_CARD_THRESHOLDS,
  CROPS,
  FAIR_ORDER,
  GOOD_CARD_THRESHOLDS,
  HERBARIUM_UNLOCK_WAVE,
} from '../config';
import type {
  AllRunState,
  CompanionId,
  CostItem,
  CropId,
  CurrentRunState,
  FairId,
  GoodId,
  ResourceId,
  VisualEvent,
} from '../types';

export function isCropId(id: ResourceId): id is CropId {
  return id in CROPS;
}

export function zeroRecord<K extends string>(keys: readonly K[]): Record<K, number> {
  const out = {} as Record<K, number>;
  for (const key of keys) {
    out[key] = 0;
  }
  return out;
}

export function getResourceAmount(run: CurrentRunState, id: ResourceId): number {
  if (isCropId(id)) return run.crops[id];
  return run.goods[id];
}

export function addResource(run: CurrentRunState, id: ResourceId, amount: number): void {
  if (isCropId(id)) {
    run.crops[id] += amount;
  } else {
    run.goods[id] += amount;
  }
}

export function canAffordCosts(run: CurrentRunState, costs?: CostItem[]): boolean {
  if (!costs || costs.length === 0) return false;
  for (const c of costs) {
    if (c.kind === 'coins') {
      if (run.coins < c.amount) return false;
    } else if (getResourceAmount(run, c.id) < c.amount) {
      return false;
    }
  }
  return true;
}

export function spendCosts(run: CurrentRunState, costs: CostItem[]): void {
  for (const c of costs) {
    if (c.kind === 'coins') {
      run.coins -= c.amount;
    } else {
      addResource(run, c.id, -c.amount);
    }
  }
}

export function sumCostItems(lists: CostItem[][]): CostItem[] {
  const byKey = new Map<string, CostItem>();
  for (const list of lists) {
    for (const item of list) {
      const key = item.kind === 'coins' ? 'coins' : `${item.kind}:${item.id}`;
      const existing = byKey.get(key);
      if (existing) {
        existing.amount += item.amount;
      } else {
        byKey.set(key, { ...item });
      }
    }
  }
  return Array.from(byKey.values());
}

export function getSeasonXpRequired(level: number): number {
  return Math.round(30 * Math.pow(1.32, level - 1));
}

export function getPlayerXpRequired(level: number): number {
  const safe = Math.max(1, Math.floor(level));
  return Math.round(10 * Math.pow(1.24, safe - 1) + (safe - 1) * 4);
}

export function getCompanionXpRequired(level: number): number {
  return Math.round(45 * Math.pow(1.45, level - 1));
}

export function addSeasonXp(run: CurrentRunState, xp: number): void {
  run.seasonXp += xp;
  while (run.seasonXp >= getSeasonXpRequired(run.seasonLevel)) {
    run.seasonXp -= getSeasonXpRequired(run.seasonLevel);
    run.seasonLevel += 1;
  }
}

export function addPlayerXp(
  allRun: AllRunState,
  xp: number,
  events?: VisualEvent[],
): void {
  if (xp <= 0) return;
  allRun.playerXp += xp;
  let req = getPlayerXpRequired(allRun.playerLevel);
  while (allRun.playerXp >= req) {
    allRun.playerXp -= req;
    allRun.playerLevel += 1;
    if (events) {
      events.push({ kind: 'level_up', level: allRun.playerLevel });
    }
    req = getPlayerXpRequired(allRun.playerLevel);
  }
}

export function addCompanionXp(allRun: AllRunState, id: CompanionId, xp: number): void {
  if (!isCompanionUnlocked(allRun, id)) return;
  const comp = allRun.companions[id];
  comp.xp += xp;
  while (comp.xp >= getCompanionXpRequired(comp.level)) {
    comp.xp -= getCompanionXpRequired(comp.level);
    comp.level += 1;
  }
}

export function addSolarAmber(allRun: AllRunState, amount: number): void {
  if (amount <= 0) return;
  allRun.solarAmber += amount;
  allRun.totalLifetimeAmber += amount;
}

export function isFairCompleted(allRun: AllRunState, fairId?: FairId): boolean {
  if (!fairId) return true;
  return allRun.completedFairs.includes(fairId);
}

export function isCompanionUnlocked(allRun: AllRunState, id: CompanionId): boolean {
  return isFairCompleted(allRun, COMPANIONS[id].requiresFair);
}

export function getNextFair(allRun: AllRunState): FairId | null {
  for (const id of FAIR_ORDER) {
    if (!allRun.completedFairs.includes(id)) return id;
  }
  return null;
}

export function getResourceCardProgress(allRun: AllRunState, id: ResourceId): {
  count: number;
  tier: number;
  nextThreshold: number | null;
} {
  const isCrop = isCropId(id);
  const count = isCrop
    ? allRun.lifetimeHarvestsByCrop[id]
    : allRun.lifetimeCraftedByGood[id as GoodId];
  const thresholds = isCrop ? CROP_CARD_THRESHOLDS : GOOD_CARD_THRESHOLDS;
  let tier = 0;
  for (const t of thresholds) {
    if (count >= t) tier += 1;
  }
  const nextThreshold = tier < thresholds.length ? thresholds[tier] : null;
  return { count, tier, nextThreshold };
}

export function recordLifetimeResource(
  allRun: AllRunState,
  id: ResourceId,
  delta: number,
  events?: VisualEvent[],
): void {
  const prevTier = getResourceCardProgress(allRun, id).tier;
  if (isCropId(id)) {
    allRun.lifetimeHarvestsByCrop[id] += delta;
  } else {
    allRun.lifetimeCraftedByGood[id] += delta;
  }
  const nextTier = getResourceCardProgress(allRun, id).tier;
  if (
    events &&
    nextTier > prevTier &&
    (allRun.obeliskLevel >= 7 || allRun.highestWaveEver >= HERBARIUM_UNLOCK_WAVE)
  ) {
    events.push({ kind: 'card_tier_up', resourceId: id, tier: nextTier });
  }
}
