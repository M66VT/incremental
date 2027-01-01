/** Reads the Village of a save, and clamps every field. Saves from before it start with bare land. */
import {
  ROAD_OBSTACLES,
  VILLAGE_BUILDING_ORDER,
  VILLAGE_BUILDINGS,
  VILLAGE_BUILD_SECONDS,
  VILLAGE_FIRST_LOTS,
  VILLAGE_MATERIAL_ORDER,
  VILLAGE_MAX_LEVEL,
} from './config';
import { createVillage, getObstacleHp } from './simulation';
import type { VillageMaterialId, VillageState } from './types';

const MAX_STAGE = 1000;

function count(raw: unknown, fallback = 0): number {
  return typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, raw) : fallback;
}

function readMaterials(raw: Partial<Record<VillageMaterialId, unknown>> | undefined) {
  const amounts = {} as Record<VillageMaterialId, number>;
  for (const id of VILLAGE_MATERIAL_ORDER) amounts[id] = Math.floor(count(raw?.[id]));
  return amounts;
}

export function deserializeVillage(raw: Partial<VillageState> | undefined): VillageState {
  const village = createVillage();
  if (!raw || typeof raw !== 'object') return village;

  const copies = new Map<string, number>();
  village.lots.forEach((lot, i) => {
    const saved = raw.lots?.[i];
    lot.open = VILLAGE_FIRST_LOTS.includes(i) || Boolean(saved?.open);
    const building = VILLAGE_BUILDING_ORDER.find((id) => id === saved?.building);
    if (!lot.open || !building) return;
    const already = copies.get(building) ?? 0;
    if (already >= VILLAGE_BUILDINGS[building].maxCopies) return;
    copies.set(building, already + 1);
    lot.building = building;
    lot.level = Math.min(VILLAGE_MAX_LEVEL, Math.floor(count(saved?.level)));
  });

  const siteLot = village.lots[raw.site?.lot ?? -1];
  if (raw.site && siteLot?.building && siteLot.level < VILLAGE_MAX_LEVEL) {
    const total = VILLAGE_BUILD_SECONDS[siteLot.level];
    village.site = { lot: raw.site.lot, total, left: Math.min(total, count(raw.site.left, total)) };
  }
  // A foundation without any works would stay bare for ever
  village.lots.forEach((lot, i) => {
    if (lot.building && lot.level === 0 && village.site?.lot !== i) lot.building = null;
  });

  village.materials = readMaterials(raw.materials);
  village.totalMaterials = readMaterials(raw.totalMaterials);
  for (const id of VILLAGE_MATERIAL_ORDER) {
    village.totalMaterials[id] = Math.max(village.totalMaterials[id], village.materials[id]);
  }
  village.delivery = readMaterials(raw.delivery);

  const { road } = village;
  const saved = raw.road;
  road.stage = Math.max(1, Math.min(MAX_STAGE, Math.floor(count(saved?.stage, 1))));
  road.bestStage = Math.max(road.stage, Math.min(MAX_STAGE, Math.floor(count(saved?.bestStage, 1))));
  road.obstacle = Math.min(ROAD_OBSTACLES - 1, Math.floor(count(saved?.obstacle)));
  const fullHp = getObstacleHp(road.stage, road.obstacle);
  road.hp = Math.min(fullHp, count(saved?.hp, fullHp));
  road.supplies = Math.max(1, Math.floor(count(saved?.supplies, road.supplies)));
  for (const id of VILLAGE_MATERIAL_ORDER) road.load[id] = count(saved?.load?.[id]); // Not whole with a store
  return village;
}
