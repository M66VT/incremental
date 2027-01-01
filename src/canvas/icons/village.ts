/** Village: menu tile and materials of the works. */
import { PixelPainter } from '../pixelPainter';

export function drawVillageIcon(): string {
  const p = new PixelPainter(24);
  // Two roofs side by side, the blue one behind
  p.rect(13, 9, 8, 11, '#d9dcdd');
  for (let i = 0; i < 6; i++) p.rect(16.5 - i, 4 + i, 1 + i * 2, 1, i % 2 ? '#284d73' : '#41749f');
  p.rect(16, 12, 3, 3, '#ffe58a');
  p.rect(3, 13, 12, 8, '#efdcb2');
  for (let i = 0; i < 7; i++) p.rect(8.5 - i, 7 + i, 1 + i * 2, 1, i % 2 ? '#933522' : '#cc5a3d');
  p.rect(5, 16, 3, 5, '#6b4322');
  p.rect(10, 16, 3, 3, '#ffe58a');
  p.outline();
  return p.toDataUrl();
}

export function drawWoodIcon(): string {
  const p = new PixelPainter(24);
  for (const [x, y] of [[3, 12], [6, 5]] as const) {
    p.rect(x, y, 15, 7, '#8a5a2c');
    p.rect(x + 3, y + 1, 12, 2, '#b98048');
    p.ellipse(x + 1.5, y + 3, 2.6, 3.4, '#e4bd83');
    p.px(x + 1, y + 3, '#8a5a2c');
  }
  p.outline('#2f1b0b');
  return p.toDataUrl();
}

export function drawClayIcon(): string {
  const p = new PixelPainter(24);
  for (const [x, y] of [[3, 14], [13, 14], [8, 7]] as const) {
    p.rect(x, y, 9, 6, '#bf6b41');
    p.rect(x, y, 9, 2, '#eda078');
    p.rect(x, y + 5, 9, 1, '#7a3d22');
  }
  p.outline('#3d1a0c');
  return p.toDataUrl();
}

export function drawIronIcon(): string {
  const p = new PixelPainter(24);
  for (let i = 0; i < 9; i++) p.rect(7 - i / 2, 9 + i, 11 + i, 1, '#7c8894');
  p.rect(7, 8, 11, 3, '#d2dce5');
  p.rect(8, 9, 6, 1, '#ffffff');
  p.rect(3, 16, 18, 2, '#525d68');
  p.outline('#1c2228');
  return p.toDataUrl();
}
