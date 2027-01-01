/** Village buildings: each one has three looks, from a wooden hut to a stone house under blue slates. */
import { VILLAGE_MAX_LEVEL, VILLAGE_PLAN_LEVELS } from '../../engine/config';
import type { VillageBuildingId } from '../../engine/types';
import { PixelPainter } from '../pixelPainter';

export const BUILDING_W = 46;
export const BUILDING_H = 50;
const MID = BUILDING_W / 2;
const GROUND = BUILDING_H - 2;

interface Palette {
  wall: string;
  shade: string;
  beam: string;
  roof: string;
  roofShade: string;
  roofLight: string;
}

const PALETTES: readonly Palette[] = [
  { wall: '#c2935a', shade: '#94693b', beam: '#64421f', roof: '#dcb44e', roofShade: '#a67f2b', roofLight: '#f3d98a' },
  { wall: '#efdcb2', shade: '#cbae7c', beam: '#7a4a26', roof: '#cc5a3d', roofShade: '#933522', roofLight: '#ea8a63' },
  { wall: '#d9dcdd', shade: '#a2a9af', beam: '#59636e', roof: '#41749f', roofShade: '#284d73', roofLight: '#7cabd1' },
];
const GOLD = '#ffd35a';
const LIT = '#ffe58a';
const DARK = '#2e1c10';

/** Front wall standing on `bottom`, with a shaded side and a foot of stones. */
function wall(p: PixelPainter, x: number, bottom: number, w: number, h: number, c: Palette): void {
  p.rect(x, bottom - h, w, h, c.wall);
  p.rect(x + w - 3, bottom - h, 3, h, c.shade);
  p.rect(x, bottom - 2, w, 2, c.shade);
  p.rect(x, bottom - h, 1, h, c.beam);
  p.rect(x + w - 1, bottom - h, 1, h, c.beam);
}

/** Sloping roof whose eaves rest on `bottom`. */
function roof(p: PixelPainter, x: number, bottom: number, w: number, h: number, c: Palette): void {
  for (let row = 0; row < h; row++) {
    const inset = Math.round(((h - 1 - row) / h) * (w * 0.22));
    const y = bottom - h + row;
    p.rect(x + inset, y, w - inset * 2, 1, row % 3 === 2 ? c.roofShade : c.roof);
    p.rect(x + w - inset - 3, y, 3, 1, c.roofShade);
  }
  const inset = Math.round(w * 0.22);
  p.rect(x + inset, bottom - h, w - inset * 2 - 2, 1, c.roofLight);
}

function windowAt(p: PixelPainter, x: number, y: number, c: Palette): void {
  p.rect(x - 1, y - 1, 6, 6, c.beam);
  p.rect(x, y, 4, 4, LIT);
  p.rect(x, y + 2, 4, 1, c.beam);
}

function door(p: PixelPainter, x: number, w: number, h: number, c: Palette): void {
  p.rect(x - 1, GROUND - h - 1, w + 2, h + 1, c.beam);
  p.rect(x, GROUND - h, w, h, '#6b4322');
  p.rect(x + w - 2, GROUND - Math.ceil(h / 2), 1, 1, GOLD);
}

function drawHouse(p: PixelPainter, look: number, c: Palette): void {
  const w = 22 + look * 4;
  const h = [11, 13, 20][look];
  const x = MID - w / 2;
  p.rect(x + w - 8, GROUND - h - 15, 4, 12, c.shade);
  wall(p, x, GROUND, w, h, c);
  roof(p, x - 2, GROUND - h + 1, w + 4, 10 + look, c);
  door(p, x + 4, 5, 8, c);
  windowAt(p, x + w - 10, GROUND - 9, c);
  if (look === 2) for (const at of [5, 13, 20]) windowAt(p, x + at - 1, GROUND - 17, c);
  if (look > 0) for (const at of [0, 2, 4]) p.px(x + w - 10 + at, GROUND - 4, at === 2 ? '#ff9fc0' : '#6cb13f');
}

function drawStable(p: PixelPainter, look: number, c: Palette): void {
  const w = 32 + look * 2;
  const h = 13 + look;
  const x = MID - w / 2;
  wall(p, x, GROUND, w, h, c);
  roof(p, x - 2, GROUND - h + 1, w + 4, 9 + look, c);
  // Two boxes, each with a horse looking out
  for (const at of [3, 16]) {
    p.rect(x + at, GROUND - 10, 11, 10, DARK);
    p.rect(x + at, GROUND - 4, 11, 4, c.beam);
    p.rect(x + at + 4, GROUND - 9, 4, 5, '#9a6234');
    p.rect(x + at + 2, GROUND - 7, 3, 3, '#b67a45');
    p.px(x + at + 5, GROUND - 8, '#1d120a');
    p.rect(x + at + 7, GROUND - 10, 2, 5, '#4a2a13');
  }
  p.rect(x + w - 2, GROUND - 5, 6, 5, '#e6c05a');
  p.rect(x + w - 2, GROUND - 3, 6, 1, '#b28c30');
}

