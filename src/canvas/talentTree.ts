/** Backdrop of each branch of the Talent tree, and the arrows between its talents. */
import { TALENT_COLS, TALENT_ROWS } from '../engine/config';
import type { TalentBranchId } from '../engine/types';
import { blob, glow, rect } from './sceneBrush';

const CELL_W = 46;
const CELL_H = 36;
export const TREE_W = CELL_W * TALENT_COLS;
export const TREE_H = CELL_H * TALENT_ROWS;
/** Half of a talent frame, where arrows start and end. */
const NODE_HALF = 12;

export interface TreeLink {
  from: { row: number; col: number };
  to: { row: number; col: number };
  /** The talent it leads to can be learnt. */
  open: boolean;
}

type Ctx = CanvasRenderingContext2D;

/** Centre of a place of the grid, in canvas pixels. */
export function getTalentCenter(row: number, col: number): { x: number; y: number } {
  return { x: (col + 0.5) * CELL_W, y: (row + 0.5) * CELL_H };
}

function bands(ctx: Ctx, colors: readonly string[]): void {
  const h = Math.ceil(TREE_H / colors.length);
  colors.forEach((color, i) => rect(ctx, 0, i * h, TREE_W, h, color));
}

/** Dusk over the wheat, a great scythe planted in the field. */
function drawHarvest(ctx: Ctx, clock: number): void {
  bands(ctx, ['#2e1626', '#3d1c29', '#4f242a', '#63302a', '#743d29', '#7d4828']);
  glow(ctx, 132, 148, 60, '255, 170, 70', 0.08);
  blob(ctx, 132, 148, 22, 22, '#b8642c');
  blob(ctx, 132, 148, 17, 17, '#cf7f35');
  blob(ctx, 30, TREE_H - 32, 90, 26, '#4a2a22');
  blob(ctx, 160, TREE_H - 28, 80, 26, '#41241f');

  // Handle, then the blade curving down from its top
  for (let y = 40; y < TREE_H - 24; y++) rect(ctx, 104 - (y - 40) * 0.24, y, 4, 1, y % 24 === 0 ? '#2c1715' : '#3a201b');
  for (let i = 0; i <= 80; i++) {
    const t = i / 80;
    const width = Math.round(13 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.15)));
    rect(ctx, 104 - t * 84, 36 + t * t * 44, 2, width, '#5d4348');
    rect(ctx, 104 - t * 84, 36 + t * t * 44 + width, 2, 1, '#93757a');
  }

  for (let layer = 0; layer < 3; layer++) {
    const color = ['#6e4420', '#8a5a24', '#a8742c'][layer];
    for (let x = layer * 2; x < TREE_W; x += 6) {
      const sway = Math.round(Math.sin(clock * 1.3 + x * 0.09 + layer) * 1.5);
      const top = TREE_H - 34 + layer * 9 + ((x * 7) % 5);
      rect(ctx, x, top + 6, 1, TREE_H - top, color);
      rect(ctx, x + sway - 1, top, 3, 7, color);
    }
  }
  for (let i = 0; i < 12; i++) {
    const y = TREE_H - ((clock * 7 + i * 43) % TREE_H);
    rect(ctx, ((i * 53) % TREE_W) + Math.sin(clock + i) * 4, y, 1, 1, '#ffc766');
  }
}

/** An old tree by a stream, with fireflies in its shade. */
function drawNature(ctx: Ctx, clock: number): void {
  bands(ctx, ['#0f2a2a', '#12322c', '#163b2e', '#1a4430', '#1e4b31', '#1b432c']);
  for (let i = 0; i < 9; i++) rect(ctx, (i * 23) % TREE_W, 50, 5, TREE_H - 72, '#12322a');

  // Trunk with its roots, boughs, then the leaves
  rect(ctx, 82, 70, 20, TREE_H - 90, '#33291f');
  rect(ctx, 82, 70, 5, TREE_H - 90, '#43362a');
  for (let i = 0; i < 24; i++) {
    rect(ctx, 82 - i, TREE_H - 42 + i * 0.6, 3, 8, '#33291f');
    rect(ctx, 100 + i, TREE_H - 42 + i * 0.6, 3, 8, '#2b2219');
    rect(ctx, 84 - i * 1.4, 104 - i, 4, 5, '#33291f');
    rect(ctx, 98 + i * 1.4, 112 - i, 4, 5, '#2b2219');
  }
  for (const [x, y, rx, ry] of [[40, 70, 42, 22], [144, 74, 42, 22], [92, 46, 62, 30], [92, 20, 42, 18]] as const) {
    blob(ctx, x, y, rx, ry, '#1d5233');
    blob(ctx, x - 4, y - 4, rx - 8, ry - 7, '#25633a');
  }
  for (let i = 0; i < 46; i++) rect(ctx, 10 + ((i * 37) % 164), 8 + ((i * 23) % 76), 2, 1, '#37804a');

  rect(ctx, 0, TREE_H - 20, TREE_W, 20, '#1b4f66');
  rect(ctx, 0, TREE_H - 21, TREE_W, 2, '#2c6a3a');
  for (let i = 0; i < 14; i++) {
    rect(ctx, (i * 31 + clock * 9) % TREE_W, TREE_H - 15 + ((i * 5) % 12), 7, 1, '#3f86a0');
  }
  for (let i = 0; i < 14; i++) {
    const x = ((i * 47) % TREE_W) + Math.sin(clock * 0.7 + i * 2) * 7;
    const y = 90 + ((i * 31) % 104) + Math.cos(clock * 0.9 + i) * 5;
    if (Math.floor(clock * 2 + i) % 4 !== 0) rect(ctx, x, y, 2, 2, '#d5f28a');
  }
}

