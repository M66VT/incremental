/** Everything that moves around the courtyard: clouds, weather, motes, brook and flowers. */
import { getBrookY, type FieldLayout } from '../field/layout';
import { drawGlow } from '../sprites/recolor';
import { toRgb, type ZoneTheme } from './themes';

type Ctx = CanvasRenderingContext2D;

/** Pseudo-random share between 0 and 1, always the same for one seed. */
function hash(seed: number): number {
  const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function drawClouds(ctx: Ctx, { width }: FieldLayout, theme: ZoneTheme, time: number): void {
  const storm = theme.sky === 'storm';
  const count = storm ? 6 : theme.sky === 'night' ? 2 : 3;
  const rgb = toRgb(theme.colors.cloud);
  for (let c = 0; c < count; c++) {
    const w = (storm ? 74 : 38) + (c % 2) * 14;
    const x = Math.floor(((c * (storm ? 88 : 140) + time * (6 + c * 1.4)) % (width + 130)) - 85);
    const y = (storm ? 2 : 10) + (c % 3) * 12;
    ctx.fillStyle = `rgba(${rgb}, 0.78)`;
    ctx.fillRect(x, y + 4, w, storm ? 11 : 7);
    ctx.fillRect(x + 6, y, w - 14, 6);
    ctx.fillStyle = storm ? 'rgba(150, 214, 204, 0.16)' : 'rgba(255, 255, 255, 0.3)';
    ctx.fillRect(x + 8, y + 1, w - 20, 3);
  }
}

/** Distant lightning, now and then, kept inside the sky so that the crops never flash. */
function drawLightning(ctx: Ctx, { width, horizonH }: FieldLayout, time: number): void {
  const period = 9;
  const strike = Math.floor(time / period);
  const since = time % period;
  if (since > 0.42) return;
  const alpha = since < 0.08 ? 1 : since < 0.14 ? 0.25 : 1 - (since - 0.14) / 0.28;
  let x = Math.floor(width * (0.15 + hash(strike) * 0.7));
  ctx.fillStyle = `rgba(190, 255, 240, ${(alpha * 0.16).toFixed(3)})`;
  ctx.fillRect(0, 0, width, horizonH - 6);
  ctx.fillStyle = `rgba(255, 246, 170, ${alpha.toFixed(3)})`;
  for (let i = 0; i < 6; i++) {
    const y = 16 + i * 10;
    if (y > horizonH - 22) break;
    ctx.fillRect(x, y, 2, 10);
    const step = Math.round((hash(strike * 7 + i) - 0.5) * 14);
    ctx.fillRect(Math.min(x, x + step), y + 9, Math.abs(step) + 2, 2);
    x += step;
  }
}

function drawNightSky(ctx: Ctx, { width, horizonH }: FieldLayout, time: number): void {
  for (let i = 0; i < 7; i++) {
    const alpha = 0.35 + 0.65 * Math.abs(Math.sin(time * (0.7 + hash(i) * 0.8) + i * 2));
    const x = Math.floor(hash(i + 20) * width);
    const y = Math.floor(6 + hash(i + 40) * horizonH * 0.5);
    ctx.fillStyle = `rgba(255, 250, 226, ${alpha.toFixed(2)})`;
    ctx.fillRect(x - 1, y, 3, 1);
    ctx.fillRect(x, y - 1, 1, 3);
  }
  const period = 13;
  const p = (time % period) / 0.9;
  if (p >= 1) return;
  const x = width * (0.2 + hash(Math.floor(time / period)) * 0.4) + p * 90;
  const y = 10 + p * 34;
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = `rgba(255, 244, 214, ${((1 - i / 9) * (1 - p)).toFixed(2)})`;
    ctx.fillRect(Math.round(x - i * 4), Math.round(y - i * 1.5), i === 0 ? 3 : 4, i === 0 ? 3 : 1);
  }
}

function drawBird(ctx: Ctx, { width }: FieldLayout, time: number): void {
  const x = Math.floor(((time * 20) % (width + 130)) - 65);
  const y = Math.floor(22 + Math.sin(time * 1.5) * 4);
  const flap = Math.sin(time * 9) > 0 ? -1 : 1;
  ctx.fillStyle = 'rgba(58, 38, 24, 0.5)';
  ctx.fillRect(x, y, 2, 2);
  ctx.fillRect(x - 3, y + flap, 3, 1);
  ctx.fillRect(x + 2, y + flap, 3, 1);
}

