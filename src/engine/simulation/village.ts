/** The Village: land, building works, bonuses of neighbours, and the convoy on the Road. */
import {
  CONVOY_SUPPLIES,
  GLINT_SECONDS,
  GLINT_STRIKES,
  GLINT_WAIT_SECONDS,
  MILL_LUNCH_STEP_PCT,
  ROAD_BASE_HP,
  ROAD_BIG_HP,
  ROAD_BIG_LOOT,
  ROAD_HP_GROWTH,
  ROAD_LOOT_STAGES,
  ROAD_OBSTACLES,
  VILLAGE_BUILDING_ORDER,
  VILLAGE_BUILDINGS,
  VILLAGE_BUILD_SECONDS,
  VILLAGE_COLS,
  VILLAGE_COPY_GROWTH,
  VILLAGE_FAMILIES,
  VILLAGE_FIRST_LOTS,
  VILLAGE_FIRST_WOOD,
  VILLAGE_HAMMER_SECONDS,
  VILLAGE_LAND_COSTS,
  VILLAGE_LOT_COUNT,
  VILLAGE_MATERIAL_ORDER,
  VILLAGE_MATERIALS,
  VILLAGE_MAX_LEVEL,
  VILLAGE_NEIGHBOUR_PCT,
  VILLAGE_PLAN_LEVELS,
} from '../config';
import type { VillagePrice } from '../config';
import type { FieldEvent, GameState, PearlLockId, VillageBuildingId, VillageFamily, VillageMaterialId, VillageState } from '../types';
import { canPayPearlLock, getPearlLockPrice, isVillageUnlocked } from './unlocks';

export function noMaterials(): Record<VillageMaterialId, number> {
  return { wood: 0, clay: 0, iron: 0 };
}

export function createVillage(): VillageState {
  return {
    lots: Array.from({ length: VILLAGE_LOT_COUNT }, (_, i) => ({
      open: VILLAGE_FIRST_LOTS.includes(i),
      building: null,
      level: 0,
    })),
    site: null,
    materials: { ...noMaterials(), wood: VILLAGE_FIRST_WOOD },
    totalMaterials: { ...noMaterials(), wood: VILLAGE_FIRST_WOOD },
    delivery: noMaterials(),
    road: {
      stage: 1,
      obstacle: 0,
      hp: getObstacleHp(1, 0),
      supplies: CONVOY_SUPPLIES,
      load: noMaterials(),
      bestStage: 1,
      strikeTimer: 0,
      glint: GLINT_WAIT_SECONDS,
    },
  };
}

// --- Land and buildings ---

/** Lots that touch this one by a side. */
export function getVillageNeighbours(lot: number): number[] {
  const col = lot % VILLAGE_COLS;
  return [
    lot - VILLAGE_COLS,
    lot + VILLAGE_COLS,
    ...(col > 0 ? [lot - 1] : []),
    ...(col < VILLAGE_COLS - 1 ? [lot + 1] : []),
  ].filter((index) => index >= 0 && index < VILLAGE_LOT_COUNT);
}

/** Neighbours that this building would like to have there. Those still being founded do not count yet. */
export function countLikedNeighbours(state: GameState, lot: number, id: VillageBuildingId): number {
  const { lots } = state.village;
  const { likes } = VILLAGE_BUILDINGS[id];
  let count = 0;
  for (const index of getVillageNeighbours(lot)) {
    const { building, level } = lots[index];
    if (building && level > 0 && likes.includes(building)) count += 1;
  }
  return count;
}

/** Bonus of one building, in percent. */
export function getVillageBonusPct(id: VillageBuildingId, level: number, likedNeighbours = 0): number {
  const { bonus } = VILLAGE_BUILDINGS[id];
  const lvl = Math.max(0, Math.floor(level));
  const base = 'step' in bonus ? bonus.step * lvl : (Math.pow(bonus.growth, lvl) - 1) * 100;
  return base * (1 + (likedNeighbours * VILLAGE_NEIGHBOUR_PCT) / 100);
}

export function getLotBonusPct(state: GameState, lot: number): number {
  const { building, level } = state.village.lots[lot];
  return building && level > 0 ? getVillageBonusPct(building, level, countLikedNeighbours(state, lot, building)) : 0;
}

/** What every building of this kind brings together, in percent. */
export function getVillageEffectPct(state: GameState, id: VillageBuildingId): number {
  const { lots } = state.village;
  let sum = 0;
  for (let lot = 0; lot < lots.length; lot++) if (lots[lot].building === id) sum += getLotBonusPct(state, lot);
  return sum;
}

