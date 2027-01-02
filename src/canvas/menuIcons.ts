import type {
  ActiveItemId,
  BarnUpgradeId,
  MarketUpgradeId,
  BeeId,
  BeeUpgradeId,
  BossId,
  MenuIconId,
  MillGoodId,
  MillUpgradeId,
  PrestigeUpgradeId,
  ShopUpgradeId,
  TalentBranchId,
  TalentId,
  UpgradeId,
  VillageBuildingId,
  VillageMaterialId,
} from '../engine/types';
import {
  drawCompoteIcon,
  drawJamIcon,
  drawMillAmberIcon,
  drawMillBeeIcon,
  drawMillDoubleIcon,
  drawMillGiantIcon,
  drawMillGrowthIcon,
  drawMillItemsIcon,
  drawMillOfflineIcon,
  drawMillVatIcon,
  drawMillSavingIcon,
  drawSoupIcon,
  drawSyrupIcon,
  drawTartIcon,
  drawTurnoverIcon,
} from './icons/mill';
import {
  drawMillFeastIcon,
  drawMillGoldenIcon,
  drawMillInfusionIcon,
  drawMillLunchIcon,
  drawMillNectarIcon,
  drawMillThunderIcon,
  drawMillWaxIcon,
  drawStewIcon,
  drawTeaIcon,
} from './icons/lateMill';
import {
  drawBossIcon,
  drawBrambleHedgehogIcon,
  drawPondToadIcon,
  drawMerchantBadgerIcon,
  drawCopperFoxIcon,
  drawGoldenCrowIcon,
  drawGranaryRatKingIcon,
  drawBarnRamIcon,
  drawOrchardBoarIcon,
} from './icons/bosses';
import {
  drawAmberDragonIcon,
  drawCursedScarecrowIcon,
  drawEmberSalamanderIcon,
  drawFrostBearIcon,
  drawGildedStagIcon,
  drawHornetQueenIcon,
  drawHourglassOwlIcon,
  drawIronMoleIcon,
  drawMistWolfIcon,
  drawSilkSpiderIcon,
  drawStoneTortoiseIcon,
  drawStormHeronIcon,
} from './icons/lateBosses';
import {
  drawGleanerShareIcon,
  drawGoldenPlotIcon,
  drawPrestigeAmberIcon,
  drawPrestigeBeeIcon,
  drawPrestigeFrenzyIcon,
  drawPrestigeGoldenIcon,
  drawPrestigeMemoryIcon,
  drawPrestigeYieldIcon,
  drawQueenPowerIcon,
  drawShopGoldIcon,
} from './icons/lateUpgrades';
import {
  drawBigDropIcon,
  drawButterflyLureIcon,
  drawCriticalStingIcon,
  drawDoubleGleaningIcon,
  drawFertileDewIcon,
  drawRoyalSwarmIcon,
} from './icons/lateBees';
import {
  drawComboCapIcon,
  drawComboTimeIcon,
  drawDeepSpringIcon,
  drawFrenzyArdorIcon,
  drawLongMemoryIcon,
  drawNacreIcon,
  drawSecondWindIcon,
  drawZealIcon,
} from './icons/latePrestige';
import {
  drawBeeDamageIcon,
  drawBeeSpeedIcon,
  drawWatererPowerIcon,
  drawWatererSpeedIcon,
  drawBreadIcon,
  drawButterflyIcon,
  drawDewVialSprite,
  drawFlourIcon,
  drawGiantDewIcon,
  drawMillCritDmgIcon,
  drawMillCritIcon,
  drawMillSpeedIcon,
  drawRoyalNectarIcon,
  drawSunHourglassIcon,
  drawWatererBeeIcon,
  drawWideScytheIcon,
} from './icons/items';
import {
  drawAmberCrystalIcon,
  drawBenchIcon,
  drawDockFarmIcon,
  drawDockMenuIcon,
  drawGoldCoinIcon,
  drawHiveHubIcon,
  drawMarketIcon,
  drawMillHubIcon,
  drawPearlIcon,
  drawBarnIcon,
  drawPlanIcon,
  drawSettingsIcon,
  drawStatsIcon,
} from './icons/navigation';
import {
  drawAppleBeeIcon,
  drawAppleXpIcon,
  drawBladeTemperIcon,
  drawExtraPlotIcon,
  drawGiantCropIcon,
  drawHarvestYieldIcon,
  drawOrchardHarvestIcon,
  drawPrestigeComboIcon,
  drawPrestigeSweepIcon,
  drawPrestigeDamageIcon,
  drawPrestigeWaterIcon,
  drawPrestigeXpIcon,
  drawScytheDamageIcon,
  drawShopBeeIcon,
  drawShopCapacityIcon,
  drawShopDamageIcon,
  drawShopStallIcon,
  drawShopWaterIcon,
  drawWaterPowerIcon,
  drawWaterSplashIcon,
  drawComboWindowIcon,
  drawDampSoilIcon,
  drawSaleGoldIcon,
  drawRelentlessIcon,
  drawWideCutIcon,
} from './icons/upgrades';
import {
  drawCloverPieceIcon,
  drawFortuneBranchIcon,
  drawHarvestBranchIcon,
  drawMillCloverIcon,
  drawNatureBranchIcon,
  drawShopTalentIcon,
  drawTalentBladeIcon,
  drawTalentComboIcon,
  drawTalentHarvestIcon,
  drawTalentPointIcon,
  drawTalentTreeIcon,
} from './icons/talents';
import { drawClayIcon, drawIronIcon, drawVillageIcon, drawWoodIcon } from './icons/village';
import { bakeBee } from './sprites/bees';
import { getBuildingBox, getBuildingLook, getBuildingSprite } from './village/buildings';

