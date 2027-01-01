/** The Road: the convoy walks up to each obstacle, breaks it and loads what it finds. */
import {
  getConvoySupplies,
  getObstacleHp,
  getObstacleMaterial,
  isBigObstacle,
  isGlintVisible,
} from '../../engine/simulation';
import type { GameState, VillageMaterialId } from '../../engine/types';

export const ROAD_W = 240;
export const ROAD_H = 64;
const GROUND_Y = 50;
const OBSTACLE_X = 176;
const STAGES_PER_LAND = 6;

type Ctx = CanvasRenderingContext2D;

/** Countries crossed by the Road, one after the other. */
const LANDS = [
  { sky: '#a9dcea', far: '#6fa06a', near: '#4e8244', ground: '#8f6b3c', grass: '#79ad48' },
  { sky: '#f3cf9b', far: '#c08a5c', near: '#98633c', ground: '#85532f', grass: '#c69a4b' },
  { sky: '#b9c6d6', far: '#7c8a9b', near: '#5d6876', ground: '#5f5a55', grass: '#8b9a7d' },
  { sky: '#4f5b8f', far: '#3b4272', near: '#2b3058', ground: '#3e3a55', grass: '#5a7a78' },
] as const;

const BULK: Record<VillageMaterialId, { dark: string; base: string; light: string }> = {
  wood: { dark: '#4b2e15', base: '#8a5a2c', light: '#d3a061' },
  clay: { dark: '#7a3d22', base: '#bf6b41', light: '#eda078' },
  iron: { dark: '#3a414a', base: '#7c8894', light: '#d2dce5' },
};

