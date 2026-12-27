import type { MenuIconId, PrestigeUpgradeId, UpgradeId } from '../engine/types';
import { PixelPainter } from './pixelPainter';

function drawBenchIcon(): string {
  const p = new PixelPainter(24);
  p.rect(4, 15, 16, 3, '#a86c39');
  p.rect(5, 15, 14, 1, '#d99c5e');
  p.rect(5, 18, 3, 4, '#734521');
  p.rect(16, 18, 3, 4, '#734521');
  p.line(7, 13, 16, 4, '#8f582b');
  p.line(8, 13, 17, 4, '#b87a42');
  p.ellipse(11.5, 5.5, 5.8, 2.2, '#b9cad6');
  p.ellipse(11.2, 5.0, 4.5, 1.4, '#eef7fc');
  p.rect(6, 6, 3, 2, '#99b0bf');
  p.px(6, 4, '#fff29c');
  p.px(19, 8, '#ffe066');
  p.outline();
  return p.toDataUrl();
}

function drawBossIcon(): string {
  const p = new PixelPainter(24);
  // Fierce cute Marmot head silhouette with amber crest
  p.ellipse(7.5, 7, 2.2, 2.2, '#8f5527');
  p.ellipse(16.5, 7, 2.2, 2.2, '#8f5527');
  p.ellipse(12, 12.5, 6.2, 5.4, '#b87235');
  p.ellipse(8.8, 14.2, 2.3, 1.8, '#edd09a');
  p.ellipse(15.2, 14.2, 2.3, 1.8, '#edd09a');
  p.ellipse(12, 8.8, 1.6, 2, '#ffb72b');
  p.px(12, 8, '#fff7ba');
  p.rect(8, 11, 2, 2, '#1f1008');
  p.px(8, 11, '#ffffff');
  p.rect(14, 11, 2, 2, '#1f1008');
  p.px(14, 11, '#ffffff');
  p.rect(11, 13, 2, 2, '#3d1d10');
  p.rect(10, 15, 1, 2, '#ffffff');
  p.rect(13, 15, 1, 2, '#ffffff');
  p.px(4, 17, '#ff5947');
  p.px(19, 17, '#ff5947');
  p.outline('#291307');
  return p.toDataUrl();
}

function drawAmberCrystalIcon(): string {
  const p = new PixelPainter(24);
  p.ellipse(12, 12, 5.5, 7.2, '#d67413');
  p.ellipse(12, 11.5, 4.4, 6.0, '#f5a623');
  p.rect(10, 5, 4, 2, '#ffd454');
  p.rect(10, 17, 4, 2, '#b5560b');
  p.ellipse(10.5, 10, 2.0, 3.2, '#ffe88a');
  p.px(10, 8, '#ffffff');
  p.px(17, 6, '#fff5b8');
  p.px(6, 17, '#ffe066');
  p.outline('#3d1c05');
  return p.toDataUrl();
}

function drawDockMenuIcon(): string {
  const p = new PixelPainter(24);
  // Warm brass farm compass / emblem
  p.ellipse(12, 12, 7.5, 7.5, '#b8711b');
  p.ellipse(12, 12, 6.2, 6.2, '#f5c049');
  p.ellipse(12, 12, 4.8, 4.8, '#3b2412');
  // Compass needle (crimson north, cream south)
  p.line(12, 7, 15, 11, '#ff5c47');
  p.line(12, 7, 9, 11, '#ff5c47');
  p.rect(11, 8, 2, 4, '#ff7359');
  p.rect(11, 12, 2, 4, '#f5e2ba');
  p.rect(11, 11, 2, 2, '#ffe680');
  p.px(12, 5, '#fff5c2');
  p.outline('#291306');
  return p.toDataUrl();
}

