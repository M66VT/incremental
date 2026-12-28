import {
  ACTIVE_ITEM_ORDER,
  BEE_MAX_LEVEL,
  BEE_ORDER,
  BOSS_ORDER,
  ITEM_MAX_STACKED_DURATION_SECONDS,
  MARKET_CONTRACT_GOLD_RATIO,
  MARKET_CONTRACT_SLOTS,
  MAX_WAVE_ZONE_1,
  MILL_GOOD_ORDER,
  MILL_UPGRADE_ORDER,
  MILL_UPGRADES,
  PEARL_INTERVAL_SECONDS,
  PLOT_COUNT,
  BUTTERFLY_DURATION_SECONDS,
  PRESTIGE_UPGRADE_ORDER,
  PRESTIGE_UPGRADES,
  SAVE_VERSION,
  SHOP_UPGRADE_ORDER,
  SHOP_UPGRADES,
  UPGRADE_ORDER,
  UPGRADES,
} from './config';
import {
  createInitialState,
  ensureMarketContracts,
  getButterflyStockCapacity,
  getMarketSellValue,
  getMaxPearlChargesAtLevel,
  getUnlockedSet,
} from './simulation';
import type {
  ActiveItemId,
  BossId,
  CropId,
  GameState,
  LifetimeCounters,
  MarketContract,
  PlotStage,
  UpgradeId,
} from './types';

export const SAVE_STORAGE_KEY = 'epi_ambre_v2_save';
export const SAVE_BACKUP_STORAGE_KEY = 'epi_ambre_v2_save_backup';
const ACCEPTED_VERSIONS = new Set<number>([
  SAVE_VERSION,
  215,
  214,
  213,
  212,
  211,
  210,
  209,
  208,
  207,
  206,
  205,
  204,
  203,
  202,
  201,
  200,
]);

const VALID_PLOT_STAGES = new Set<PlotStage>(['growing', 'mature', 'stubble']);

function finiteOr(raw: unknown, fallback: number): number {
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : fallback;
}

export function serializeState(state: GameState): string {
  const now = Date.now();
  state.lastSavedAt = now;
  return JSON.stringify({
    ...state,
    version: SAVE_VERSION,
    lastSavedAt: now,
  });
}