function drawWorkshop(p: PixelPainter, look: number, c: Palette): void {
  const w = 24 + look * 3;
  const h = 14 + look * 2;
  const x = MID - w / 2 - 3;
  wall(p, x, GROUND, w, h, c);
  roof(p, x - 2, GROUND - h + 1, w + 4, 8 + look, c);
  p.rect(x + 4, GROUND - 10, 12, 10, DARK);
  // A plank on the bench, under the saw
  p.rect(x + 5, GROUND - 4, 10, 2, '#d9a35c');
  p.ellipse(x + 10, GROUND - 6, 2.6, 2.6, '#d5dde2');
  p.px(x + 10, GROUND - 6, '#56616a');
  if (look > 0) windowAt(p, x + w - 7, GROUND - h + 4, c);
  // Logs waiting outside
  for (const [dx, dy] of [[0, 2], [5, 2], [2, 6]] as const) {
    p.ellipse(x + w + 2 + dx, GROUND - dy, 2, 2, '#8a5a2e');
    p.px(x + w + 2 + dx, GROUND - dy, '#e4bd83');
  }
}

function drawStore(p: PixelPainter, look: number, c: Palette): void {
  const w = 28 + look * 3;
  const h = 15 + look * 2;
  const x = MID - w / 2;
  wall(p, x, GROUND, w, h, c);
  roof(p, x - 1, GROUND - h + 1, w + 2, 11 + look, c);
  const doorX = MID - 7;
  p.rect(doorX - 1, GROUND - 13, 16, 13, c.beam);
  for (const dx of [0, 7]) {
    p.rect(doorX + dx, GROUND - 12, 7, 12, '#a5642f');
    p.line(doorX + dx, GROUND - 12, doorX + dx + 6, GROUND - 1, '#e0b070');
    p.line(doorX + dx + 6, GROUND - 12, doorX + dx, GROUND - 1, '#e0b070');
  }
  p.rect(MID - 3, GROUND - h - 6, 6, 5, DARK);
  p.rect(x - 3, GROUND - 6, 6, 6, '#c08a4a');
  p.rect(x - 3, GROUND - 4, 6, 1, '#7d5226');
  if (look > 0) p.rect(x - 2, GROUND - 11, 5, 5, '#d6a25c');
}

function drawForge(p: PixelPainter, look: number, c: Palette): void {
  const w = 26 + look * 3;
  const h = 13 + look * 2;
  const x = MID - w / 2;
  p.rect(x + w - 10, GROUND - h - 18, 8, 20, '#7b7f84');
  p.rect(x + w - 10, GROUND - h - 18, 8, 2, '#a6abb0');
  p.rect(x + w - 4, GROUND - h - 16, 2, 18, '#565b61');
  wall(p, x, GROUND, w, h, { ...c, wall: '#8d9196', shade: '#63686e' });
  roof(p, x - 2, GROUND - h + 1, w + 4, 8 + look, c);
  p.rect(x + 3, GROUND - 10, 13, 10, '#3a1a0c');
  p.rect(x + 5, GROUND - 6, 9, 6, '#e2541c');
  p.rect(x + 7, GROUND - 5, 5, 5, '#ffb437');
  // Anvil
  p.rect(x + w - 8, GROUND - 6, 7, 2, '#39414a');
  p.rect(x + w - 6, GROUND - 4, 3, 4, '#272d34');
}

function drawTower(p: PixelPainter, look: number, c: Palette): void {
  const w = 12 + look * 2;
  const h = 24 + look * 3;
  const x = MID - w / 2;
  wall(p, x, GROUND, w, h, c);
  if (look === 0) {
    p.line(x + 1, GROUND - 3, x + w - 2, GROUND - 13, c.beam);
    p.line(x + w - 2, GROUND - 13, x + 1, GROUND - 23, c.beam);
  } else {
    windowAt(p, MID - 2, GROUND - 17, c);
  }
  door(p, MID - 2, 5, 7, c);
  p.rect(x - 3, GROUND - h - 2, w + 6, 3, c.beam);
  p.rect(x - 1, GROUND - h - 8, w + 2, 6, DARK);
  p.rect(MID - 2, GROUND - h - 7, 4, 5, LIT); // Lantern of the watchman
  roof(p, x - 4, GROUND - h - 7, w + 8, 6, c);
}

