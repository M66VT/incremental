// Pure responsive farm layout geometry and hit-testing helpers.

import { GRID_SIZE } from '../../engine/config';
import type { FarmLayout, Rect } from './types';

export const TILE_COUNT = GRID_SIZE * GRID_SIZE;

export interface RectPadding {
  left?: number;
  right?: number;
  top?: number;
  bottom?: number;
}

export function createDefaultFarmLayout(): FarmLayout {
  const tileSize = 48;
  const tileGap = 6;
  const stride = tileSize + tileGap;
  const gridTotal = tileSize * GRID_SIZE + tileGap * (GRID_SIZE - 1);
  const pad = 11;
  return {
    width: 0,
    height: 0,
    horizonH: 58,
    rightRailReserve: 56,
    leftMargin: 10,
    gridX: 0,
    gridY: 0,
    gridTotal,
    tileSize,
    tileGap,
    stride,
    pathCx: Math.floor(gridTotal / 2),
    fenceRect: { x: -pad, y: -pad, w: gridTotal + pad * 2, h: gridTotal + pad * 2 },
    millRect: { x: 0, y: 0, w: 62, h: 62 },
    treeRect: { x: 0, y: 0, w: 72, h: 72 },
  };
}

export function computeFarmLayout(width: number, height: number): FarmLayout {
  const rightRailReserve = 56;
  const leftMargin = 10;
  const horizonH = Math.max(58, Math.min(108, Math.floor(height * 0.19)));
  const paddingTop = horizonH + 10;
  const paddingBottom = 40;
  const availW = width - leftMargin - rightRailReserve;
  const availH = height - paddingTop - paddingBottom;
  const tileGap = 6;
  const maxTile = Math.floor(
    (Math.min(availW, availH) - tileGap * (GRID_SIZE - 1)) / GRID_SIZE,
  );
  const tileSize = Math.max(40, Math.min(82, maxTile));
  const stride = tileSize + tileGap;
  const gridTotal = tileSize * GRID_SIZE + tileGap * (GRID_SIZE - 1);
  const gridX = Math.floor(leftMargin + (availW - gridTotal) / 2);
  const gridY = Math.floor(paddingTop + (availH - gridTotal) / 2);
  const pad = 11;
  const fenceRect: Rect = {
    x: gridX - pad,
    y: gridY - pad,
    w: gridTotal + pad * 2,
    h: gridTotal + pad * 2,
  };
  const pathCx = Math.floor(gridX + gridTotal / 2);

  const treeSize = 72;
  const treeRect: Rect = {
    x: Math.max(4, gridX - 18),
    y: Math.max(4, gridY - 68),
    w: treeSize,
    h: treeSize,
  };

  const millSize = 70;
  const millRect: Rect = {
    x: Math.min(width - rightRailReserve - millSize + 4, gridX + gridTotal - millSize + 14),
    y: Math.max(2, gridY - 68),
    w: millSize,
    h: millSize,
  };

  return {
    width,
    height,
    horizonH,
    rightRailReserve,
    leftMargin,
    gridX,
    gridY,
    gridTotal,
    tileSize,
    tileGap,
    stride,
    pathCx,
    fenceRect,
    millRect,
    treeRect,
  };
}

export function hitTestRect(
  localX: number,
  localY: number,
  rect: Rect,
  pad?: RectPadding,
): boolean {
  const left = pad?.left ?? 0;
  const right = pad?.right ?? 0;
  const top = pad?.top ?? 0;
  const bottom = pad?.bottom ?? 0;
  return (
    localX >= rect.x - left &&
    localX <= rect.x + rect.w + right &&
    localY >= rect.y - top &&
    localY <= rect.y + rect.h + bottom
  );
}

export function hitTestTile(layout: FarmLayout, localX: number, localY: number): number | null {
  const rx = localX - layout.gridX;
  const ry = localY - layout.gridY;
  if (rx < 0 || ry < 0) return null;

  const col = Math.floor(rx / layout.stride);
  const row = Math.floor(ry / layout.stride);
  if (col < 0 || col >= GRID_SIZE || row < 0 || row >= GRID_SIZE) return null;

  const withinX = rx - col * layout.stride;
  const withinY = ry - row * layout.stride;
  if (withinX > layout.tileSize || withinY > layout.tileSize) return null;

  return row * GRID_SIZE + col;
}

export function getTileCenter(layout: FarmLayout, index: number): { cx: number; cy: number } {
  const col = index % GRID_SIZE;
  const row = Math.floor(index / GRID_SIZE);
  return {
    cx: layout.gridX + col * layout.stride + layout.tileSize / 2,
    cy: layout.gridY + row * layout.stride + layout.tileSize / 2,
  };
}

export function getGridCenter(layout: FarmLayout): { cx: number; cy: number } {
  return {
    cx: layout.gridX + layout.gridTotal / 2,
    cy: layout.gridY + layout.gridTotal / 2,
  };
}