function drawDockFarmIcon(): string {
  const p = new PixelPainter(24);
  // Lush golden-green wheat sprout over rich soil
  p.ellipse(12, 18.5, 6.5, 2.6, '#6e3f1d');
  p.ellipse(12, 18, 5.0, 1.8, '#8f552a');
  p.rect(11, 10, 2, 8, '#4d9932');
  p.ellipse(7.5, 12, 3.6, 2.2, '#62bd3e');
  p.ellipse(16.5, 11, 3.6, 2.2, '#78d94e');
  p.ellipse(12, 7, 2.6, 3.8, '#f5c23b');
  p.ellipse(11.6, 6.4, 1.3, 2.3, '#fff5b8');
  p.outline('#1c330d');
  return p.toDataUrl();
}

function drawSettingsIcon(): string {
  const p = new PixelPainter(24);
  p.rect(10, 3, 4, 18, '#c98a2c');
  p.rect(3, 10, 18, 4, '#c98a2c');
  p.rect(5, 5, 14, 14, '#d99c3b');
  p.ellipse(12, 12, 6.8, 6.8, '#f0be59');
  p.ellipse(11.5, 11.2, 5.4, 5.4, '#ffe28a');
  p.ellipse(12, 12, 3.2, 3.2, '#694326');
  p.ellipse(12, 12, 1.8, 1.8, '#3b2414');
  p.outline();
  return p.toDataUrl();
}

function drawUpArrow(p: PixelPainter, x: number, y: number, fill: string, light: string): void {
  p.rect(x + 1, y, 2, 1, light);
  p.rect(x, y + 1, 4, 2, fill);
  p.rect(x + 1, y + 3, 2, 3, fill);
  p.px(x + 1, y + 1, light);
}

function drawScytheDamageIcon(): string {
  const p = new PixelPainter(24);
  p.line(6, 19, 17, 6, '#8c5527');
  p.line(7, 19, 18, 6, '#bd7a40');
  p.ellipse(11.5, 6.5, 6.2, 2.4, '#b8cad6');
  p.ellipse(11.2, 5.8, 4.8, 1.5, '#f0f8ff');
  p.rect(5, 7, 3, 2, '#91a7b5');
  drawUpArrow(p, 15, 14, '#f5b82e', '#fff29c');
  p.outline();
  return p.toDataUrl();
}

function drawExtraPlotIcon(): string {
  const p = new PixelPainter(24);
  p.rect(4, 6, 14, 13, '#6e4021');
  p.rect(5, 7, 12, 11, '#8c5832');
  p.rect(6, 9, 10, 2, '#5e3418');
  p.rect(6, 13, 10, 2, '#5e3418');
  p.rect(14, 14, 7, 3, '#f5b82e');
  p.rect(16, 12, 3, 7, '#f5b82e');
  p.rect(16, 14, 3, 1, '#fff5b8');
  p.outline();
  return p.toDataUrl();
}

function drawWaterPowerIcon(): string {
  const p = new PixelPainter(24);
  p.ellipse(11, 14.5, 5.6, 5.8, '#2894c9');
  p.ellipse(11, 10.5, 3.6, 4.4, '#4cc4f0');
  p.rect(10, 4, 2, 3, '#8ce6ff');
  p.ellipse(9.5, 13.5, 2.2, 2.8, '#9eeeff');
  p.px(9, 11, '#ffffff');
  drawUpArrow(p, 16, 14, '#7be8ff', '#ffffff');
  p.outline('#11344a');
  return p.toDataUrl();
}

function drawGrowthSpeedIcon(): string {
  const p = new PixelPainter(24);
  p.rect(10, 13, 3, 8, '#3f8a2e');
  p.rect(11, 13, 1, 7, '#6bd44e');
  p.ellipse(7.5, 12, 3.6, 2.2, '#57b83c');
  p.ellipse(15.5, 11, 3.6, 2.2, '#73d952');
  p.ellipse(15, 10.5, 2, 1.1, '#c4ff9e');
  drawUpArrow(p, 10, 3, '#ffe052', '#fff9c4');
  p.outline('#183610');
  return p.toDataUrl();
}