const HUB_DRAWERS: Record<MenuIconId, () => string> = {
  bench: drawBenchIcon,
  prestige: drawAmberCrystalIcon,
  shop: drawShopStallIcon,
  talents: drawTalentTreeIcon,
  hive: drawHiveHubIcon,
  market: drawMarketIcon,
  mill: drawMillHubIcon,
  barn: drawBarnIcon,
  village: drawVillageIcon,
  plan: drawPlanIcon,
  stats: drawStatsIcon,
  settings: drawSettingsIcon,
};

const UPGRADE_DRAWERS: Record<UpgradeId, () => string> = {
  scythe_damage: drawScytheDamageIcon,
  scythe_apple: drawScytheDamageIcon,
  scythe_berry: drawScytheDamageIcon,
  scythe_grape: drawScytheDamageIcon,
  scythe_lotus: drawScytheDamageIcon,
  water_power: drawWaterPowerIcon,
  water_apple: drawWaterPowerIcon,
  water_berry: drawWaterPowerIcon,
  water_grape: drawWaterPowerIcon,
  harvest_yield: drawHarvestYieldIcon,
  harvest_pumpkin: drawHarvestYieldIcon,
  harvest_mushroom: drawHarvestYieldIcon,
  harvest_lotus: drawHarvestYieldIcon,
  giant_chance: drawGiantCropIcon,
  butterfly_chance: drawButterflyIcon,
  water_splash: drawWaterSplashIcon,
  apple_xp: drawAppleXpIcon,
  crit_chance: drawMillCritIcon,
  crit_power: drawMillCritDmgIcon,
  relentless: drawRelentlessIcon,
  combo_window: drawComboWindowIcon,
};