function rect(ctx: Ctx, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawHills(ctx: Ctx, color: string, shift: number, height: number, period: number): void {
  ctx.fillStyle = color;
  for (let x = 0; x < ROAD_W; x += 2) {
    const h = Math.round(height * (0.6 + 0.4 * Math.sin(((x + shift) / period) * Math.PI * 2)));
    ctx.fillRect(x, GROUND_Y - h, 2, h);
  }
}

function drawObstacle(ctx: Ctx, material: VillageMaterialId, big: boolean, shake: number): void {
  const c = BULK[material];
  const s = big ? 1.5 : 1;
  const x = OBSTACLE_X + shake;
  if (material === 'wood') {
    // Fallen trunks
    const rows = big ? 4 : 2;
    for (let i = 0; i < rows; i++) {
      const w = (34 - i * 5) * (big ? 1.15 : 1);
      const y = GROUND_Y - 7 - i * 7;
      rect(ctx, x + i * 3, y, w, 8, c.dark);
      rect(ctx, x + i * 3 + 1, y + 1, w - 2, 5, c.base);
      rect(ctx, x + i * 3 + 7, y + 2, w - 12, 1, c.light);
      rect(ctx, x + i * 3 + 1, y + 1, 5, 6, c.light);
      rect(ctx, x + i * 3 + 3, y + 3, 2, 2, c.dark);
    }
    return;
  }
  const h = Math.round(18 * s);
  const w = Math.round(34 * s);
  for (let row = 0; row < h; row++) {
    const half = Math.round((w / 2) * Math.sqrt((row + 2) / (h + 1)));
    const y = GROUND_Y - h + row;
    rect(ctx, x + w / 2 - half - 1, y, half * 2 + 2, 1, c.dark);
    rect(ctx, x + w / 2 - half, y, half * 2, 1, c.base);
    rect(ctx, x + w / 2 - half + 1, y, half * 0.7, 1, row < h * 0.55 ? c.light : c.base);
  }
  const chips = material === 'iron' ? '#ff9d5c' : c.dark;
  for (const [dx, dy] of [[0.35, 0.5], [0.6, 0.35], [0.7, 0.7], [0.25, 0.8]] as const) {
    rect(ctx, x + w * dx, GROUND_Y - h + h * dy, 3, 2, chips);
  }
}

function drawHorse(ctx: Ctx, x: number, trot: number): void {
  rect(ctx, x, GROUND_Y - 13, 17, 8, '#3c2110');
  rect(ctx, x + 1, GROUND_Y - 12, 15, 6, '#9a6234');
  rect(ctx, x + 14, GROUND_Y - 20, 6, 10, '#3c2110');
  rect(ctx, x + 15, GROUND_Y - 19, 4, 9, '#9a6234');
  rect(ctx, x + 18, GROUND_Y - 18, 4, 4, '#b67a45');
  rect(ctx, x + 13, GROUND_Y - 20, 2, 8, '#4a2a13');
  for (const [leg, phase] of [[2, 0], [5, 2], [11, 1], [14, 3]] as const) {
    const lift = trot && (Math.floor(trot) + phase) % 4 === 0 ? 1 : 0;
    rect(ctx, x + leg, GROUND_Y - 5, 2, 5 - lift, '#5f3a1b');
  }
}

function drawCart(ctx: Ctx, x: number, state: GameState, roll: number): void {
  const { load } = state.village.road;
  // The heap grows with the load, whatever its size
  const total = load.wood + load.clay + load.iron;
  const heap = Math.min(5, Math.floor(Math.log2(total + 1)));
  const colors = (Object.keys(BULK) as VillageMaterialId[]).filter((id) => load[id] > 0);
  for (let row = 0; row < Math.ceil(heap / 2); row++) {
    for (let i = 0; i < 6 - row; i++) {
      const id = colors[(i + row) % Math.max(1, colors.length)];
      if (id) {
        rect(ctx, x + 2 + row * 2 + i * 4, GROUND_Y - 18 - row * 4, 5, 5, BULK[id].dark);
        rect(ctx, x + 3 + row * 2 + i * 4, GROUND_Y - 17 - row * 4, 3, 3, BULK[id].base);
      }
    }
  }
  rect(ctx, x, GROUND_Y - 14, 29, 9, '#3c2110');
  rect(ctx, x + 1, GROUND_Y - 13, 27, 7, '#b17a40');
  rect(ctx, x + 1, GROUND_Y - 10, 27, 1, '#7c5026');
  rect(ctx, x + 28, GROUND_Y - 9, 8, 2, '#5f3a1b');
  for (const wheel of [x + 6, x + 22]) {
    rect(ctx, wheel - 4, GROUND_Y - 7, 8, 8, '#2a170f');
    rect(ctx, wheel - 3, GROUND_Y - 6, 6, 6, '#8a5a2c');
    const spin = Math.floor(roll * 4) % 2;
    rect(ctx, spin ? wheel - 3 : wheel - 1, spin ? GROUND_Y - 4 : GROUND_Y - 6, spin ? 6 : 2, spin ? 2 : 6, '#e2b878');
  }
}

/** A villager with a pick, at the foot of the obstacle. */
function drawWorker(ctx: Ctx, x: number, blow: number, shirt: string): void {
  rect(ctx, x - 1, GROUND_Y - 14, 8, 14, '#2a170f');
  rect(ctx, x + 1, GROUND_Y - 13, 4, 4, '#f0c79a');
  rect(ctx, x, GROUND_Y - 14, 6, 2, '#e6c05a');
  rect(ctx, x, GROUND_Y - 9, 6, 5, shirt);
  rect(ctx, x, GROUND_Y - 4, 2, 4, '#5d4630');
  rect(ctx, x + 4, GROUND_Y - 4, 2, 4, '#5d4630');
  const y = GROUND_Y - 17 + Math.round(blow * 10);
  rect(ctx, x + 6, GROUND_Y - 9, 4, 2, '#f0c79a');
  rect(ctx, x + 9, y + 2, 2, 8 - Math.round(blow * 4), '#8f5b2c');
  rect(ctx, x + 7, y, 8, 2, '#dfe6ea');
}

function drawGlint(ctx: Ctx, x: number, y: number, clock: number): void {
  const size = 5 + Math.round(Math.sin(clock * 8) * 1.5);
  rect(ctx, x - size - 1, y - 2, size * 2 + 3, 5, 'rgba(255, 240, 160, 0.45)');
  rect(ctx, x - 2, y - size - 1, 5, size * 2 + 3, 'rgba(255, 240, 160, 0.45)');
  rect(ctx, x - size, y - 1, size * 2 + 1, 3, '#ffe066');
  rect(ctx, x - 1, y - size, 3, size * 2 + 1, '#ffe066');
  rect(ctx, x - 2, y - 2, 5, 5, '#ffffff');
}

export interface RoadFrame {
  state: GameState;
  clock: number;
  /** 1 right after a tap on the glint, then down to 0. */
  burst: number;
}

export function drawRoad(ctx: Ctx, { state, clock, burst }: RoadFrame): void {
  const { stage, obstacle, hp, supplies } = state.village.road;
  const land = LANDS[Math.floor((stage - 1) / STAGES_PER_LAND) % LANDS.length];
  const travelled = ((stage - 1) * 12 + obstacle) * 23;

  rect(ctx, 0, 0, ROAD_W, GROUND_Y, land.sky);
  drawHills(ctx, land.far, travelled * 0.3, 26, 110);
  drawHills(ctx, land.near, travelled * 0.6 + 40, 15, 64);
  rect(ctx, 0, GROUND_Y, ROAD_W, ROAD_H - GROUND_Y, land.ground);
  rect(ctx, 0, GROUND_Y, ROAD_W, 2, land.grass);
  for (let i = 0; i < 14; i++) {
    const x = (((i * 41 - travelled) % ROAD_W) + ROAD_W) % ROAD_W;
    rect(ctx, x, GROUND_Y + 4 + ((i * 5) % 7), 4, 1, 'rgba(0, 0, 0, 0.22)');
    rect(ctx, x + 11, GROUND_Y - 2, 2, 3, land.grass);
  }

  const big = isBigObstacle(obstacle);
  const beat = (clock * 2) % 1;
  const blow = beat < 0.3 ? beat / 0.3 : Math.max(0, 1 - (beat - 0.3) * 2);
  const shake = burst > 0.5 ? (Math.floor(clock * 40) % 2) * 2 - 1 : 0;
  drawObstacle(ctx, getObstacleMaterial(stage, obstacle), big, shake);

  drawCart(ctx, 66, state, 0);
  drawHorse(ctx, 103, clock * 3);
  drawWorker(ctx, 140, blow, '#3f74b0');
  drawWorker(ctx, 156, 1 - blow, '#c2452f');

  const width = big ? 52 : 38;
  rect(ctx, OBSTACLE_X - 1, GROUND_Y + 6, width + 2, 5, '#24160d');
  rect(ctx, OBSTACLE_X, GROUND_Y + 7, width * Math.min(1, hp / getObstacleHp(stage, obstacle)), 3, '#e2543a');

  // Supplies left: one gauge under the cart
  rect(ctx, 65, GROUND_Y + 6, 60, 5, '#24160d');
  rect(ctx, 66, GROUND_Y + 7, 58 * Math.min(1, supplies / getConvoySupplies(state)), 3, '#7ecb4a');

  if (isGlintVisible(state)) drawGlint(ctx, OBSTACLE_X + width / 2, GROUND_Y - (big ? 18 : 12), clock);
  if (burst > 0) {
    for (let i = 0; i < 10; i++) {
      const angle = i * 0.63;
      const reach = (1 - burst) * 30;
      rect(
        ctx,
        OBSTACLE_X + width / 2 + Math.cos(angle) * reach,
        GROUND_Y - 12 + Math.sin(angle) * reach * 0.8,
        2 + burst * 2,
        2 + burst * 2,
        i % 2 ? '#ffe066' : '#ffffff',
      );
    }
  }
}