export function deserializeState(raw: string): GameState | null {
  try {
    const parsed = JSON.parse(raw) as Partial<GameState> & {
      wheat?: number;
      totalWheat?: number;
    };
    if (!parsed || typeof parsed !== 'object' || !ACCEPTED_VERSIONS.has(parsed.version ?? -1)) {
      return null;
    }

    const fresh = createInitialState();
    const upgrades = { ...fresh.upgrades };
    const rawUpgrades = parsed.upgrades as Record<string, unknown> | undefined;
    const legacyMap: Partial<Record<UpgradeId, string>> = {
      scythe_damage: 'scythe',
      water_power: 'watering',
      harvest_yield: 'soil',
    };
    for (const id of UPGRADE_ORDER) {
      const legacyKey = legacyMap[id];
      const rawVal = rawUpgrades?.[id] ?? (legacyKey ? rawUpgrades?.[legacyKey] : 0);
      const n = Math.floor(finiteOr(rawVal, 0));
      upgrades[id] = Math.max(0, Math.min(UPGRADES[id].maxLevel, n));
    }

    const prestigeUpgrades = { ...fresh.prestigeUpgrades };
    const rawPrestige = parsed.prestigeUpgrades as Record<string, unknown> | undefined;
    for (const id of PRESTIGE_UPGRADE_ORDER) {
      const n = Math.floor(finiteOr(rawPrestige?.[id], 0));
      prestigeUpgrades[id] = Math.max(0, Math.min(PRESTIGE_UPGRADES[id].maxLevel, n));
    }

    const shopUpgrades = { ...fresh.shopUpgrades };
    const rawShop = parsed.shopUpgrades as Record<string, unknown> | undefined;
    for (const id of SHOP_UPGRADE_ORDER) {
      const n = Math.floor(finiteOr(rawShop?.[id], 0));
      shopUpgrades[id] = Math.max(0, Math.min(SHOP_UPGRADES[id].maxLevel, n));
    }

    const millUpgrades = { ...fresh.millUpgrades };
    const rawMillUpgrades = parsed.millUpgrades as Record<string, unknown> | undefined;
    for (const id of MILL_UPGRADE_ORDER) {
      const n = Math.floor(finiteOr(rawMillUpgrades?.[id], 0));
      millUpgrades[id] = Math.max(0, Math.min(MILL_UPGRADES[id].maxLevel, n));
    }

    const millGoods = { ...fresh.millGoods };
    const totalMillGoods = { ...fresh.totalMillGoods };
    const millActive = { ...fresh.millActive };
    const millProgress = { ...fresh.millProgress };
    const rawMillGoods = parsed.millGoods as Record<string, unknown> | undefined;
    const rawTotalMillGoods = parsed.totalMillGoods as Record<string, unknown> | undefined;
    const rawMillActive = parsed.millActive as Record<string, unknown> | undefined;
    const rawMillProgress = parsed.millProgress as Record<string, unknown> | undefined;
    for (const id of MILL_GOOD_ORDER) {
      const amt = Math.max(0, Math.floor(finiteOr(rawMillGoods?.[id], 0)));
      millGoods[id] = amt;
      totalMillGoods[id] = Math.max(amt, Math.floor(finiteOr(rawTotalMillGoods?.[id], amt)));
      millActive[id] =
        typeof rawMillActive?.[id] === 'boolean' ? (rawMillActive[id] as boolean) : fresh.millActive[id];
      millProgress[id] = Math.max(0, finiteOr(rawMillProgress?.[id], 0));
    }

    const validBossSet = new Set<BossId>(BOSS_ORDER);
    const defeatedBosses: BossId[] = Array.isArray(parsed.defeatedBosses)
      ? Array.from(
          new Set(
            parsed.defeatedBosses.filter((b): b is BossId => validBossSet.has(b as BossId)),
          ),
        )
      : [];

    const bees = {
      reaper: { ...fresh.bees.reaper },
      waterer: { ...fresh.bees.waterer },
    };
    const rawBees = parsed.bees as Record<string, Record<string, unknown>> | undefined;
    for (const id of BEE_ORDER) {
      const rb = rawBees?.[id];
      if (rb && typeof rb === 'object') {
        bees[id] = {
          unlocked: Boolean(rb.unlocked),
          level: Math.max(1, Math.min(BEE_MAX_LEVEL, Math.floor(finiteOr(rb.level, 1)))),
          xp: Math.max(0, Math.floor(finiteOr(rb.xp, 0))),
          deployed: Boolean(rb.deployed),
        };
      }
    }
    // Migrate legacy v215 Shop Bee upgrades into Reaper Bee auto-XP level if golden_crow defeated
    const legacyBeeLvl =
      Math.floor(finiteOr(rawShop?.shop_bee_damage, 0)) +
      Math.floor(finiteOr(rawShop?.shop_bee_speed, 0));
    if (defeatedBosses.includes('golden_crow') && !bees.reaper.unlocked) {
      bees.reaper.unlocked = true;
      bees.reaper.deployed = true;
      if (legacyBeeLvl > 0) {
        bees.reaper.level = Math.max(bees.reaper.level, Math.min(BEE_MAX_LEVEL, 1 + legacyBeeLvl));
      }
    }

    const maxWaveUnlocked = Math.max(
      1,
      Math.min(MAX_WAVE_ZONE_1, Math.floor(finiteOr(parsed.maxWaveUnlocked, 1))),
    );
    const currentWave = Math.max(
      1,
      Math.min(maxWaveUnlocked, Math.floor(finiteOr(parsed.currentWave, 1))),
    );

    const wheat = Math.max(
      0,
      Math.floor(finiteOr(parsed.crops?.wheat, finiteOr(parsed.wheat, 0))),
    );
    const apple = Math.max(0, Math.floor(finiteOr(parsed.crops?.apple, 0)));
    const totalWheat = Math.max(
      wheat,
      Math.floor(finiteOr(parsed.totalCrops?.wheat, finiteOr(parsed.totalWheat, wheat))),
    );
    const totalApple = Math.max(apple, Math.floor(finiteOr(parsed.totalCrops?.apple, apple)));

    const runWheat = Math.max(
      0,
      Math.floor(finiteOr(parsed.runCropsHarvested?.wheat, totalWheat)),
    );
    const runApple = Math.max(
      0,
      Math.floor(finiteOr(parsed.runCropsHarvested?.apple, totalApple)),
    );

    const amber = Math.max(0, Math.floor(finiteOr(parsed.amber, 0)));
    const totalAmber = Math.max(amber, Math.floor(finiteOr(parsed.totalAmber, amber)));
    const gold = Math.max(0, Math.floor(finiteOr(parsed.gold, 0)));
    const totalGold = Math.max(gold, Math.floor(finiteOr(parsed.totalGold, gold)));
    const prestigeCount = Math.max(0, Math.floor(finiteOr(parsed.prestigeCount, 0)));
    const pearls = Math.max(0, Math.floor(finiteOr(parsed.pearls, 0)));
    const totalPearls = Math.max(pearls, Math.floor(finiteOr(parsed.totalPearls, pearls)));
    const maxPearlCharges = getMaxPearlChargesAtLevel(shopUpgrades.shop_capacity);
    const pearlCharges = Math.max(
      0,
      Math.min(maxPearlCharges, Math.floor(finiteOr(parsed.pearlCharges, 0))),
    );
    const pearlTimer =
      pearlCharges >= maxPearlCharges
        ? 0
        : Math.max(0, Math.min(PEARL_INTERVAL_SECONDS, finiteOr(parsed.pearlTimer, 0)));
    const runLevel = Math.max(1, Math.floor(finiteOr(parsed.runLevel, 1)));
    const runXp = Math.max(0, Math.floor(finiteOr(parsed.runXp, 0)));

    const itemStock = { ...fresh.itemStock };
    const itemActiveTimers = { ...fresh.itemActiveTimers };
    const rawItemStock = (parsed.itemStock ??
      (parsed as { itemCharges?: Record<string, unknown> }).itemCharges) as
      | Record<string, unknown>
      | undefined;
    const rawItemActive = parsed.itemActiveTimers as Record<string, unknown> | undefined;
    for (const id of ACTIVE_ITEM_ORDER) {
      itemStock[id] = Math.max(0, Math.floor(finiteOr(rawItemStock?.[id], 0)));
      itemActiveTimers[id] = Math.max(
        0,
        Math.min(ITEM_MAX_STACKED_DURATION_SECONDS, finiteOr(rawItemActive?.[id], 0)),
      );
    }

    const validItemSet = new Set<ActiveItemId>(ACTIVE_ITEM_ORDER);
    const marketContracts: MarketContract[] = [];
    if (Array.isArray(parsed.marketContracts)) {
      for (const rawC of parsed.marketContracts) {
        if (!rawC || typeof rawC !== 'object') continue;
        const c = rawC as Partial<MarketContract>;
        const crop: CropId = c.crop === 'apple' ? 'apple' : 'wheat';
        const quantity = Math.max(1, Math.floor(finiteOr(c.quantity, 0)));
        const rewardItem: ActiveItemId = validItemSet.has(c.rewardItem as ActiveItemId)
          ? (c.rewardItem as ActiveItemId)
          : 'wide_scythe';
        const goldReward = Math.max(
          1,
          Math.floor(
            finiteOr(
              c.goldReward,
              Math.round(getMarketSellValue(crop, quantity) * MARKET_CONTRACT_GOLD_RATIO),
            ),
          ),
        );
        const id = Math.max(1, Math.floor(finiteOr(c.id, marketContracts.length + 1)));
        marketContracts.push({ id, crop, quantity, rewardItem, goldReward });
        if (marketContracts.length >= MARKET_CONTRACT_SLOTS) break;
      }
    }

    const contractsCompletedRun = Math.max(
      0,
      Math.floor(finiteOr(parsed.contractsCompletedRun, 0)),
    );
    const contractsCompletedTotal = Math.max(
      contractsCompletedRun,
      Math.floor(finiteOr(parsed.contractsCompletedTotal, contractsCompletedRun)),
    );
    const maxContractId = marketContracts.reduce((m, c) => Math.max(m, c.id), 0);
    const nextContractId = Math.max(
      maxContractId + 1,
      Math.floor(finiteOr(parsed.nextContractId, maxContractId + 1)),
    );

    const lifetime = { ...fresh.lifetime };
    const rawLifetime = parsed.lifetime as Record<string, unknown> | undefined;
    for (const key of Object.keys(lifetime) as (keyof LifetimeCounters)[]) {
      lifetime[key] = Math.max(0, finiteOr(rawLifetime?.[key], 0));
    }

    const unlockedSet = getUnlockedSet(prestigeUpgrades.extra_plot);
    const plots =
      Array.isArray(parsed.plots) && parsed.plots.length === PLOT_COUNT
        ? parsed.plots.map((p, i) => {
            const crop: CropId = p?.crop === 'apple' ? 'apple' : 'wheat';
            return {
              ...fresh.plots[i],
              ...p,
              index: i,
              unlocked: unlockedSet.has(i),
              crop,
              stage: VALID_PLOT_STAGES.has(p?.stage) ? p.stage : 'growing',
              wetness: Math.max(0, Math.min(1, finiteOr(p?.wetness, 0))),
              hp: Math.max(0, finiteOr(p?.hp, fresh.plots[i].maxHp)),
              maxHp: Math.max(1, finiteOr(p?.maxHp, fresh.plots[i].maxHp)),
              giant: Boolean(p?.giant),
              growth: Math.max(0, finiteOr(p?.growth, 0)),
              maxGrowth: Math.max(0.5, finiteOr(p?.maxGrowth, fresh.plots[i].maxGrowth)),
              playerHits: Math.max(0, Math.floor(finiteOr(p?.playerHits, 0))),
              stubbleTimer: Math.max(0, finiteOr(p?.stubbleTimer, 0)),
            };
          })
        : fresh.plots;

    const restored: GameState = {
      ...fresh,
      currentWave,
      maxWaveUnlocked,
      waveProgress: Math.max(0, Math.floor(finiteOr(parsed.waveProgress, 0))),
      autoAdvanceWave: parsed.autoAdvanceWave ?? true,
      crops: { wheat, apple },
      runCropsHarvested: { wheat: runWheat, apple: runApple },
      totalCrops: { wheat: totalWheat, apple: totalApple },
      gold,
      totalGold,
      totalReaped: Math.max(0, Math.floor(finiteOr(parsed.totalReaped, 0))),
      bestCombo: Math.max(0, Math.floor(finiteOr(parsed.bestCombo, 0))),
      harvestCombo: 0,
      harvestComboTimer: 0,
      lastReapedTile: null,
      bloomCombo: 0,
      bloomComboTimer: 0,
      runLevel,
      runXp,
      amber,
      totalAmber,
      prestigeCount,
      pearls,
      totalPearls,
      pearlCharges,
      pearlTimer,
      beeTimer: 0,
      beeTargetTile: null,
      bees,
      itemStock,
      itemActiveTimers,
      marketContracts,
      contractsCompletedRun,
      contractsCompletedTotal,
      nextContractId,
      millGoods,
      totalMillGoods,
      millActive,
      millProgress,
      defeatedBosses,
      upgrades,
      prestigeUpgrades,
      shopUpgrades,
      millUpgrades,
      plots,
      lifetime,
      settings: {
        soundEnabled: parsed.settings?.soundEnabled ?? true,
        reducedMotion: parsed.settings?.reducedMotion ?? false,
        // Older saves had one switch for both: keep vibration off for those who reduced motion.
        hapticsEnabled: parsed.settings?.hapticsEnabled ?? !parsed.settings?.reducedMotion,
      },
      lastSavedAt: Math.max(0, finiteOr(parsed.lastSavedAt, Date.now())),
    };

    // Those on the field when the game closed all wait, as when the game is only hidden
    if (Array.isArray(parsed.butterflies)) {
      restored.butterflies = parsed.butterflies
        .filter((b) => b && validItemSet.has(b.rewardItem))
        .slice(0, getButterflyStockCapacity(restored))
        .map((b) => ({
          x: Math.max(0, Math.min(1, finiteOr(b.x, 0.5))),
          y: Math.max(0, Math.min(1, finiteOr(b.y, 0.5))),
          vx: Math.max(-0.05, Math.min(0.05, finiteOr(b.vx, 0.05))),
          vy: Math.max(-0.02, Math.min(0.02, finiteOr(b.vy, 0.01))),
          timeLeft: BUTTERFLY_DURATION_SECONDS,
          rewardItem: b.rewardItem,
          waiting: true,
        }));
    }

    if (restored.defeatedBosses.includes('golden_crow')) {
      ensureMarketContracts(restored);
    }

    return restored;
  } catch {
    return null;
  }
}

export function saveToLocalStorage(state: GameState): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, serializeState(state));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

/**
 * Loads the current save. An unreadable one (corrupted, or written by a newer version) is copied
 * to a backup slot first, because the fresh game that follows overwrites the main slot.
 */
export function loadFromLocalStorage(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const state = deserializeState(raw);
    if (!state) localStorage.setItem(SAVE_BACKUP_STORAGE_KEY, raw);
    return state;
  } catch {
    return null;
  }
}

export function loadBackupSave(): string | null {
  try {
    return localStorage.getItem(SAVE_BACKUP_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function clearLocalStorageSave(): void {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