const PRESTIGE_UPGRADE_DRAWERS: Record<PrestigeUpgradeId, () => string> = {
  prestige_combo: drawPrestigeComboIcon,
  prestige_damage: drawPrestigeDamageIcon,
  prestige_water: drawPrestigeWaterIcon,
  prestige_xp: drawPrestigeXpIcon,
  prestige_giant: drawGiantCropIcon,
  prestige_butterfly: drawButterflyIcon,
  prestige_splash: drawWaterSplashIcon,
  prestige_sweep: drawPrestigeSweepIcon,
  prestige_yield: drawPrestigeYieldIcon,
  prestige_memory: drawPrestigeMemoryIcon,
  prestige_golden: drawPrestigeGoldenIcon,
  prestige_frenzy: drawPrestigeFrenzyIcon,
  prestige_ardor: drawFrenzyArdorIcon,
  prestige_combo_time: drawComboTimeIcon,
  prestige_combo_cap: drawComboCapIcon,
  prestige_second_wind: drawSecondWindIcon,
  prestige_nacre: drawNacreIcon,
  prestige_spring: drawDeepSpringIcon,
  prestige_long_memory: drawLongMemoryIcon,
  prestige_zeal: drawZealIcon,
  prestige_bee: drawPrestigeBeeIcon,
  prestige_amber: drawPrestigeAmberIcon,
  prestige_golden_plot: drawGoldenPlotIcon,
};

const MARKET_UPGRADE_DRAWERS: Record<MarketUpgradeId, () => string> = {
  market_basket: drawOrchardHarvestIcon,
  market_blade: drawBladeTemperIcon,
  market_sale: drawSaleGoldIcon,
};

const BARN_UPGRADE_DRAWERS: Record<BarnUpgradeId, () => string> = {
  barn_plot: drawExtraPlotIcon,
};

const SHOP_UPGRADE_DRAWERS: Record<ShopUpgradeId, () => string> = {
  shop_damage: drawShopDamageIcon,
  shop_water: drawShopWaterIcon,
  shop_gold: drawShopGoldIcon,
  shop_capacity: drawShopCapacityIcon,
  shop_talent: drawShopTalentIcon,
};

const TALENT_DRAWERS: Record<TalentId, () => string> = {
  talent_blade: drawTalentBladeIcon,
  talent_harvest: drawTalentHarvestIcon,
  talent_combo: drawTalentComboIcon,
};

const BEE_UPGRADE_DRAWERS: Record<BeeUpgradeId, () => string> = {
  bee_vigor: drawAppleBeeIcon,
  bee_damage: drawBeeDamageIcon,
  bee_speed: drawBeeSpeedIcon,
  waterer_power: drawWatererPowerIcon,
  waterer_speed: drawWatererSpeedIcon,
  gleaner_share: drawGleanerShareIcon,
  queen_power: drawQueenPowerIcon,
  waterer_drop: drawBigDropIcon,
  gleaner_double: drawDoubleGleaningIcon,
  bee_crit: drawCriticalStingIcon,
  waterer_dew: drawFertileDewIcon,
  gleaner_lure: drawButterflyLureIcon,
  queen_swarm: drawRoyalSwarmIcon,
};

const BEE_DRAWERS: Record<BeeId, () => string> = {
  reaper: drawShopBeeIcon,
  waterer: drawWatererBeeIcon,
  gleaner: () => bakeBee('gleaner').toDataURL(),
  queen: () => bakeBee('queen').toDataURL(),
};

const BOSS_ICON_DRAWERS: Record<BossId, () => string> = {
  amber_marmot: drawBossIcon,
  barn_ram: drawBarnRamIcon,
  orchard_boar: drawOrchardBoarIcon,
  copper_fox: drawCopperFoxIcon,
  golden_crow: drawGoldenCrowIcon,
  granary_rat_king: drawGranaryRatKingIcon,
  bramble_hedgehog: drawBrambleHedgehogIcon,
  pond_toad: drawPondToadIcon,
  merchant_badger: drawMerchantBadgerIcon,
  ember_salamander: drawEmberSalamanderIcon,
  silk_spider: drawSilkSpiderIcon,
  hourglass_owl: drawHourglassOwlIcon,
  gilded_stag: drawGildedStagIcon,
  stone_tortoise: drawStoneTortoiseIcon,
  mist_wolf: drawMistWolfIcon,
  hornet_queen: drawHornetQueenIcon,
  iron_mole: drawIronMoleIcon,
  cursed_scarecrow: drawCursedScarecrowIcon,
  storm_heron: drawStormHeronIcon,
  frost_bear: drawFrostBearIcon,
  amber_dragon: drawAmberDragonIcon,
};