/** Moonlit hill of clovers, dew falling from the stars. */
function drawFortune(ctx: Ctx, clock: number): void {
  bands(ctx, ['#150f33', '#1b143f', '#221a4c', '#2a2059', '#332766', '#3a2c70']);
  for (let i = 0; i < 60; i++) {
    const dim = Math.floor(clock * 1.5 + i * 1.3) % 5 === 0;
    rect(ctx, (i * 71) % TREE_W, (i * 37) % 170, 1, 1, dim ? '#4f4288' : '#b9a6f2');
  }
  glow(ctx, 92, 74, 66, '180, 150, 255', 0.05);
  blob(ctx, 92, 74, 36, 36, '#5b4b93');
  blob(ctx, 88, 70, 30, 30, '#6a59a6');
  blob(ctx, 104, 84, 6, 5, '#574790');
  blob(ctx, 78, 60, 8, 6, '#5e4e98');
  blob(ctx, 84, 90, 4, 3, '#5e4e98');

  blob(ctx, 40, TREE_H + 4, 100, 36, '#1e2f45');
  blob(ctx, 150, TREE_H + 6, 90, 34, '#19283c');
  for (let i = 0; i < 16; i++) {
    const x = 6 + ((i * 41) % (TREE_W - 12));
    const y = TREE_H - 18 + ((i * 7) % 14);
    rect(ctx, x, y + 2, 1, 4, '#3f4f7e');
    for (const [dx, dy] of [[-2, 0], [1, 0], [-1, -2], [0, 1]]) rect(ctx, x + dx, y + dy, 2, 2, '#7d5fc4');
  }
  for (let i = 0; i < 12; i++) {
    const y = (clock * 14 + i * 53) % (TREE_H - 20);
    rect(ctx, (i * 59 + 9) % TREE_W, y, 1, 3, i % 4 === 0 ? '#ffd766' : '#7fd8f0');
  }
}

const BACKDROPS: Record<TalentBranchId, (ctx: Ctx, clock: number) => void> = {
  harvest: drawHarvest,
  nature: drawNature,
  fortune: drawFortune,
};

/** Goes down from a talent, across in the gap above the next one, then down into it. */
function getLinkPath({ from, to }: TreeLink): { x: number; y: number }[] {
  const start = getTalentCenter(from.row, from.col);
  const end = getTalentCenter(to.row, to.col);
  const turn = end.y - CELL_H / 2;
  return [
    { x: start.x, y: start.y + NODE_HALF },
    { x: start.x, y: turn },
    { x: end.x, y: turn },
    { x: end.x, y: end.y - NODE_HALF - 1 },
  ];
}

/** `grow` widens it, to draw its outline. */
function drawArrow(ctx: Ctx, path: readonly { x: number; y: number }[], grow: number, color: string): void {
  const tip = path[path.length - 1];
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]];
    const x = Math.min(a.x, b.x) - 1 - grow;
    const y = Math.min(a.y, b.y) - 1 - grow;
    rect(ctx, x, y, Math.abs(a.x - b.x) + 2 + grow * 2, Math.abs(a.y - b.y) + 2 + grow * 2, color);
  }
  for (let i = 0; i < 4; i++) rect(ctx, tip.x - 4 + i - grow, tip.y - 3 + i, 8 - i * 2 + grow * 2, 1 + grow, color);
}

/** A spark runs along an open path. */
function drawSpark(ctx: Ctx, path: readonly { x: number; y: number }[], clock: number): void {
  const lengths = path.slice(1).map((b, i) => Math.abs(b.x - path[i].x) + Math.abs(b.y - path[i].y));
  let left = (clock * 22) % (lengths.reduce((a, b) => a + b, 0) + 30);
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i]) {
      const t = lengths[i] === 0 ? 0 : left / lengths[i];
      rect(ctx, path[i].x + (path[i + 1].x - path[i].x) * t - 1, path[i].y + (path[i + 1].y - path[i].y) * t - 1, 2, 2, '#fffbe0');
      return;
    }
    left -= lengths[i];
  }
}

export function drawTalentBranch(ctx: Ctx, branch: TalentBranchId, links: readonly TreeLink[], clock: number): void {
  BACKDROPS[branch](ctx, clock);
  for (const open of [false, true]) { // Lit paths stay on top
    const paths = links.filter((link) => link.open === open).map(getLinkPath);
    for (const path of paths) drawArrow(ctx, path, 1, '#150d0a');
    for (const path of paths) drawArrow(ctx, path, 0, open ? '#ffcf3d' : '#7b7480');
    if (open && clock > 0) for (const path of paths) drawSpark(ctx, path, clock);
  }
}
