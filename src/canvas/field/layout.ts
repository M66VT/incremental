/** Field geometry: where the grid, fence and tiles sit on screen. */
import { GRID_SIZE } from '../../engine/config';
import type { FieldLayout } from '../backdrop';

export function computeLayout(width: number, height: number): FieldLayout {
  const horizonH = Math.max(66, Math.min(112, Math.floor(height * 0.19)));
  // Symmetric horizontal margins so all 25 plots, fence & footpath are DEAD-CENTERED on screen
  // while keeping comfortable clearance for the slim right-edge Wave signpost!
  const sideMargin = 38;
  const padTop = horizonH + 22;
  const padBottom = 34;
  const availW = Math.max(180, width - sideMargin * 2);
  const availH = Math.max(180, height - padTop - padBottom);
  const tileGap = 6;
  const maxTile = Math.floor((Math.min(availW, availH) - tileGap * (GRID_SIZE - 1)) / GRID_SIZE);
  const tileSize = Math.max(36, Math.min(68, maxTile));
  const stride = tileSize + tileGap;
  const gridTotal = tileSize * GRID_SIZE + tileGap * (GRID_SIZE - 1);
  const gridX = Math.floor((width - gridTotal) / 2);
  const gridY = Math.floor(padTop + (availH - gridTotal) / 2);
  const pad = 10;

  return {
    width,
    height,
    horizonH,
    gridX,
    gridY,
    gridTotal,
    tileSize,
    tileGap,
    stride,
    fenceX: gridX - pad,
    fenceY: gridY - pad,
    fenceW: gridTotal + pad * 2,
    fenceH: gridTotal + pad * 2,
    pathCx: Math.floor(gridX + gridTotal / 2),
  };
}

export function getTileCenter(
  layout: FieldLayout,
  index: number,
): { cx: number; cy: number } {
  const col = index % GRID_SIZE;
  const row = Math.floor(index / GRID_SIZE);
  return {
    cx: layout.gridX + col * layout.stride + layout.tileSize / 2,
    cy: layout.gridY + row * layout.stride + layout.tileSize / 2,
  };
}