export function countVillageCopies(state: GameState, id: VillageBuildingId): number {
  return state.village.lots.filter(({ building }) => building === id).length;
}

/** Levels of every building of this kind, added up. */
export function getVillageLevel(state: Pick<GameState, 'village'>, id: VillageBuildingId): number {
  return state.village.lots.reduce((sum, { building, level }) => sum + (building === id ? level : 0), 0);
}

/** How far a family has been built, from 0 to 1. */
export function getVillageProgress(state: GameState, family: VillageFamily): number {
  const ids = VILLAGE_FAMILIES[family];
  const built = ids.reduce((sum, id) => sum + getVillageLevel(state, id), 0);
  return built / ids.reduce((sum, id) => sum + VILLAGE_BUILDINGS[id].maxCopies * VILLAGE_MAX_LEVEL, 0);
}

export function isVillageBuildingKnown(state: GameState, id: VillageBuildingId): boolean {
  return state.village.road.bestStage >= VILLAGE_BUILDINGS[id].fromStage;
}

export function canPayVillage(state: GameState, price: VillagePrice): boolean {
  return VILLAGE_MATERIAL_ORDER.every((id) => state.village.materials[id] >= (price[id] ?? 0));
}

function pay(state: GameState, price: VillagePrice): void {
  for (const id of VILLAGE_MATERIAL_ORDER) state.village.materials[id] -= price[id] ?? 0;
}

/** Price of the next lot cleared, or `null` once the whole land is open. */
export function getLandPrice(state: GameState): VillagePrice | null {
  const cleared = state.village.lots.filter(({ open }) => open).length - VILLAGE_FIRST_LOTS.length;
  return VILLAGE_LAND_COSTS[cleared] ?? null;
}

/** Only wild lots next to a cleared one can be reached. */
export function isLotReachable(state: GameState, lot: number): boolean {
  const { lots } = state.village;
  return Boolean(lots[lot]) && !lots[lot].open && getVillageNeighbours(lot).some((index) => lots[index].open);
}

export function clearLot(state: GameState, lot: number, events: FieldEvent[] = []): boolean {
  const price = getLandPrice(state);
  if (!isVillageUnlocked(state) || !price || !isLotReachable(state, lot) || !canPayVillage(state, price)) return false;
  pay(state, price);
  state.village.lots[lot].open = true;
  events.push({ kind: 'village_land', lot });
  return true;
}

/** Price of a level of this building, dearer for each other copy that already has it. */
function getLevelPrice(state: GameState, id: VillageBuildingId, level: number, lot?: number): VillagePrice | null {
  const base = VILLAGE_BUILDINGS[id].costs[level - 1];
  if (!base) return null;
  const copies = state.village.lots.filter((other, i) => i !== lot && other.building === id && other.level >= level);
  const factor = Math.pow(VILLAGE_COPY_GROWTH, copies.length);
  const price: VillagePrice = {};
  for (const kind of VILLAGE_MATERIAL_ORDER) {
    const amount = base[kind];
    if (amount) price[kind] = Math.round(amount * factor);
  }
  return price;
}

/** Price of a new building of this kind. */
export function getFoundingPrice(state: GameState, id: VillageBuildingId): VillagePrice {
  return getLevelPrice(state, id, 1) ?? {};
}

/** Price of the next level of this lot's building, or `null` at the last one. */
export function getLotPrice(state: GameState, lot: number): VillagePrice | null {
  const { building, level } = state.village.lots[lot];
  return building ? getLevelPrice(state, building, level + 1, lot) : null;
}

/** Plans that the next level of this lot's building still waits for, or `null`. */
export function getLotPlan(state: GameState, lot: number): PearlLockId | null {
  const { building, level } = state.village.lots[lot];
  if (!building || level >= VILLAGE_MAX_LEVEL) return null;
  const plan = (['stone', 'brick'] as const).find((kind) => level + 1 >= VILLAGE_PLAN_LEVELS[kind]);
  if (!plan) return null;
  const id: PearlLockId = `${building}_${plan}`;
  return getPearlLockPrice(state, id) === null ? null : id;
}

/** Plans that some building waits for. */
export function getWantedPlans(state: GameState): PearlLockId[] {
  return [...new Set(state.village.lots.flatMap((_, lot) => getLotPlan(state, lot) ?? []))];
}