function drawHall(p: PixelPainter, look: number, c: Palette): void {
  const w = 34 + look * 2;
  const h = 14 + look * 2;
  const x = MID - w / 2;
  p.rect(x, GROUND - h, w, h, DARK);
  // Goods on the stalls
  const goods = ['#f0c040', '#d9402b', '#8a4fc2', '#ef8a2c'];
  for (let i = 0; i < 4; i++) {
    p.rect(x + 2 + i * 8, GROUND - 5, 7, 5, '#9a6234');
    for (let j = 0; j < 3; j++) p.rect(x + 3 + i * 8 + j * 2, GROUND - 7 + (j % 2), 2, 2, goods[i]);
  }
  for (let i = 0; i <= 4; i++) {
    const at = x + Math.round((i * (w - 3)) / 4);
    p.rect(at, GROUND - h, 3, h, c.wall);
    p.rect(at + 2, GROUND - h, 1, h, c.shade);
  }
  p.rect(x - 1, GROUND - h - 1, w + 2, 3, c.beam);
  roof(p, x - 3, GROUND - h, w + 6, 9 + look, c);
  // Bell turret
  p.rect(MID - 4, GROUND - h - 15 - look, 8, 8, c.wall);
  p.rect(MID - 2, GROUND - h - 13 - look, 4, 5, DARK);
  p.rect(MID - 1, GROUND - h - 12 - look, 2, 3, GOLD);
  roof(p, MID - 6, GROUND - h - 14 - look, 12, 4, c);
}

function drawWell(p: PixelPainter, look: number, c: Palette): void {
  const w = 20 + look * 3;
  const x = MID - w / 2;
  // Posts, windlass and rope under a small roof
  p.rect(x + 1, GROUND - 24 - look, 3, 20, c.beam);
  p.rect(x + w - 4, GROUND - 24 - look, 3, 20, c.beam);
  p.rect(x + 2, GROUND - 19, w - 4, 2, '#8a5a2e');
  p.rect(MID - 1, GROUND - 18, 1, 7, '#e8d6a8');
  p.rect(MID - 3, GROUND - 13, 5, 4, '#a5642f');
  p.rect(MID - 3, GROUND - 13, 5, 1, '#8fe0ff');
  roof(p, x - 3, GROUND - 22 - look, w + 6, 8 + look, c);
  // Round stone kerb, full of water
  const stone = look === 0 ? c.wall : '#aeb5ba';
  const shade = look === 0 ? c.shade : '#767e86';
  p.rect(x - 1, GROUND - 9, w + 2, 9, stone);
  p.rect(x + w - 3, GROUND - 9, 4, 9, shade);
  p.rect(x - 1, GROUND - 9, w + 2, 2, '#4fb9e8');
  p.rect(x + 3, GROUND - 9, 5, 1, '#c9f2ff');
  for (let i = 0; i < w - 2; i += 6) {
    p.rect(x + i, GROUND - 4, 1, 4, shade);
    p.rect(x + i + 3, GROUND - 7, 1, 3, shade);
  }
  p.rect(x - 1, GROUND - 4, w + 2, 1, shade);
}

function drawApiary(p: PixelPainter, look: number, c: Palette): void {
  const w = 22 + look * 3;
  const h = 13 + look * 2;
  const x = MID - w / 2 - 6;
  wall(p, x, GROUND, w, h, c);
  roof(p, x - 2, GROUND - h + 1, w + 4, 9 + look, c);
  door(p, x + 3, 5, 8, c);
  // Honeycomb on the front
  for (const [dx, dy] of [[0, 0], [5, 0], [2, 4]] as const) {
    p.rect(x + w - 12 + dx, GROUND - h + 3 + dy, 4, 3, '#e09a1c');
    p.rect(x + w - 11 + dx, GROUND - h + 3 + dy, 2, 2, GOLD);
  }
  // Straw hives beside it, with their bees
  for (const at of look === 2 ? [0, 6] : [2]) {
    const hx = x + w + 1 + at;
    for (let row = 0; row < 9; row++) {
      const inset = row < 2 ? 2 - row : 0;
      p.rect(hx + inset, GROUND - 9 + row, 7 - inset * 2, 1, row % 2 ? '#c58a2a' : '#f0c258');
    }
    p.rect(hx + 2, GROUND - 3, 3, 2, DARK);
  }
  for (const [bx, by] of [[3, 15], [9, 20]] as const) {
    p.rect(x + w + bx, GROUND - by, 2, 2, GOLD);
    p.px(x + w + bx + 1, GROUND - by - 1, '#ffffff');
  }
}