function drawMotes(ctx: Ctx, { width, height, horizonH }: FieldLayout, theme: ZoneTheme, time: number): void {
  const { color, count, motion, glow } = theme.motes;
  const rgb = toRgb(color);
  const range = height - horizonH - 20;
  for (let i = 0; i < count; i++) {
    const phase = hash(i + 3);
    const cycle = motion === 'hover' ? 0 : (time * (0.03 + phase * 0.03) + phase) % 1;
    const start = horizonH + 10 + hash(i + 60) * range;
    const travel = motion === 'rise' ? -cycle * 90 : motion === 'fall' ? cycle * 130 : 0;
    const x = hash(i + 11) * width + Math.sin(time * (0.5 + phase * 0.5) + i * 1.9) * 14;
    const y = start + travel + Math.sin(time * 0.8 + i) * 6;
    const alpha = motion === 'hover' ? 0.2 + 0.8 * Math.abs(Math.sin(time * 0.9 + i * 1.3)) : Math.sin(cycle * Math.PI);
    if (glow) drawGlow(ctx, x, y, 9, rgb, alpha * 0.45);
    ctx.fillStyle = `rgba(${rgb}, ${(alpha * 0.9).toFixed(2)})`;
    ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, motion === 'fall' ? 3 : 2);
  }
}

function drawBrookLife(ctx: Ctx, layout: FieldLayout, time: number, reduced: boolean): void {
  const brookY = getBrookY(layout);
  if (brookY === null) return;
  const { width } = layout;
  const shift = Math.floor((time * 18) % 24) % 18;
  ctx.fillStyle = 'rgba(240, 252, 255, 0.6)';
  for (let x = 8 + shift; x < width - 16; x += 26) {
    const y = brookY + Math.round(Math.sin(x * 0.045) * 3);
    ctx.fillRect(x, y, 7, 1.5);
    ctx.fillRect(x + 11, y + 4, 5, 1);
  }
  if (reduced) return;
  // Golden dragonfly
  const x = Math.floor(((time * 26 + 30) % Math.max(80, width - 20)) + 8);
  const y = Math.floor(brookY - 5 + Math.sin(time * 5.2) * 3);
  ctx.fillStyle = '#ffe375';
  ctx.fillRect(x, y, 3, 1);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.fillRect(x + 1, y + (Math.sin(time * 26) > 0 ? -1 : 1), 2, 1);
}

function drawFlowers(ctx: Ctx, layout: FieldLayout, { colors }: ZoneTheme, time: number): void {
  const { width, height, horizonH, fenceX, fenceY, fenceW, fenceH, pathCx } = layout;
  const sway = Math.sin(time * 2.3) * 1.3;
  for (let i = 0; i < 18; i++) {
    const x = ((i * 73 + 11) % Math.max(1, Math.floor(width - 14))) + 6;
    const y = horizonH + 6 + ((i * 47 + 15) % Math.max(1, Math.floor(height - horizonH - 22)));
    const inYard = x > fenceX - 12 && x < fenceX + fenceW + 12 && y > fenceY - 12 && y < fenceY + fenceH + 12;
    if (inYard || Math.abs(x - pathCx) < 22) continue;
    ctx.fillStyle = colors.grass;
    ctx.fillRect(Math.floor(x + sway * 0.5), y, 2, 5);
    ctx.fillRect(Math.floor(x + 3 + sway * 0.4), y + 1, 2, 4);
    if (i % 2 === 0) {
      ctx.fillStyle = i % 4 === 0 ? colors.flowerA : colors.flowerB;
      ctx.fillRect(Math.floor(x + 1 + sway * 0.5), y - 2, 3, 3);
    }
  }
}

export function drawAmbience(ctx: Ctx, layout: FieldLayout, theme: ZoneTheme, elapsed: number, reduced: boolean): void {
  const time = reduced ? 0 : elapsed;
  drawClouds(ctx, layout, theme, time);
  if (!reduced) {
    if (theme.sky === 'night') drawNightSky(ctx, layout, time);
    else if (theme.sky === 'storm') drawLightning(ctx, layout, time);
    else drawBird(ctx, layout, time);
    drawMotes(ctx, layout, theme, time);
  }
  drawBrookLife(ctx, layout, time, reduced);
  drawFlowers(ctx, layout, theme, time);
}
