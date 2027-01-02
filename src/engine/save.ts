import {
  ACTIVE_ITEM_ORDER,
  BARN_UPGRADE_ORDER,
  BARN_UPGRADES,
  BEE_ORDER,
  BEES,
  BOSSES,
  BEE_UPGRADE_ORDER,
  BEE_UPGRADES,
  BOSS_LESSON_ORDER,
  BOSS_ORDER,
  CLOVER_PIECES,
  CROP_ORDER,
  ITEM_MAX_STACKED_DURATION_SECONDS,
  MARKET_UPGRADE_ORDER,
  MARKET_UPGRADES,
  MAX_WAVE,
  MILL_GOOD_ORDER,
  MILL_UPGRADE_ORDER,
  MILL_UPGRADES,
  PEARL_INTERVAL_SECONDS,
  PLOT_COUNT,
  BUTTERFLY_DURATION_SECONDS,
  PEARL_LOCK_ORDER,
  VILLAGE_PLAN_LEVELS,
  MAX_BOSS_STARS,
  PRESTIGE_UPGRADE_ORDER,
  PRESTIGE_UPGRADES,
  SAVE_VERSION,
  SHOP_UPGRADE_ORDER,
  SHOP_UPGRADES,
  TALENT_ORDER,
  TALENTS,
  UPGRADE_ORDER,
  UPGRADES,
} from './config';
import {
  createInitialState,
  getButterflyMaxPearls,
  getButterflyStockCapacity,
  getFrenzyTarget,
  getGoldenPlotCapacity,
  getWaveQuota,
  getMaxPearlCharges,
  getUnlockedSet,
} from './simulation';
import {
  OLDER_BENCH_VERSION,
  OLDER_HARVEST_VERSION,
  SINGLE_ROW_VERSION,
  splitCoreRows,
  OLDER_STOCK_CAPS,
  convertOlderBench,
  refundHarvestApple,
  refundOlderShop,
} from './olderSaves';
import { deserializeVillage } from './villageSave';
import type {
  ActiveItemId,
  BossId,
  CropId,
  GameState,
  LifetimeCounters,
  PearlLockId,
  PlotStage,
  VillageState,
} from './types';

export const SAVE_STORAGE_KEY = 'epi_ambre_v2_save';
export const SAVE_BACKUP_STORAGE_KEY = 'epi_ambre_v2_save_backup';
const VALID_PLOT_STAGES = new Set<PlotStage>(['growing', 'mature', 'stubble']);

function finiteOr(raw: unknown, fallback: number): number {
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : fallback;
}

/** Plots that Bosses and Prestige tiers gave before the Barn existed. */
function countOlderPlots(defeatedBosses: readonly BossId[], rawPrestige: Record<string, unknown> | undefined): number {
  const won = (['orchard_boar', 'golden_crow'] as const).filter((id) => defeatedBosses.includes(id)).length * 2;
  return ['extra_plot', 'extra_plot_2', 'extra_plot_3', 'extra_plot_4', 'extra_plot_5'].reduce(
    (sum, id) => sum + Math.max(0, Math.min(4, Math.floor(finiteOr(rawPrestige?.[id], 0)))),
    won,
  );
}

/** What already had levels before Pearls opened it stays open. */
function readPearlOpened(raw: unknown, levels: Record<string, number>, village: VillageState): PearlLockId[] {
  const built = (id: PearlLockId) =>
    (['brick', 'stone'] as const).some((plan) =>
      village.lots.some(({ building, level }) => `${building}_${plan}` === id && level >= VILLAGE_PLAN_LEVELS[plan]),
    );
  return PEARL_LOCK_ORDER.filter((id) => (Array.isArray(raw) && raw.includes(id)) || levels[id] > 0 || built(id));
}

function readCrop(raw: unknown): CropId {
  return CROP_ORDER.find((id) => id === raw) ?? 'wheat';
}

export function serializeState(state: GameState): string {
  const now = Date.now();
  state.lastSavedAt = now;
  return JSON.stringify({
    ...state,
    lastSavedAt: now,
  });
}

