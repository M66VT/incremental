/** Icons of the upgrades that fill Prestige tiers 3 and 4. */
import { PixelPainter } from '../pixelPainter';
import { drawUpArrow } from './upgrades';

const AMBER_OUTLINE = '#3b1c05';

/** Flame of the Combo, hot at its heart. */
function drawFlame(p: PixelPainter, x: number, y: number, size: number): void {
  p.ellipse(x, y, size, size * 0.95, '#e0442a');
  p.ellipse(x - size * 0.35, y - size * 0.8, size * 0.45, size * 0.8, '#e0442a');
  p.ellipse(x + size * 0.45, y - size * 0.6, size * 0.35, size * 0.65, '#ff7a2c');
  p.ellipse(x, y + size * 0.25, size * 0.62, size * 0.66, '#ffae3d');
  p.ellipse(x, y + size * 0.5, size * 0.32, size * 0.38, '#fff3b0');
}

export function drawComboTimeIcon(): string {
  const p = new PixelPainter(24);
  // Flame held back in an hourglass
  p.rect(5, 2, 14, 2, '#c77a22');
  p.rect(5, 20, 14, 2, '#c77a22');
  p.rect(5, 2, 14, 1, '#ffd98a');
  for (let i = 0; i < 8; i++) {
    const half = Math.max(1, 5 - Math.floor(i * 0.7));
    p.rect(12 - half, 4 + i, half * 2, 1, '#dff3f7');
    p.rect(12 - half, 19 - i, half * 2, 1, '#dff3f7');
  }
  drawFlame(p, 12, 16.2, 3);
  p.ellipse(12, 7, 2.4, 1.6, '#ffae3d');
  p.outline(AMBER_OUTLINE);
  return p.toDataUrl();
}

export function drawComboCapIcon(): string {
  const p = new PixelPainter(24);
  // Flames climbing higher and higher
  drawFlame(p, 5, 18, 2.6);
  drawFlame(p, 11, 15.5, 3.6);
  drawFlame(p, 18, 11, 4.4);
  p.rect(2, 21, 20, 1, '#ffcf6b');
  p.outline(AMBER_OUTLINE);
  return p.toDataUrl();
}

export function drawSecondWindIcon(): string {
  const p = new PixelPainter(24);
  // A gust revives the flame
  drawFlame(p, 15.5, 14.5, 5);
  for (const [x, y, w] of [[2, 8, 8], [1, 12, 7], [3, 16, 6]]) {
    p.rect(x, y, w, 1, '#bfeaf2');
    p.rect(x + 1, y + 1, w - 2, 1, '#7ec8d8');
  }
  p.ellipse(9.5, 6.8, 1.6, 1.4, '#bfeaf2');
  p.outline('#3a1a12');
  return p.toDataUrl();
}

export function drawFrenzyArdorIcon(): string {
  const p = new PixelPainter(24);
  // Blade glowing inside a blaze
  drawFlame(p, 11.5, 15, 6.4);
  p.line(6, 21, 17, 5, '#6e3d18');
  p.line(7, 21, 18, 5, '#a86932');
  p.rect(7, 3, 10, 2, '#ffffff');
  p.rect(5, 5, 8, 1, '#ffe3a0');
  p.rect(4, 6, 4, 1, '#ffb64a');
  p.outline('#4a0f12');
  return p.toDataUrl();
}

export function drawNacreIcon(): string {
  const p = new PixelPainter(24);
  // Mother-of-pearl wings around a Pearl
  for (const [side, sheen] of [[-1, '#ffe1f3'], [1, '#d9f4ff']] as const) {
    p.ellipse(12 + side * 5.6, 8, 4.4, 4.6, '#c9b8ee');
    p.ellipse(12 + side * 5.2, 7.6, 3, 3.2, sheen);
    p.ellipse(12 + side * 4.6, 15.6, 3.2, 3.6, '#a9cfee');
    p.ellipse(12 + side * 4.4, 15.2, 2, 2.2, '#ffffff');
  }
  p.rect(11, 5, 2, 15, '#5b4a86');
  p.ellipse(12, 12, 3.2, 3.2, '#8fdcef');
  p.ellipse(11.7, 11.6, 2.2, 2.2, '#eefcff');
  p.px(11, 10, '#ffffff');
  p.outline('#2b2350');
  return p.toDataUrl();
}

export function drawDeepSpringIcon(): string {
  const p = new PixelPainter(24);
  // Water rising from the depths of a shaft
  p.rect(3, 7, 18, 15, '#7a5a3c');
  p.rect(4, 7, 16, 1, '#b98e5e');
  p.rect(7, 8, 10, 14, '#0f4f7a');
  p.rect(7, 12, 10, 10, '#1b86bd');
  p.rect(8, 12, 8, 2, '#7fe0f5');
  for (const [x, top] of [[8, 5], [11, 1], [14, 4]]) {
    p.rect(x, top + 2, 2, 11 - top, '#4cc4ea');
    p.ellipse(x + 0.5, top + 1.6, 1.5, 1.7, '#a8f0ff');
  }
  drawUpArrow(p, 17, 14, '#38d2f5', '#e3fdff');
  p.outline('#0c2536');
  return p.toDataUrl();
}

export function drawLongMemoryIcon(): string {
  const p = new PixelPainter(24);
  // Long scroll sealed with amber
  p.rect(6, 4, 12, 16, '#f0dcae');
  p.rect(4, 3, 16, 3, '#d9b777');
  p.rect(4, 18, 16, 3, '#d9b777');
  p.rect(4, 3, 16, 1, '#fff3cf');
  p.rect(4, 18, 16, 1, '#fff3cf');
  for (const [y, w] of [[8, 8], [10, 6], [12, 8], [14, 4]]) p.rect(8, y, w, 1, '#9a6b35');
  p.ellipse(16, 15, 3, 3, '#b5560b');
  p.ellipse(15.8, 14.6, 1.9, 1.9, '#ffae2b');
  p.px(15, 14, '#fff5b8');
  p.outline(AMBER_OUTLINE);
  return p.toDataUrl();
}

export function drawZealIcon(): string {
  const p = new PixelPainter(24);
  // The same bee twice, one in the wake of the other
  const bee = (x: number, y: number, body: string, wing: string, stripe: string) => {
    p.ellipse(x - 1, y - 4, 2.4, 2.2, wing);
    p.ellipse(x + 2.6, y - 3.6, 2, 1.8, wing);
    p.ellipse(x, y, 4.6, 3.4, body);
    p.rect(x - 1, y - 3, 1, 6, stripe);
    p.rect(x + 2, y - 2, 1, 5, stripe);
  };
  bee(15, 9, '#e8b45a', '#d8ecf0', '#8a5a2c');
  bee(9, 15, '#ffc53d', '#ffffff', '#4a2208');
  p.px(6, 14, '#2e0c05');
  p.rect(2, 20, 6, 1, '#ffe9a8');
  p.rect(16, 15, 5, 1, '#ffe9a8');
  p.outline(AMBER_OUTLINE);
  return p.toDataUrl();
}
