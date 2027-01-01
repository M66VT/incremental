/** The Village seen from above its roofs: wild lots, paths, buildings, works and villagers. */
import { VILLAGE_COLS, VILLAGE_ROWS } from '../../engine/config';
import {
  countLikedNeighbours,
  getVillageLevel,
  getVillageNeighbours,
  isLotReachable,
} from '../../engine/simulation';
import type { GameState } from '../../engine/types';
import { BUILDING_H, BUILDING_W, getBuildingSprite } from './buildings';

export const LOT_W = 48;
export const LOT_H = 40;
const SKY = 18; // Room for the tall buildings of the first row
export const LAND_W = VILLAGE_COLS * LOT_W;
export const LAND_H = SKY + VILLAGE_ROWS * LOT_H + 4;

const MAX_WALKERS = 9;
const WALK_SECONDS = 7;
const SHIRTS = ['#c2452f', '#3f74b0', '#4e9440', '#d9a021', '#8a52b5'];

export interface LandFrame {
  state: GameState;
  /** Seconds since the screen opened. */
  clock: number;
  selected: number | null;
  /** Lot whose building is being moved. */
  moving: number | null;
  /** 1 right after a blow of the hammer, then down to 0. */
  hammer: number;
}

type Ctx = CanvasRenderingContext2D;

const left = (lot: number) => (lot % VILLAGE_COLS) * LOT_W;
const bottom = (lot: number) => SKY + (Math.floor(lot / VILLAGE_COLS) + 1) * LOT_H;
/** Where the door of a building opens on the path. */
const doorstep = (lot: number) => ({ x: left(lot) + LOT_W / 2, y: bottom(lot) - 3 });

/** Same scattering at each frame. */
function scatter(seed: number): number {
  const v = Math.sin(seed * 127.1) * 43758.5453;
  return v - Math.floor(v);
}

export function getLotAt(x: number, y: number): number | null {
  const col = Math.floor(x / LOT_W);
  const row = Math.floor((y - SKY) / LOT_H);
  if (col < 0 || col >= VILLAGE_COLS || row < 0 || row >= VILLAGE_ROWS) return null;
  return row * VILLAGE_COLS + col;
}

function drawTree(ctx: Ctx, x: number, y: number, tall: boolean, sway: number): void {
  ctx.fillStyle = 'rgba(20, 40, 12, 0.35)';
  ctx.fillRect(x - 6, y - 1, 13, 3);
  ctx.fillStyle = '#5b3a1c';
  ctx.fillRect(x - 1, y - 6, 3, 7);
  const height = tall ? 4 : 3;
  for (let i = 0; i < height; i++) {
    const half = 7 - i * (tall ? 1.6 : 2);
    const top = y - 9 - i * 5;
    const shift = i === height - 1 ? sway : 0;
    ctx.fillStyle = '#1f4a1e';
    ctx.fillRect(Math.round(x - half + shift), top, Math.round(half * 2 + 1), 6);
    ctx.fillStyle = '#2f6b2a';
    ctx.fillRect(Math.round(x - half + shift), top, Math.round(half * 2 - 2), 4);
    ctx.fillStyle = '#4a8f38';
    ctx.fillRect(Math.round(x - half + 1 + shift), top, Math.round(half), 2);
  }
}

function drawWildLot(ctx: Ctx, lot: number, reachable: boolean, clock: number): void {
  const x = left(lot);
  const y = bottom(lot) - LOT_H;
  ctx.fillStyle = reachable ? '#4d8434' : '#3c6d2c';
  ctx.fillRect(x, y, LOT_W, LOT_H);
  const count = reachable ? 3 : 5;
  for (let i = 0; i < count; i++) {
    const treeX = x + 8 + Math.round(((i * 0.38 + scatter(lot * 7 + i) * 0.25) % 1) * (LOT_W - 16));
    const treeY = y + 16 + Math.round((i / count) * (LOT_H - 18));
    const sway = Math.round(Math.sin(clock * 0.9 + lot + i * 2) * 0.7);
    drawTree(ctx, treeX, treeY, scatter(lot * 3 + i) > 0.45, sway);
  }
  if (reachable) {
    // Stump and axe: this one can be cleared
    ctx.fillStyle = '#7a4c24';
    ctx.fillRect(x + LOT_W - 15, y + LOT_H - 9, 8, 5);
    ctx.fillStyle = '#e2b878';
    ctx.fillRect(x + LOT_W - 15, y + LOT_H - 10, 8, 2);
    ctx.fillStyle = '#dfe6ea';
    ctx.fillRect(x + LOT_W - 12, y + LOT_H - 15, 4, 4);
    ctx.fillStyle = '#8f5b2c';
    ctx.fillRect(x + LOT_W - 9, y + LOT_H - 18, 2, 8);
  }
}