function drawHarvestYieldIcon(): string {
  const p = new PixelPainter(24);
  p.line(8, 20, 8, 9, '#c98216');
  p.line(13, 20, 13, 7, '#e39e1e');
  p.ellipse(8, 8.5, 2.3, 4.2, '#f5be42');
  p.ellipse(8, 8, 1.2, 2.8, '#fff2a6');
  p.ellipse(13, 7.5, 2.5, 4.5, '#ffd447');
  p.ellipse(12.8, 7, 1.3, 3, '#fffbe0');
  p.rect(15, 14, 6, 2, '#5bd446');
  p.rect(17, 12, 2, 6, '#5bd446');
  p.outline('#3d2208');
  return p.toDataUrl();
}

function drawCritChanceIcon(): string {
  const p = new PixelPainter(24);
  p.line(6, 19, 16, 6, '#8c5527');
  p.line(7, 19, 17, 6, '#bd7a40');
  p.ellipse(11.5, 6.5, 6.2, 2.5, '#e03c2c');
  p.ellipse(11.2, 5.8, 4.8, 1.6, '#ff9842');
  p.rect(7, 5, 5, 1, '#fff29c');
  p.rect(17, 11, 2, 6, '#ff4538');
  p.rect(15, 13, 6, 2, '#ff4538');
  p.rect(17, 13, 2, 2, '#ffe066');
  p.outline('#380d07');
  return p.toDataUrl();
}

function drawWaterSplashIcon(): string {
  const p = new PixelPainter(24);
  p.ellipse(12, 12, 4.2, 4.2, '#35a9db');
  p.ellipse(11.5, 11.2, 2.3, 2.3, '#a6f0ff');
  p.px(11, 10, '#ffffff');
  p.ellipse(12, 4.5, 1.8, 2.2, '#6ee3ff');
  p.ellipse(12, 19.5, 1.8, 2.2, '#6ee3ff');
  p.ellipse(4.5, 12, 2.2, 1.8, '#6ee3ff');
  p.ellipse(19.5, 12, 2.2, 1.8, '#6ee3ff');
  p.outline('#11344a');
  return p.toDataUrl();
}

function drawPrestigeWaterIcon(): string {
  const p = new PixelPainter(24);
  // Bright glossy water droplet with golden-amber Prestige up arrow!
  p.ellipse(11, 14.5, 5.6, 5.8, '#2894c9');
  p.ellipse(11, 10.5, 3.6, 4.4, '#4cc4f0');
  p.rect(10, 4, 2, 3, '#8ce6ff');
  p.ellipse(9.5, 13.5, 2.2, 2.8, '#9eeeff');
  p.px(9, 11, '#ffffff');
  drawUpArrow(p, 16, 14, '#ffae2b', '#fff5b8');
  p.outline('#11344a');
  return p.toDataUrl();
}

function drawPrestigeDamageIcon(): string {
  const p = new PixelPainter(24);
  p.line(6, 19, 17, 6, '#8c5527');
  p.line(7, 19, 18, 6, '#bd7a40');
  p.ellipse(11.5, 6.5, 6.2, 2.4, '#e0891b');
  p.ellipse(11.2, 5.8, 4.8, 1.5, '#ffe680');
  p.rect(5, 7, 3, 2, '#b86411');
  drawUpArrow(p, 15, 14, '#ffae2b', '#fff5b8');
  p.outline('#3b1c05');
  return p.toDataUrl();
}

function drawGiantCropIcon(): string {
  const p = new PixelPainter(24);
  // Towering oversized wheat stalk bursting upward with lush emerald leaves (NO golden halo!)
  p.rect(10, 14, 4, 8, '#3f8a2e');
  p.rect(11, 14, 2, 7, '#6bd44e');
  // Wide vibrant side leaves
  p.ellipse(6.5, 16, 4.2, 2.2, '#4ba632');
  p.ellipse(17.5, 16, 4.2, 2.2, '#5cc23e');
  p.ellipse(17, 15.4, 2.2, 1.0, '#b5f799');
  // Big plump oversized wheat head
  p.ellipse(12, 8.5, 4.6, 6.2, '#d99526');
  p.ellipse(12, 8.2, 3.6, 5.2, '#f5c249');
  p.ellipse(11.3, 7.2, 1.8, 3.4, '#fff2b2');
  // Crisp upward size chevron
  drawUpArrow(p, 17, 4, '#6bd44e', '#d6ffbf');
  p.outline('#1c3310');
  return p.toDataUrl();
}