/** Reads a save of this version or of the three before it, and clamps every field. Any other gives `null`. */
export function deserializeState(raw: string): GameState | null {
  try {
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed || typeof parsed !== 'object') return null;
    const olderBench = parsed.version === OLDER_BENCH_VERSION;
    const older = olderBench || parsed.version === OLDER_HARVEST_VERSION;
    const singleRow = parsed.version === SINGLE_ROW_VERSION || parsed.version === OLDER_HARVEST_VERSION;
    if (parsed.version !== SAVE_VERSION && !older && !singleRow) return null;
    const caps = older ? OLDER_STOCK_CAPS : { crops: Infinity, gold: Infinity, goods: Infinity };

    const fresh = createInitialState();
    let upgrades = { ...fresh.upgrades };
    const rawUpgrades = parsed.upgrades as Record<string, unknown> | undefined;
    for (const id of UPGRADE_ORDER) {
      const n = Math.floor(finiteOr(rawUpgrades?.[id], 0));
      upgrades[id] = Math.max(0, Math.min(UPGRADES[id].maxLevel, n));
    }

    const converted = olderBench ? convertOlderBench(rawUpgrades ?? {}, upgrades) : null;
    if (converted) upgrades = converted.levels;
    if (singleRow) splitCoreRows(upgrades, (id) => Math.max(0, Math.floor(finiteOr(rawUpgrades?.[id], 0))));

    const refundedApples = refundHarvestApple(rawUpgrades ?? {});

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

    const refund = refundOlderShop(rawShop ?? {});

    const millUpgrades = { ...fresh.millUpgrades };
    const rawMillUpgrades = parsed.millUpgrades as Record<string, unknown> | undefined;
    for (const id of MILL_UPGRADE_ORDER) {
      const n = Math.floor(finiteOr(rawMillUpgrades?.[id], 0));
      millUpgrades[id] = Math.max(0, Math.min(MILL_UPGRADES[id].maxLevel, n));
    }

    const marketUpgrades = { ...fresh.marketUpgrades };
    const rawMarket = parsed.marketUpgrades as Record<string, unknown> | undefined;
    for (const id of MARKET_UPGRADE_ORDER) {
      const n = Math.floor(finiteOr(rawMarket?.[id], 0));
      marketUpgrades[id] = Math.max(0, Math.min(MARKET_UPGRADES[id].maxLevel, n));
    }

    const millGoods = { ...fresh.millGoods };
    const totalMillGoods = { ...fresh.totalMillGoods };
    const millStations = { ...fresh.millStations };
    const millActive = { ...fresh.millActive };
    const millProgress = { ...fresh.millProgress };
    const rawMillGoods = parsed.millGoods as Record<string, unknown> | undefined;
    const rawTotalMillGoods = parsed.totalMillGoods as Record<string, unknown> | undefined;
    const rawStations = parsed.millStations as Record<string, unknown> | undefined;
    const rawMillActive = parsed.millActive as Record<string, unknown> | undefined;
    const rawMillProgress = parsed.millProgress as Record<string, unknown> | undefined;
    for (const id of MILL_GOOD_ORDER) {
      const amt = Math.min(caps.goods, Math.max(0, Math.floor(finiteOr(rawMillGoods?.[id], 0))));
      millGoods[id] = amt;
      totalMillGoods[id] = Math.max(amt, Math.floor(finiteOr(rawTotalMillGoods?.[id], amt)));
      millActive[id] =
        typeof rawMillActive?.[id] === 'boolean' ? (rawMillActive[id] as boolean) : fresh.millActive[id];
      // Stations that already worked before they had a price stay open
      millStations[id] = rawStations?.[id] === true || totalMillGoods[id] > 0 || millActive[id];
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
    const rawBarn = parsed.barnUpgrades as Record<string, unknown> | undefined;
    const barnUpgrades = { ...fresh.barnUpgrades };
    for (const id of BARN_UPGRADE_ORDER) {
      const n = Math.floor(finiteOr(rawBarn?.[id], 0));
      barnUpgrades[id] = Math.max(0, Math.min(BARN_UPGRADES[id].maxLevel, n));
    }
    // Saves from before the Barn keep their plots, and the Ram they never met counts as beaten
    if (!rawBarn) {
      barnUpgrades.barn_plot = Math.min(
        BARN_UPGRADES.barn_plot.maxLevel,
        countOlderPlots(defeatedBosses, rawPrestige),
      );
      const passedRam = finiteOr(parsed.bestWave, 1) > BOSSES.barn_ram.wave;
      if (passedRam && defeatedBosses.includes('amber_marmot') && !defeatedBosses.includes('barn_ram')) {
        defeatedBosses.splice(1, 0, 'barn_ram');
      }
    }

    const bees = { ...fresh.bees };
    const rawBees = parsed.bees as Record<string, Record<string, unknown>> | undefined;
    for (const id of BEE_ORDER) {
      const rb = rawBees?.[id];
      if (rb && typeof rb === 'object') {
        bees[id] = {
          unlocked: Boolean(rb.unlocked),
          deployed: Boolean(rb.deployed),
        };
      }
      // Saves made before this bee came with this Boss
      if (!bees[id].unlocked && defeatedBosses.includes(BEES[id].boss)) bees[id] = { unlocked: true, deployed: true };
    }
    const beeUpgrades = { ...fresh.beeUpgrades };
    const rawBeeUpgrades = parsed.beeUpgrades as Record<string, unknown> | undefined;
    for (const id of BEE_UPGRADE_ORDER) {
      const n = Math.floor(finiteOr(rawBeeUpgrades?.[id], 0));
      beeUpgrades[id] = Math.max(0, Math.min(BEE_UPGRADES[id].maxLevel, n));
    }

    const maxWaveUnlocked = Math.max(
      1,
      Math.min(MAX_WAVE, Math.floor(finiteOr(parsed.maxWaveUnlocked, 1))),
    );
    const currentWave = Math.max(
      1,
      Math.min(maxWaveUnlocked, Math.floor(finiteOr(parsed.currentWave, 1))),
    );

    const bestWave = Math.max(
      maxWaveUnlocked,
      Math.min(MAX_WAVE, Math.floor(finiteOr(parsed.bestWave, 1))),
    );
    const bossLessons = BOSS_LESSON_ORDER.filter(
      (id) => Array.isArray(parsed.bossLessons) && parsed.bossLessons.includes(id),
    );
    const bossStars: GameState['bossStars'] = {};
    for (const id of defeatedBosses) {
      const stars = Math.floor(finiteOr(parsed.bossStars?.[id], 0));
      if (stars > 0) bossStars[id] = Math.min(MAX_BOSS_STARS, stars);
    }

    const crops = { ...fresh.crops };
    const totalCrops = { ...fresh.totalCrops };
    for (const id of CROP_ORDER) {
      crops[id] = Math.min(caps.crops, Math.max(0, finiteOr(parsed.crops?.[id], 0)) + (converted?.crops[id] ?? 0));
      if (id === 'apple') crops[id] += refundedApples;
      totalCrops[id] = Math.max(crops[id], finiteOr(parsed.totalCrops?.[id], 0));
    }

    const amber = Math.max(0, Math.floor(finiteOr(parsed.amber, 0)));
    const totalAmber = Math.max(amber, Math.floor(finiteOr(parsed.totalAmber, amber)));
    const gold = Math.min(caps.gold, Math.max(0, Math.floor(finiteOr(parsed.gold, 0))) + (converted?.gold ?? 0));
    const totalGold = Math.max(gold, Math.floor(finiteOr(parsed.totalGold, gold)));
    const prestigeCount = Math.max(0, Math.floor(finiteOr(parsed.prestigeCount, 0)));
    const pearls = Math.max(0, Math.floor(finiteOr(parsed.pearls, 0))) + refund;
    const totalPearls = Math.max(pearls, Math.floor(finiteOr(parsed.totalPearls, pearls)));
    const talents = { ...fresh.talents };
    const rawTalents = parsed.talents as Record<string, unknown> | undefined;
    for (const id of TALENT_ORDER) {
      const n = Math.floor(finiteOr(rawTalents?.[id], 0));
      talents[id] = Math.max(0, Math.min(TALENTS[id].maxLevel, n));
    }
    const cloverPieces = Math.max(0, Math.min(CLOVER_PIECES - 1, Math.floor(finiteOr(parsed.cloverPieces, 0))));
    const talentPoints = Math.max(0, Math.floor(finiteOr(parsed.talentPoints, 0)));
    const totalTalentPoints = Math.max(talentPoints, Math.floor(finiteOr(parsed.totalTalentPoints, talentPoints)));
    const village = deserializeVillage(parsed.village);
    const maxPearlCharges = getMaxPearlCharges({ shopUpgrades, village });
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
    const rawItemStock = parsed.itemStock as Record<string, unknown> | undefined;
    const rawItemActive = parsed.itemActiveTimers as Record<string, unknown> | undefined;
    for (const id of ACTIVE_ITEM_ORDER) {
      itemStock[id] = Math.max(0, Math.floor(finiteOr(rawItemStock?.[id], 0)));
      itemActiveTimers[id] = Math.max(
        0,
        Math.min(ITEM_MAX_STACKED_DURATION_SECONDS, finiteOr(rawItemActive?.[id], 0)),
      );
    }

    const validItemSet = new Set<ActiveItemId>(ACTIVE_ITEM_ORDER);
    const lifetime = { ...fresh.lifetime };
    const rawLifetime = parsed.lifetime as Record<string, unknown> | undefined;
    for (const key of Object.keys(lifetime) as (keyof LifetimeCounters)[]) {
      lifetime[key] = Math.max(0, finiteOr(rawLifetime?.[key], 0));
    }

    const unlockedSet = getUnlockedSet(barnUpgrades.barn_plot);
    const plots =
      Array.isArray(parsed.plots) && parsed.plots.length === PLOT_COUNT
        ? parsed.plots.map((p, i) => {
            const crop = readCrop(p?.crop);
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
              golden: Boolean(p?.golden),
              beeWatered: Boolean(p?.beeWatered),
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
      bestWave,
      harvestedDepth: Math.max(0, Math.min(MAX_WAVE + 1, finiteOr(parsed.harvestedDepth, 0))),
      ripenSeconds: Math.max(0, finiteOr(parsed.ripenSeconds, 0)),
      waveProgress: Math.max(0, Math.floor(finiteOr(parsed.waveProgress, 0))),
      autoAdvanceWave: parsed.autoAdvanceWave ?? true,
      crops,
      totalCrops,
      gold,
      totalGold,
      totalReaped: Math.max(0, Math.floor(finiteOr(parsed.totalReaped, 0))),
      bestCombo: Math.max(0, Math.floor(finiteOr(parsed.bestCombo, 0))),
      harvestCombo: 0,
      harvestComboTimer: 0,
      lastReapedTile: null,
      frenzyCharge: Math.max(0, Math.floor(finiteOr(parsed.frenzyCharge, 0))),
      frenzyTimer: 0,
      bloomCombo: 0,
      bloomComboTimer: 0,
      runLevel,
      runXp,
      amber,
      totalAmber,
      prestigeCount,
      pearls,
      totalPearls,
      cloverPieces,
      talentPoints,
      totalTalentPoints,
      talents,
      pearlCharges,
      pearlTimer,
      beeTimer: 0,
      beeTargetTile: null,
      watererTimer: 0,
      watererTargetTile: null,
      bees,
      beeUpgrades,
      itemStock,
      itemActiveTimers,
      millGoods,
      totalMillGoods,
      millActive,
      millStations,
      millProgress,
      defeatedBosses,
      bossLessons,
      bossStars,
      upgrades,
      prestigeUpgrades,
      shopUpgrades,
      millUpgrades,
      barnUpgrades,
      marketUpgrades,
      village,
      pearlOpened: readPearlOpened(parsed.pearlOpened, { ...beeUpgrades, ...millUpgrades }, village),
      plots,
      lifetime,
      settings: {
        soundEnabled: parsed.settings?.soundEnabled ?? true,
        reducedMotion: parsed.settings?.reducedMotion ?? false,
        hapticsEnabled: parsed.settings?.hapticsEnabled ?? true,
      },
      lastSavedAt: Math.max(0, finiteOr(parsed.lastSavedAt, Date.now())),
    };

    restored.waveProgress = Math.min(
      restored.waveProgress,
      getWaveQuota(restored, restored.maxWaveUnlocked),
    );
    restored.frenzyCharge = Math.min(restored.frenzyCharge, getFrenzyTarget(restored));

    if (Array.isArray(parsed.goldenPlots)) {
      restored.goldenPlots = [...new Set(parsed.goldenPlots)]
        .filter((index) => unlockedSet.has(index))
        .slice(0, getGoldenPlotCapacity(restored));
    }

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
          pearls: Math.max(0, Math.min(getButterflyMaxPearls(restored), Math.floor(finiteOr(b.pearls, 0)))),
          golden: Boolean(b.golden),
          waiting: true,
        }));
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
 * Loads the current save. One from another version, converted or not, and a corrupted one are copied
 * to a backup slot first, because the fresh game that follows overwrites the main slot.
 */
export function loadFromLocalStorage(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const state = deserializeState(raw);
    if (!state || JSON.parse(raw).version !== SAVE_VERSION) localStorage.setItem(SAVE_BACKUP_STORAGE_KEY, raw);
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