function drawClearedLot(ctx: Ctx, lot: number, empty: boolean): void {
  const x = left(lot);
  const y = bottom(lot) - LOT_H;
  ctx.fillStyle = '#86b94b';
  ctx.fillRect(x, y, LOT_W, LOT_H);
  for (let i = 0; i < 9; i++) {
    const tx = x + Math.floor(scatter(lot * 13 + i) * (LOT_W - 3));
    const ty = y + Math.floor(scatter(lot * 17 + i * 3) * (LOT_H - 3));
    ctx.fillStyle = i % 3 === 0 ? '#a5d062' : '#6fa23c';
    ctx.fillRect(tx, ty, 2, 1);
    if (i === 4) {
      ctx.fillStyle = lot % 2 ? '#fff3c4' : '#f6b3cd';
      ctx.fillRect(tx, ty - 1, 2, 2);
    }
  }
  if (!empty) return;
  // Stakes of a lot waiting for a building
  for (const [sx, sy] of [[7, 10], [LOT_W - 9, 10], [7, LOT_H - 9], [LOT_W - 9, LOT_H - 9]] as const) {
    ctx.fillStyle = '#5c3a1b';
    ctx.fillRect(x + sx, y + sy, 2, 5);
    ctx.fillStyle = '#f2e5cb';
    ctx.fillRect(x + sx, y + sy, 2, 1);
  }
}

/** Pairs of neighbours with a building on each: a path joins them. */
function getPaths(state: GameState): [number, number][] {
  const { lots } = state.village;
  const paths: [number, number][] = [];
  lots.forEach(({ building, level }, lot) => {
    if (!building || level === 0) return;
    for (const near of getVillageNeighbours(lot)) {
      if (near > lot && lots[near].building && lots[near].level > 0) paths.push([lot, near]);
    }
  });
  return paths;
}

function drawPath(ctx: Ctx, [from, to]: [number, number]): void {
  const a = doorstep(from);
  const b = doorstep(to);
  const box = (grow: number) => {
    const x = Math.min(a.x, b.x) - 3 - grow;
    const y = Math.min(a.y, b.y) - 2 - grow;
    ctx.fillRect(x, y, Math.abs(a.x - b.x) + 6 + grow * 2, Math.abs(a.y - b.y) + 5 + grow * 2);
  };
  ctx.fillStyle = '#a98046';
  box(1);
  ctx.fillStyle = '#d6b176';
  box(0);
}

/** Villagers on their way between `top` and `low`: those of each row, before its buildings hide them. */
function drawWalkers(
  ctx: Ctx,
  paths: [number, number][],
  people: number,
  clock: number,
  [top, low]: readonly [number, number],
): void {
  if (paths.length === 0) return;
  for (let i = 0; i < Math.min(MAX_WALKERS, people); i++) {
    const [from, to] = paths[(i * 5) % paths.length];
    const a = doorstep(from);
    const b = doorstep(to);
    const turn = (clock / WALK_SECONDS + scatter(i + 1)) % 2;
    const along = turn < 1 ? turn : 2 - turn;
    const x = Math.round(a.x + (b.x - a.x) * along);
    const y = Math.round(a.y + (b.y - a.y) * along) + (i % 2);
    if (y <= top || y > low) continue;
    const step = Math.floor(clock * 5 + i) % 2;
    ctx.fillStyle = '#2a170f';
    ctx.fillRect(x - 2, y - 7, 5, 8);
    ctx.fillStyle = '#f0c79a';
    ctx.fillRect(x - 1, y - 6, 3, 2);
    ctx.fillStyle = SHIRTS[i % SHIRTS.length];
    ctx.fillRect(x - 1, y - 4, 3, 3);
    ctx.fillStyle = '#5d4630';
    ctx.fillRect(x - 1 + step, y - 1, 1, 1);
    ctx.fillRect(x + 1 - step, y - 1, 1, 1);
  }
}