function drawPrestigeXpIcon(): string {
  const p = new PixelPainter(24);
  p.ellipse(11.5, 12, 5.4, 5.4, '#8b4de8');
  p.rect(10, 4, 3, 16, '#b785ff');
  p.rect(4, 10, 15, 3, '#b785ff');
  p.ellipse(11.5, 11.5, 3.2, 3.2, '#ffe066');
  p.px(11, 10, '#ffffff');
  drawUpArrow(p, 16, 14, '#ffe066', '#ffffff');
  p.outline('#261147');
  return p.toDataUrl();
}

const HUB_DRAWERS: Record<MenuIconId, () => string> = {
  bench: drawBenchIcon,
  prestige: drawAmberCrystalIcon,
  settings: drawSettingsIcon,
};

const UPGRADE_DRAWERS: Record<UpgradeId, () => string> = {
  scythe_damage: drawScytheDamageIcon,
  water_power: drawWaterPowerIcon,
  growth_speed: drawGrowthSpeedIcon,
  harvest_yield: drawHarvestYieldIcon,
  crit_chance: drawCritChanceIcon,
  water_splash: drawWaterSplashIcon,
  giant_chance: drawGiantCropIcon,
};

const PRESTIGE_UPGRADE_DRAWERS: Record<PrestigeUpgradeId, () => string> = {
  prestige_damage: drawPrestigeDamageIcon,
  prestige_water: drawPrestigeWaterIcon,
  extra_plot: drawExtraPlotIcon,
  prestige_xp: drawPrestigeXpIcon,
  prestige_giant: drawGiantCropIcon,
  prestige_crit: drawCritChanceIcon,
  prestige_splash: drawWaterSplashIcon,
};

const hubCache = new Map<MenuIconId, string>();
const upgradeCache = new Map<UpgradeId, string>();
const prestigeUpgradeCache = new Map<PrestigeUpgradeId, string>();
let amberCache: string | null = null;
let bossIconCache: string | null = null;
let dockMenuCache: string | null = null;
let dockFarmCache: string | null = null;

export function getMenuIconUrl(id: MenuIconId): string {
  if (typeof document === 'undefined') return '';
  const hit = hubCache.get(id);
  if (hit !== undefined) return hit;
  const url = HUB_DRAWERS[id]();
  hubCache.set(id, url);
  return url;
}

export function getUpgradeIconUrl(id: UpgradeId): string {
  if (typeof document === 'undefined') return '';
  const hit = upgradeCache.get(id);
  if (hit !== undefined) return hit;
  const url = UPGRADE_DRAWERS[id]();
  upgradeCache.set(id, url);
  return url;
}

export function getPrestigeUpgradeIconUrl(id: PrestigeUpgradeId): string {
  if (typeof document === 'undefined') return '';
  const hit = prestigeUpgradeCache.get(id);
  if (hit !== undefined) return hit;
  const url = PRESTIGE_UPGRADE_DRAWERS[id]();
  prestigeUpgradeCache.set(id, url);
  return url;
}

export function getAmberIconUrl(): string {
  if (typeof document === 'undefined') return '';
  if (amberCache !== null) return amberCache;
  amberCache = drawAmberCrystalIcon();
  return amberCache;
}

export function getBossIconUrl(): string {
  if (typeof document === 'undefined') return '';
  if (bossIconCache !== null) return bossIconCache;
  bossIconCache = drawBossIcon();
  return bossIconCache;
}

export function getDockMenuIconUrl(): string {
  if (typeof document === 'undefined') return '';
  if (dockMenuCache !== null) return dockMenuCache;
  dockMenuCache = drawDockMenuIcon();
  return dockMenuCache;
}

export function getDockFarmIconUrl(): string {
  if (typeof document === 'undefined') return '';
  if (dockFarmCache !== null) return dockFarmCache;
  dockFarmCache = drawDockFarmIcon();
  return dockFarmCache;
}
