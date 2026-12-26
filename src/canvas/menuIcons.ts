// Dedicated 24x24 Neo-Pixel Art menu & upgrade emblem registry with shared drawer cache.

import type { BenchUpgradeId, MenuIconId, WorkshopUpgradeId } from '../engine/types';
import {
  drawAstralEdgeIcon,
  drawBasketIcon,
  drawChainEdgeIcon,
  drawGiantCompostIcon,
  drawGoldenManureIcon,
  drawHarvestRhythmIcon,
  drawHarvestYieldIcon,
  drawMillStoneIcon,
  drawScytheUpgradeIcon,
  drawSharpEdgeIcon,
  drawWateringIcon,
} from './icons/benchIcons';
import {
  drawAlmanacIcon,
  drawAmberIcon,
  drawBenchIcon,
  drawFairsIcon,
  drawHerbariumIcon,
  drawMarketIcon,
  drawMilestonesIcon,
  drawMillIcon,
  drawObeliskIcon,
  drawPrestigeIcon,
  drawSeasonsIcon,
  drawSettingsIcon,
} from './icons/hubIcons';
import {
  drawAutoBenchIcon,
  drawAutoLoopIcon,
  drawBeeUpgradeIcon,
  drawButterflyWingsIcon,
  drawCrossScytheIcon,
  drawMarketScaleIcon,
  drawMerchantBellIcon,
  drawMillSacksIcon,
  drawMillerCraftIcon,
  drawPlotSizeIcon,
  drawSprinklerIcon,
} from './icons/workshopIcons';

export type { MenuIconId };

type IconDrawer = () => string;

const HUB_DRAWERS: Record<MenuIconId, IconDrawer> = {
  bench: drawBenchIcon,
  obelisk: drawObeliskIcon,
  mill: drawMillIcon,
  market: drawMarketIcon,
  milestones: drawMilestonesIcon,
  fairs: drawFairsIcon,
  almanac: drawAlmanacIcon,
  herbarium: drawHerbariumIcon,
  prestige: drawPrestigeIcon,
  amber: drawAmberIcon,
  seasons: drawSeasonsIcon,
  settings: drawSettingsIcon,
};

const BENCH_DRAWERS: Record<BenchUpgradeId, IconDrawer> = {
  scythe: drawScytheUpgradeIcon,
  watering: drawWateringIcon,
  harvest_yield: drawHarvestYieldIcon,
  basket: drawBasketIcon,
  mill_stone: drawMillStoneIcon,
  sharp_edge: drawSharpEdgeIcon,
  giant_compost: drawGiantCompostIcon,
  golden_manure: drawGoldenManureIcon,
  harvest_rhythm: drawHarvestRhythmIcon,
  chain_edge: drawChainEdgeIcon,
  astral_edge: drawAstralEdgeIcon,
};

const WORKSHOP_DRAWERS: Record<WorkshopUpgradeId, IconDrawer> = {
  plot_size: drawPlotSizeIcon,
  apiary_hives: drawBeeUpgradeIcon,
  mill_silos: drawMillSacksIcon,
  cross_scythe: drawCrossScytheIcon,
  area_watering: drawWateringIcon,
  miller_craft: drawMillerCraftIcon,
  market_scale: drawMarketScaleIcon,
  special_resonance: drawGoldenManureIcon,
  giant_fertilizer: drawGiantCompostIcon,
  golden_pollen: drawGoldenManureIcon,
  amber_sap: drawAmberIcon,
  auto_mill_loop: drawAutoLoopIcon,
  auto_sprinkler: drawSprinklerIcon,
  auto_bench: drawAutoBenchIcon,
  merchant_bell: drawMerchantBellIcon,
  butterfly_wings: drawButterflyWingsIcon,
};

// Shared cache keyed by drawer function so reused icons only encode PNG once.
const drawerUrlCache = new WeakMap<IconDrawer, string>();

function resolveIconUrl(drawer: IconDrawer): string {
  if (typeof document === 'undefined') return '';
  const cached = drawerUrlCache.get(drawer);
  if (cached !== undefined) return cached;
  const url = drawer();
  drawerUrlCache.set(drawer, url);
  return url;
}

export function getMenuIconUrl(id: MenuIconId): string {
  return resolveIconUrl(HUB_DRAWERS[id]);
}

export function getBenchUpgradeIconUrl(id: BenchUpgradeId): string {
  return resolveIconUrl(BENCH_DRAWERS[id]);
}

export function getWorkshopUpgradeIconUrl(id: WorkshopUpgradeId): string {
  return resolveIconUrl(WORKSHOP_DRAWERS[id]);
}