const MILL_GOOD_DRAWERS: Record<MillGoodId, () => string> = {
  flour: drawFlourIcon,
  bread: drawBreadIcon,
  compote: drawCompoteIcon,
  tart: drawTartIcon,
  turnover: drawTurnoverIcon,
  jam: drawJamIcon,
  soup: drawSoupIcon,
  syrup: drawSyrupIcon,
  stew: drawStewIcon,
  tea: drawTeaIcon,
};

const MILL_UPGRADE_DRAWERS: Record<MillUpgradeId, () => string> = {
  mill_blade: drawRelentlessIcon,
  mill_basket: drawHarvestYieldIcon,
  mill_wide_cut: drawWideCutIcon,
  mill_damp_soil: drawDampSoilIcon,
  mill_crit: drawMillCritIcon,
  mill_crit_dmg: drawMillCritDmgIcon,
  mill_speed: drawMillSpeedIcon,
  mill_butterfly: drawButterflyIcon,
  mill_saving: drawMillSavingIcon,
  mill_growth: drawMillGrowthIcon,
  mill_nectar: drawMillNectarIcon,
  mill_bee: drawMillBeeIcon,
  mill_giant: drawMillGiantIcon,
  mill_offline: drawMillOfflineIcon,
  mill_clover: drawMillCloverIcon,
  mill_vat: drawMillVatIcon,
  mill_items: drawMillItemsIcon,
  mill_double: drawMillDoubleIcon,
  mill_amber: drawMillAmberIcon,
  mill_lunch: drawMillLunchIcon,
  mill_wax: drawMillWaxIcon,
  mill_thunder: drawMillThunderIcon,
  mill_feast: drawMillFeastIcon,
  mill_infusion: drawMillInfusionIcon,
  mill_golden: drawMillGoldenIcon,
};

const ACTIVE_ITEM_DRAWERS: Record<ActiveItemId, () => string> = {
  wide_scythe: drawWideScytheIcon,
  sun_hourglass: drawSunHourglassIcon,
  giant_dew: drawGiantDewIcon,
  royal_nectar: drawRoyalNectarIcon,
};

const VILLAGE_MATERIAL_DRAWERS: Record<VillageMaterialId, () => string> = {
  wood: drawWoodIcon,
  clay: drawClayIcon,
  iron: drawIronIcon,
};

const iconCache = new Map<string, string>();

/** Draws each icon once. Returns an empty URL when there is no DOM (tests). */
function cachedIcon(key: string, draw: () => string): string {
  if (typeof document === 'undefined') return '';
  const hit = iconCache.get(key);
  if (hit !== undefined) return hit;
  const url = draw();
  iconCache.set(key, url);
  return url;
}

export function getMenuIconUrl(id: MenuIconId): string {
  return cachedIcon(`hub:${id}`, HUB_DRAWERS[id]);
}

export function getUpgradeIconUrl(id: UpgradeId): string {
  return cachedIcon(`upgrade:${id}`, UPGRADE_DRAWERS[id]);
}

export function getPrestigeUpgradeIconUrl(id: PrestigeUpgradeId): string {
  return cachedIcon(`prestige:${id}`, PRESTIGE_UPGRADE_DRAWERS[id]);
}

export function getMarketUpgradeIconUrl(id: MarketUpgradeId): string {
  return cachedIcon(`market:${id}`, MARKET_UPGRADE_DRAWERS[id]);
}

export function getBarnUpgradeIconUrl(id: BarnUpgradeId): string {
  return cachedIcon(`barn:${id}`, BARN_UPGRADE_DRAWERS[id]);
}

export function getShopUpgradeIconUrl(id: ShopUpgradeId): string {
  return cachedIcon(`shop:${id}`, SHOP_UPGRADE_DRAWERS[id]);
}