function drawSmoke(ctx: Ctx, x: number, y: number, clock: number, dark: boolean): void {
  for (let i = 0; i < 3; i++) {
    const age = (clock * 0.45 + i / 3) % 1;
    const size = 2 + Math.round(age * 3);
    ctx.fillStyle = dark ? `rgba(70, 66, 64, ${0.6 * (1 - age)})` : `rgba(255, 255, 255, ${0.65 * (1 - age)})`;
    ctx.fillRect(Math.round(x + Math.sin(age * 5 + i) * 2), Math.round(y - age * 14), size, size);
  }
}

/** Scaffolding, and a building that rises with the works. */
function drawSite(ctx: Ctx, lot: number, { state, clock, hammer }: LandFrame): void {
  const { site, lots } = state.village;
  const { building, level } = lots[lot];
  if (!site || !building) return;
  const x = left(lot) + Math.round((LOT_W - BUILDING_W) / 2);
  const y = bottom(lot) - BUILDING_H;
  const done = 1 - site.left / site.total;
  const sprite = getBuildingSprite(building, level + 1);
  const shown = Math.max(2, Math.round(BUILDING_H * done));
  if (level > 0) ctx.drawImage(getBuildingSprite(building, level), x, y);
  else {
    ctx.fillStyle = '#9c7440';
    ctx.fillRect(x + 4, y + BUILDING_H - 10, BUILDING_W - 8, 9);
  }
  ctx.drawImage(sprite, 0, BUILDING_H - shown, BUILDING_W, shown, x, y + BUILDING_H - shown, BUILDING_W, shown);

  ctx.fillStyle = '#6b431d';
  for (const px of [x + 2, x + BUILDING_W - 4]) ctx.fillRect(px, y + 14, 2, BUILDING_H - 15);
  ctx.fillStyle = '#c99a58';
  for (const py of [y + 18, y + 32]) ctx.fillRect(x, py, BUILDING_W, 2);

  // A builder on the planks, whose hammer follows the taps
  const blow = hammer > 0 ? hammer : Math.max(0, Math.sin(clock * 5));
  const bx = x + 9 + Math.round((Math.sin(clock * 0.5) + 1) * 11);
  const by = y + 32;
  ctx.fillStyle = '#2a170f';
  ctx.fillRect(bx - 1, by - 8, 5, 8);
  ctx.fillStyle = '#f0c79a';
  ctx.fillRect(bx, by - 7, 3, 2);
  ctx.fillStyle = '#e0a22c';
  ctx.fillRect(bx, by - 5, 3, 4);
  ctx.fillStyle = '#dfe6ea';
  ctx.fillRect(bx + 5, by - 9 + Math.round(blow * 5), 3, 2);
  if (hammer > 0.4) {
    ctx.fillStyle = '#fff0b0';
    for (const [dx, dy] of [[9, -5], [11, -1], [6, 2]] as const) ctx.fillRect(bx + dx, by + dy, 2, 2);
  }

  const bar = BUILDING_W - 8;
  ctx.fillStyle = '#24160d';
  ctx.fillRect(x + 3, y + BUILDING_H - 1, bar + 2, 5);
  ctx.fillStyle = '#ffd35a';
  ctx.fillRect(x + 4, y + BUILDING_H, Math.round(bar * done), 3);
}

