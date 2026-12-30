/** The still part of the landscape, painted once per zone and screen size. */
import { getBrookY, getTreeBox, type FieldLayout } from '../field/layout';
import { getSprite } from '../sprites';
import { tintSprite } from '../sprites/recolor';
import { drawRidge, drawSky, drawZoneProps } from './scenery';
import { mixHex, toneIn, toRgb, type Palette, type ZoneTheme } from './themes';

type Ctx = CanvasRenderingContext2D;

function drawHillLayer(
  ctx: Ctx,
  { width, horizonH }: FieldLayout,
  color: string,
  heightAt: (x: number) => number,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, horizonH + 18);
  for (let x = 0; x <= width + 10; x += 10) ctx.lineTo(x, heightAt(x));
  ctx.lineTo(width, horizonH + 18);
  ctx.closePath();
  ctx.fill();
}

function drawHorizon(ctx: Ctx, layout: FieldLayout, theme: ZoneTheme): void {
  const { width, horizonH } = layout;
  const { colors } = theme;
  drawHillLayer(
    ctx,
    layout,
    colors.hillFar,
    (x) => horizonH - 25 - Math.abs(Math.sin(x * 0.013 + 0.4)) * 13 - Math.cos(x * 0.007) * 4,
  );
  drawHillLayer(
    ctx,
    layout,
    colors.hillMid,
    (x) => horizonH - 17 - Math.sin(x * 0.018 + 0.6) * 8 - Math.cos(x * 0.008) * 4,
  );

  // Village belfry on the far ridge
  const vx = Math.floor(width * 0.45);
  const vy = horizonH - 21;
  ctx.fillStyle = colors.village;
  ctx.fillRect(vx - 10, vy + 3, 7, 7);
  ctx.fillRect(vx, vy - 2, 5, 12);
  ctx.fillRect(vx + 1, vy - 5, 3, 3);
  ctx.fillRect(vx + 8, vy + 4, 8, 6);
  ctx.fillStyle = colors.window;
  ctx.fillRect(vx - 7, vy + 5, 2, 2);
  ctx.fillRect(vx + 2, vy + 1, 1, 2);
  ctx.fillRect(vx + 11, vy + 6, 2, 2);

  drawHillLayer(ctx, layout, colors.hillNear, (x) => horizonH - 8 - Math.sin(x * 0.024 + 2.4) * 5);
  drawRidge(ctx, layout, theme);
  ctx.fillStyle = `rgba(${toRgb(colors.mist)}, 0.28)`;
  ctx.fillRect(0, horizonH - 4, width, 8);
}

function drawMeadow(ctx: Ctx, { width, height, horizonH, fenceY, pathCx }: FieldLayout, colors: Palette): void {
  ctx.fillStyle = colors.meadow;
  ctx.fillRect(0, horizonH, width, height - horizonH);
  ctx.fillStyle = colors.meadowDark;
  for (let i = 0; i < 16; i++) {
    const x = (i * 83 + 17) % Math.max(1, Math.floor(width - 24));
    const y = horizonH + 8 + ((i * 59 + 11) % Math.max(1, Math.floor(height - horizonH - 20)));
    ctx.fillRect(x, y, 24 + (i % 3) * 12, 10 + (i % 2) * 8);
  }
  // Footpath down to the gate
  ctx.fillStyle = colors.pathEdge;
  ctx.fillRect(pathCx - 19, horizonH - 4, 38, fenceY - horizonH + 6);
  ctx.fillStyle = colors.path;
  ctx.fillRect(pathCx - 15, horizonH - 4, 30, fenceY - horizonH + 6);
  ctx.fillStyle = 'rgba(255, 248, 230, 0.3)';
  for (let y = horizonH + 8, i = 0; y < fenceY - 12; y += 17, i++) {
    ctx.fillRect(pathCx - 9 + (i % 2) * 11, y, 8, 4);
  }
}

function drawBrook(ctx: Ctx, layout: FieldLayout, theme: ZoneTheme): void {
  const brookY = getBrookY(layout);
  if (brookY === null) return;
  const { colors } = theme;
  for (let x = 0; x < layout.width; x += 6) {
    const y = brookY + Math.round(Math.sin(x * 0.045) * 3);
    ctx.fillStyle = colors.bank;
    ctx.fillRect(x, y - 3, 6, 13);
    ctx.fillStyle = colors.waterDark;
    ctx.fillRect(x, y - 1, 6, 9);
    ctx.fillStyle = colors.water;
    ctx.fillRect(x, y, 6, 6);
  }
  // Footbridge
  const bx = layout.pathCx - 13;
  const by = brookY - 4;
  ctx.fillStyle = toneIn(theme, '#472814');
  ctx.fillRect(bx - 1, by, 28, 13);
  ctx.fillStyle = toneIn(theme, '#9e6234');
  ctx.fillRect(bx, by + 1, 26, 11);
  ctx.fillStyle = toneIn(theme, '#cc8d52');
  for (let x = bx + 2; x < bx + 24; x += 4) ctx.fillRect(x, by + 2, 2, 9);
  ctx.fillStyle = toneIn(theme, '#5c3419');
  ctx.fillRect(bx - 1, by, 28, 2);
  ctx.fillRect(bx - 1, by + 11, 28, 2);
}