function openSite(state: GameState, lot: number, price: VillagePrice): void {
  pay(state, price);
  const total = VILLAGE_BUILD_SECONDS[state.village.lots[lot].level];
  state.village.site = { lot, total, left: total };
}

/** Whether this building could be founded somewhere, price aside. */
export function canFound(state: GameState, id: VillageBuildingId): boolean {
  return isVillageBuildingKnown(state, id) && countVillageCopies(state, id) < VILLAGE_BUILDINGS[id].maxCopies;
}

/** Founds a building on an empty lot. One building site at a time. */
export function foundBuilding(state: GameState, lot: number, id: VillageBuildingId): boolean {
  const { lots, site } = state.village;
  const target = lots[lot];
  if (!isVillageUnlocked(state) || site || !target?.open || target.building) return false;
  const price = getFoundingPrice(state, id);
  if (!canFound(state, id) || !canPayVillage(state, price)) return false;
  Object.assign(target, { building: id, level: 0 });
  openSite(state, lot, price);
  return true;
}

/** Starts the works of the next level. The building keeps its bonus meanwhile. */
export function enlargeBuilding(state: GameState, lot: number): boolean {
  if (!isVillageUnlocked(state) || state.village.site || !state.village.lots[lot]) return false;
  const price = getLotPrice(state, lot);
  if (!price || getLotPlan(state, lot) || !canPayVillage(state, price)) return false;
  openSite(state, lot, price);
  return true;
}

/** Moves a building to another cleared lot, free of charge. Two buildings swap their places. */
export function moveBuilding(state: GameState, from: number, to: number): boolean {
  const { lots, site } = state.village;
  if (from === to || !lots[from]?.building || !lots[to]?.open) return false;
  [lots[from], lots[to]] = [lots[to], lots[from]];
  if (site?.lot === from) site.lot = to;
  else if (site?.lot === to) site.lot = from;
  return true;
}

function advanceSite(state: GameState, seconds: number, events: FieldEvent[]): void {
  const { site, lots } = state.village;
  if (!site) return;
  site.left -= seconds;
  if (site.left > 0) return;
  const lot = lots[site.lot];
  state.village.site = null;
  lot.level = Math.min(VILLAGE_MAX_LEVEL, lot.level + 1);
  if (lot.building) {
    events.push({ kind: 'village_build', id: lot.building, level: getVillageLevel(state, lot.building), lot: site.lot });
  }
}

/** How much faster than the clock the works go. */
export function getWorksSpeed(state: GameState): number {
  return 1 + getVillageEffectPct(state, 'workshop') / 100;
}

/** A tap of the player on the building site. */
export function hammerSite(state: GameState, events: FieldEvent[] = []): boolean {
  if (!isVillageUnlocked(state) || !state.village.site) return false;
  advanceSite(state, VILLAGE_HAMMER_SECONDS * getWorksSpeed(state), events);
  return true;
}

// --- The Road ---

export function getConvoyForce(state: GameState): number {
  return 1 + getVillageEffectPct(state, 'house') / 100;
}

/** Supplies that the Mill packs for the convoy. */
export function getMillLunchBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * MILL_LUNCH_STEP_PCT;
}

export function getConvoySupplies(state: GameState): number {
  const lunch = 1 + getMillLunchBonusPct(state.millUpgrades.mill_lunch) / 100;
  return Math.round(CONVOY_SUPPLIES * (1 + getVillageEffectPct(state, 'stable') / 100) * lunch);
}

export function isBigObstacle(obstacle: number): boolean {
  return obstacle === ROAD_OBSTACLES - 1;
}

export function getObstacleHp(stage: number, obstacle: number): number {
  return ROAD_BASE_HP * Math.pow(ROAD_HP_GROWTH, stage - 1) * (isBigObstacle(obstacle) ? ROAD_BIG_HP : 1);
}

/** Materials follow one another along a stage. The last obstacle holds the rarest one. */
export function getObstacleMaterial(stage: number, obstacle: number): VillageMaterialId {
  const found = VILLAGE_MATERIAL_ORDER.filter((id) => stage >= VILLAGE_MATERIALS[id].fromStage);
  return isBigObstacle(obstacle) ? found[found.length - 1] : found[obstacle % found.length];
}

export function getObstacleLoot(stage: number, obstacle: number): number {
  const { fromStage } = VILLAGE_MATERIALS[getObstacleMaterial(stage, obstacle)];
  return (1 + Math.floor((stage - fromStage) / ROAD_LOOT_STAGES)) * (isBigObstacle(obstacle) ? ROAD_BIG_LOOT : 1);
}