export function getTalentIconUrl(id: TalentId): string {
  return cachedIcon(`talent:${id}`, TALENT_DRAWERS[id]);
}

const TALENT_BRANCH_ICONS: Record<TalentBranchId, () => string> = {
  harvest: drawHarvestBranchIcon,
  nature: drawNatureBranchIcon,
  fortune: drawFortuneBranchIcon,
};

export function getTalentBranchIconUrl(id: TalentBranchId): string {
  return cachedIcon(`branch-${id}`, TALENT_BRANCH_ICONS[id]);
}

export function getCloverPieceIconUrl(): string {
  return cachedIcon('clover-piece', drawCloverPieceIcon);
}

export function getTalentPointIconUrl(): string {
  return cachedIcon('talent-point', drawTalentPointIcon);
}

export function getBossIconUrl(id: BossId = 'amber_marmot'): string {
  return cachedIcon(`boss:${id}`, BOSS_ICON_DRAWERS[id]);
}

export function getActiveItemIconUrl(id: ActiveItemId): string {
  return cachedIcon(`item:${id}`, ACTIVE_ITEM_DRAWERS[id]);
}

export function getMillGoodIconUrl(id: MillGoodId): string {
  return cachedIcon(`good:${id}`, MILL_GOOD_DRAWERS[id]);
}

export function getMillUpgradeIconUrl(id: MillUpgradeId): string {
  return cachedIcon(`mill:${id}`, MILL_UPGRADE_DRAWERS[id]);
}

export function getVillageMaterialIconUrl(id: VillageMaterialId): string {
  return cachedIcon(`material:${id}`, VILLAGE_MATERIAL_DRAWERS[id]);
}

/** The building as it stands on its lot, cut to its own size in a square. */
export function getVillageBuildingIconUrl(id: VillageBuildingId, level = 1): string {
  return cachedIcon(`building:${id}:${getBuildingLook(level)}`, () => {
    const sprite = getBuildingSprite(id, level);
    const box = getBuildingBox(sprite);
    const side = Math.max(box.w, box.h);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = side;
    canvas
      .getContext('2d')
      ?.drawImage(sprite, box.x, box.y, box.w, box.h, Math.floor((side - box.w) / 2), side - box.h, box.w, box.h);
    return canvas.toDataURL('image/png');
  });
}

export function getBeeIconUrl(id: BeeId): string {
  return cachedIcon(`bee:${id}`, BEE_DRAWERS[id]);
}

export function getBeeUpgradeIconUrl(id: BeeUpgradeId): string {
  return cachedIcon(`bee-upgrade:${id}`, BEE_UPGRADE_DRAWERS[id]);
}

export function getButterflyIconUrl(): string {
  return cachedIcon('butterfly', drawButterflyIcon);
}

export function getAmberIconUrl(): string {
  return cachedIcon('amber', drawAmberCrystalIcon);
}

export function getPearlIconUrl(): string {
  return cachedIcon('pearl', drawPearlIcon);
}

export function getGoldIconUrl(): string {
  return cachedIcon('gold', drawGoldCoinIcon);
}

export function getDockMenuIconUrl(): string {
  return cachedIcon('dock-menu', drawDockMenuIcon);
}

export function getDockFarmIconUrl(): string {
  return cachedIcon('dock-farm', drawDockFarmIcon);
}

export function getDewVialIconUrl(
  fillFraction: number,
  ready: boolean,
  unlocked: boolean,
  maxCharges: number,
): string {
  const maxSteps = 20;
  const clamped = Math.max(0, Math.min(1, fillFraction));
  const steps = unlocked
    ? clamped <= 0
      ? 0
      : Math.max(1, Math.min(maxSteps, Math.round(clamped * maxSteps)))
    : 0;
  const key = `vial:${steps}:${ready ? 1 : 0}:${unlocked ? 1 : 0}:${maxCharges}`;
  return cachedIcon(key, () => drawDewVialSprite(steps, maxSteps, ready, unlocked, maxCharges));
}