function drawHeart(ctx: Ctx, x: number, y: number): void {
  ctx.fillStyle = '#5a1220';
  ctx.fillRect(x - 1, y - 1, 7, 6);
  ctx.fillStyle = '#ff6b86';
  ctx.fillRect(x, y, 2, 2);
  ctx.fillRect(x + 3, y, 2, 2);
  ctx.fillRect(x, y + 1, 5, 2);
  ctx.fillRect(x + 1, y + 3, 3, 1);
}

function drawCorners(ctx: Ctx, lot: number, color: string, grow: number): void {
  const x = left(lot) + 1 - grow;
  const y = bottom(lot) - LOT_H + 1 - grow;
  const w = LOT_W - 2 + grow * 2;
  const h = LOT_H - 2 + grow * 2;
  ctx.fillStyle = color;
  for (const cx of [x, x + w - 8]) for (const cy of [y, y + h - 2]) ctx.fillRect(cx, cy, 8, 2);
  for (const cx of [x, x + w - 2]) for (const cy of [y, y + h - 8]) ctx.fillRect(cx, cy, 2, 8);
}

export function drawVillageLand(ctx: Ctx, frame: LandFrame): void {
  const { state, clock, selected, moving } = frame;
  const { lots, site } = state.village;

  // Edge of the forest behind the first row
  ctx.fillStyle = '#9fd3e0';
  ctx.fillRect(0, 0, LAND_W, SKY);
  for (let x = 0; x < LAND_W; x += 7) {
    const height = 6 + Math.round(scatter(x) * 7);
    ctx.fillStyle = (x / 7) % 2 ? '#2b5d2a' : '#356f30';
    ctx.fillRect(x, SKY - height, 8, height);
  }
  ctx.fillStyle = '#3c6d2c';
  ctx.fillRect(0, SKY, LAND_W, LAND_H - SKY);

  lots.forEach((lot, i) => {
    if (lot.open) drawClearedLot(ctx, i, !lot.building);
  });
  const paths = getPaths(state);
  for (const path of paths) drawPath(ctx, path);

  // Row after row, so that what stands in front hides what is behind
  const people = getVillageLevel(state, 'house');
  const doorLine = (row: number) => SKY + (row + 1) * LOT_H - 6;
  lots.forEach((lot, i) => {
    const row = Math.floor(i / VILLAGE_COLS);
    if (i % VILLAGE_COLS === 0) drawWalkers(ctx, paths, people, clock, [doorLine(row - 1), doorLine(row)]);
    if (!lot.open) {
      drawWildLot(ctx, i, isLotReachable(state, i), clock);
      return;
    }
    if (!lot.building) return;
    const x = left(i) + Math.round((LOT_W - BUILDING_W) / 2);
    const y = bottom(i) - BUILDING_H;
    ctx.fillStyle = 'rgba(30, 50, 15, 0.3)';
    ctx.fillRect(x + 3, y + BUILDING_H - 3, BUILDING_W - 4, 4);
    if (site?.lot === i) {
      drawSite(ctx, i, frame);
      return;
    }
    const lifted = moving === i ? 3 + Math.round(Math.sin(clock * 5)) : 0;
    ctx.drawImage(getBuildingSprite(lot.building, lot.level), x, y - lifted);
    if (lot.building === 'house') drawSmoke(ctx, x + 30, y + 18, clock + i, false);
    if (lot.building === 'forge') drawSmoke(ctx, x + 30, y + 12, clock + i, true);
  });
  drawWalkers(ctx, paths, people, clock, [doorLine(VILLAGE_ROWS - 1), LAND_H]);

  lots.forEach(({ building, level }, i) => {
    if (!building || level === 0) return;
    const liked = countLikedNeighbours(state, i, building);
    for (let n = 0; n < liked; n++) drawHeart(ctx, left(i) + 3 + n * 7, bottom(i) - 9);
  });

  if (moving !== null) {
    lots.forEach(({ open }, i) => {
      if (open && i !== moving) drawCorners(ctx, i, '#fff3c4', -2);
    });
  }
  if (selected !== null) drawCorners(ctx, selected, '#ffd35a', Math.round(Math.sin(clock * 4) * 0.6));
}