/** Wild pasture inside the fence: plots are cleared from it one by one. */
function drawCourtyard(ctx: Ctx, { fenceX, fenceY, fenceW, fenceH, pathCx }: FieldLayout, theme: ZoneTheme): void {
  const { colors } = theme;
  ctx.fillStyle = colors.yard;
  ctx.fillRect(fenceX + 2, fenceY + 2, fenceW - 4, fenceH - 4);
  ctx.fillStyle = colors.yardDark;
  for (let i = 0; i < 14; i++) {
    const x = fenceX + 8 + ((i * 57 + 13) % Math.max(12, fenceW - 38));
    const y = fenceY + 8 + ((i * 43 + 7) % Math.max(12, fenceH - 26));
    ctx.fillRect(x, y, 20 + (i % 3) * 10, 9 + (i % 2) * 7);
  }
  ctx.fillStyle = colors.yardLight;
  for (let i = 0; i < 10; i++) {
    const x = fenceX + 12 + ((i * 71 + 29) % Math.max(12, fenceW - 34));
    const y = fenceY + 10 + ((i * 37 + 19) % Math.max(12, fenceH - 24));
    ctx.fillRect(x, y, 16 + (i % 2) * 10, 7 + (i % 3) * 4);
  }

  // Worn path from the gate to the first plot, with stepping stones
  const length = Math.floor(fenceH * 0.5);
  ctx.fillStyle = colors.pathEdge;
  ctx.fillRect(pathCx - 11, fenceY + 2, 22, length - 12);
  ctx.fillStyle = colors.path;
  ctx.fillRect(pathCx - 8, fenceY + 2, 16, length - 14);
  ctx.fillStyle = mixHex(colors.path, '#ffffff', 0.25);
  ctx.fillRect(pathCx - 5, fenceY + 12, 6, 4);
  ctx.fillRect(pathCx + 1, fenceY + 26, 6, 4);
  ctx.fillRect(pathCx - 4, fenceY + 42, 7, 4);
  ctx.fillRect(pathCx + 1, fenceY + 58, 6, 4);

  // Timber fence and its posts
  ctx.strokeStyle = colors.fence;
  ctx.lineWidth = 3;
  ctx.strokeRect(fenceX, fenceY, fenceW, fenceH);
  ctx.strokeStyle = colors.fenceLight;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(fenceX + 1, fenceY + 1, fenceW - 2, fenceH - 2);
  const right = fenceX + fenceW;
  const bottom = fenceY + fenceH;
  const posts: [number, number][] = [
    [fenceX, fenceY],
    [right, fenceY],
    [fenceX, bottom],
    [right, bottom],
    [fenceX + Math.floor(fenceW * 0.34), fenceY],
    [fenceX + Math.floor(fenceW * 0.66), fenceY],
    [fenceX + Math.floor(fenceW * 0.5), bottom],
    [fenceX, fenceY + Math.floor(fenceH * 0.5)],
    [right, fenceY + Math.floor(fenceH * 0.5)],
  ];
  for (const [x, y] of posts) {
    ctx.fillStyle = mixHex(colors.fence, '#000000', 0.35);
    ctx.fillRect(x - 4, y - 5, 9, 10);
    ctx.fillStyle = mixHex(colors.fence, colors.fenceLight, 0.6);
    ctx.fillRect(x - 3, y - 4, 7, 8);
    ctx.fillStyle = mixHex(colors.fenceLight, '#ffffff', 0.15);
    ctx.fillRect(x - 3, y - 4, 7, 2);
  }

  // Open gate
  ctx.fillStyle = colors.path;
  ctx.fillRect(pathCx - 13, fenceY - 3, 26, 7);
  ctx.fillStyle = colors.fence;
  ctx.fillRect(pathCx - 15, fenceY - 4, 3, 8);
  ctx.fillRect(pathCx + 12, fenceY - 4, 3, 8);
}

function drawMotherTree(ctx: Ctx, layout: FieldLayout, theme: ZoneTheme): void {
  const { x, y, size } = getTreeBox(layout);
  ctx.fillStyle = 'rgba(26, 16, 8, 0.25)';
  ctx.beginPath();
  ctx.ellipse(x + size * 0.5, y + size - 6, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  const sprite = tintSprite(getSprite(`tree_${theme.tree}`), theme.colors.shade, theme.shadeStrength * 0.35);
  ctx.drawImage(sprite, x, y, size, size);
}

export function paintTerrain(ctx: Ctx, layout: FieldLayout, theme: ZoneTheme): void {
  ctx.imageSmoothingEnabled = false;
  drawSky(ctx, layout, theme);
  drawHorizon(ctx, layout, theme);
  drawMeadow(ctx, layout, theme.colors);
  drawZoneProps(ctx, layout, theme);
  drawBrook(ctx, layout, theme);
  drawCourtyard(ctx, layout, theme);
  drawMotherTree(ctx, layout, theme);
}