/** How many materials each obstacle gives, compared with a Village without any store. */
export function getLootMultiplier(state: GameState): number {
  return 1 + getVillageEffectPct(state, 'store') / 100;
}

/** Strikes brought by one tap on the glint. */
export function getGlintStrikes(state: GameState): number {
  return GLINT_STRIKES * (1 + getVillageEffectPct(state, 'tower') / 100);
}

/** Sends the convoy back to the first stage. Its load waits at the gate until the player unloads it. */
function returnConvoy(state: GameState): void {
  const { road, delivery } = state.village;
  for (const id of VILLAGE_MATERIAL_ORDER) {
    delivery[id] += Math.floor(road.load[id] + 1e-6);
    road.load[id] = 0;
  }
  road.stage = 1;
  road.obstacle = 0;
  road.hp = getObstacleHp(1, 0);
  road.supplies = getConvoySupplies(state);
}

/** One blow, of `strikes` strikes at once. It breaks one obstacle at most. */
function strikeObstacle(state: GameState, strikes: number, force: number): void {
  const { road } = state.village;
  road.hp -= force * strikes;
  if (road.hp > 1e-9) return;
  road.load[getObstacleMaterial(road.stage, road.obstacle)] +=
    getObstacleLoot(road.stage, road.obstacle) * getLootMultiplier(state);
  road.obstacle += 1;
  if (road.obstacle >= ROAD_OBSTACLES) {
    road.obstacle = 0;
    road.stage += 1;
    road.bestStage = Math.max(road.bestStage, road.stage);
  }
  road.hp = getObstacleHp(road.stage, road.obstacle);
}

export function isGlintVisible(state: GameState): boolean {
  return state.village.road.glint <= 0;
}

/** Tapping the glint on the obstacle strikes hard, without eating any supplies. */
export function tapGlint(state: GameState): boolean {
  if (!isVillageUnlocked(state) || !isGlintVisible(state)) return false;
  strikeObstacle(state, getGlintStrikes(state), getConvoyForce(state));
  state.village.road.glint = GLINT_WAIT_SECONDS;
  return true;
}

export function hasDelivery(state: GameState): boolean {
  return VILLAGE_MATERIAL_ORDER.some((id) => state.village.delivery[id] > 0);
}

/** Brings what the convoy left at the gate into the stock. */
export function unloadDelivery(state: GameState): boolean {
  if (!isVillageUnlocked(state) || !hasDelivery(state)) return false;
  const { materials, totalMaterials, delivery } = state.village;
  for (const id of VILLAGE_MATERIAL_ORDER) {
    materials[id] += delivery[id];
    totalMaterials[id] += delivery[id];
    delivery[id] = 0;
  }
  return true;
}

/** Works and convoy go on by themselves, whatever the length of the step. */
export function stepVillage(state: GameState, dt: number, events: FieldEvent[] = []): void {
  if (!isVillageUnlocked(state) || dt <= 0) return;
  const { road } = state.village;
  road.glint -= dt;
  if (road.glint <= -GLINT_SECONDS) road.glint = GLINT_WAIT_SECONDS;

  road.strikeTimer += dt;
  if (road.strikeTimer >= 1) {
    const force = getConvoyForce(state);
    for (; road.strikeTimer >= 1; road.strikeTimer -= 1) {
      strikeObstacle(state, 1, force);
      road.supplies -= 1;
      if (road.supplies <= 0) returnConvoy(state);
    }
  }
  if (state.village.site) advanceSite(state, dt * getWorksSpeed(state), events);
}

/** Whether something waits for the player: a load to bring in, or works they can start. */
export function hasAnyVillageAction(state: GameState): boolean {
  if (!isVillageUnlocked(state)) return false;
  if (hasDelivery(state) || getWantedPlans(state).some((id) => canPayPearlLock(state, id))) return true;
  if (state.village.site) return false;
  const { lots } = state.village;
  const canFoundOne =
    lots.some(({ open, building }) => open && !building) &&
    VILLAGE_BUILDING_ORDER.some((id) => canFound(state, id) && canPayVillage(state, getFoundingPrice(state, id)));
  return (
    canFoundOne ||
    lots.some((_, lot) => {
      const price = getLotPrice(state, lot);
      return price !== null && !getLotPlan(state, lot) && canPayVillage(state, price);
    })
  );
}