function drawShrine(p: PixelPainter, look: number, c: Palette): void {
  const w = 20 + look * 3;
  const h = 15 + look * 2;
  const x = MID - w / 2;
  // Steeple behind the nave, crowned with Amber
  p.rect(MID - 4, GROUND - h - 17, 8, 14, c.wall);
  p.rect(MID + 2, GROUND - h - 17, 2, 14, c.shade);
  roof(p, MID - 6, GROUND - h - 15, 12, 6, c);
  p.rect(MID - 2, GROUND - h - 25, 4, 5, '#f08a1c');
  p.rect(MID - 1, GROUND - h - 25, 2, 3, '#ffd88a');
  wall(p, x, GROUND, w, h, c);
  roof(p, x - 2, GROUND - h + 1, w + 4, 8 + look, c);
  door(p, MID - 3, 7, 9, c);
  // Round window glowing like Amber
  p.ellipse(MID, GROUND - h + 3, 3, 3, c.beam);
  p.ellipse(MID, GROUND - h + 3, 2, 2, '#ffa62e');
  if (look > 0) for (const at of [2, w - 6]) p.rect(x + at, GROUND - 10, 3, 6, '#ffb84d');
}

function drawGarden(p: PixelPainter, look: number, c: Palette): void {
  const w = 30 + look * 3;
  const h = 16 + look * 2;
  const x = MID - w / 2;
  // Glasshouse open on its flower beds
  p.rect(x, GROUND - h, w, h, c.beam);
  for (let dx = 1; dx < w - 3; dx += 7) {
    p.rect(x + dx + 1, GROUND - h + 2, 5, h - 7, '#b9e6ea');
    p.rect(x + dx + 1, GROUND - h + 2, 2, 4, '#f2feff');
  }
  p.rect(x, GROUND - 5, w, 5, c.wall);
  p.rect(x, GROUND - 2, w, 2, c.shade);
  for (let row = 0; row < 8 + look; row++) {
    const inset = Math.round(row * 1.7);
    p.rect(x + inset, GROUND - h - row, w - inset * 2, 1, row % 3 === 2 ? c.roofShade : '#9fd8e0');
  }
  for (const [i, color] of ['#ff9fc0', '#ffd35a', '#c9a2f2', '#ff8a6b', '#fff3fb'].entries()) {
    const at = x + 3 + i * Math.floor((w - 6) / 4.5);
    p.rect(at, GROUND - 7, 1, 3, '#4f9a33');
    p.ellipse(at, GROUND - 8, 1.6, 1.4, color);
  }
  for (const [dx, dy, color] of [[6, 14, '#b5e4f5'], [w - 9, 19, '#e2c8ff']] as const) {
    p.rect(x + dx - 2, GROUND - h - dy + 8, 2, 3, color);
    p.rect(x + dx + 1, GROUND - h - dy + 8, 2, 3, color);
    p.rect(x + dx, GROUND - h - dy + 8, 1, 3, '#4a3a70');
  }
}

const DRAWERS: Record<VillageBuildingId, (p: PixelPainter, look: number, c: Palette) => void> = {
  house: drawHouse,
  stable: drawStable,
  workshop: drawWorkshop,
  store: drawStore,
  forge: drawForge,
  tower: drawTower,
  hall: drawHall,
  well: drawWell,
  garden: drawGarden,
  apiary: drawApiary,
  shrine: drawShrine,
};

/** Wood at first, then bricks and stone, each from its own plans. */
export function getBuildingLook(level: number): number {
  return level >= VILLAGE_PLAN_LEVELS.stone ? 2 : level >= VILLAGE_PLAN_LEVELS.brick ? 1 : 0;
}

const cache = new Map<string, HTMLCanvasElement>();

export function getBuildingSprite(id: VillageBuildingId, level: number): HTMLCanvasElement {
  const look = getBuildingLook(level);
  const key = `${id}:${look}:${level >= VILLAGE_MAX_LEVEL}`;
  let sprite = cache.get(key);
  if (!sprite) {
    const p = new PixelPainter(BUILDING_W, BUILDING_H);
    DRAWERS[id](p, look, PALETTES[look]);
    if (level >= VILLAGE_MAX_LEVEL) {
      // Banner of a finished building
      p.rect(3, GROUND - 16, 1, 16, '#6b4322');
      p.rect(4, GROUND - 16, 5, 4, GOLD);
      p.px(8, GROUND - 13, '#c98a12');
    }
    p.outline();
    sprite = p.canvas;
    cache.set(key, sprite);
  }
  return sprite;
}

/** The part of the sprite that is drawn. */
export function getBuildingBox(sprite: HTMLCanvasElement): { x: number; y: number; w: number; h: number } {
  const { width, height } = sprite;
  const data = sprite.getContext('2d')?.getImageData(0, 0, width, height).data;
  let [x0, y0, x1, y1] = [width, height, 0, 0];
  for (let i = 0; data && i < width * height; i++) {
    if (data[i * 4 + 3] === 0) continue;
    const x = i % width;
    const y = Math.floor(i / width);
    [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x + 1), Math.max(y1, y + 1)];
  }
  return x1 > x0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : { x: 0, y: 0, w: width, h: height };
}
