/** Goods of Mushrooms and Lotus, and the Mill upgrades that open from the Grape on. */
import { PixelPainter } from '../pixelPainter';

export function drawStewIcon(): string {
  const p = new PixelPainter(24);
  // Iron pan of blue mushrooms, struck by a spark
  p.rect(16, 15, 7, 2, '#8a5428');
  p.ellipse(10, 16, 8.4, 4.4, '#2e3440');
  p.ellipse(10, 14.8, 7.6, 3.4, '#59637a');
  p.ellipse(10, 14.8, 6.2, 2.4, '#c98a3c');
  for (const [x, y] of [[6, 12], [11, 11], [13, 14]] as const) {
    p.rect(x, y + 2, 2, 2, '#fff0d6');
    p.rect(x - 1, y, 4, 2, '#2f9fb3');
    p.px(x, y, '#8cf0ff');
  }
  p.rect(9, 2, 3, 3, '#ffe46b');
  p.rect(8, 5, 4, 1, '#ffe46b');
  p.rect(9, 6, 2, 3, '#ffc02e');
  p.outline('#141822');
  return p.toDataUrl();
}

export function drawTeaIcon(): string {
  const p = new PixelPainter(24);
  // Pink cup with a star of lotus floating on the tea
  p.line(8, 6, 9, 2, '#ffe9f3');
  p.line(14, 6, 15, 3, '#ffe9f3');
  p.ellipse(12, 21, 8, 1.8, '#d9739c');
  p.rect(17, 11, 4, 2, '#f39abd');
  p.rect(19, 12, 2, 4, '#f39abd');
  p.rect(17, 15, 3, 2, '#f39abd');
  p.ellipse(11, 14, 7.4, 6, '#f39abd');
  p.ellipse(10.4, 14, 6, 4.6, '#ffc4da');
  p.ellipse(11, 10, 7.4, 2.6, '#d9739c');
  p.ellipse(11, 10, 6.2, 1.8, '#9ad8a0');
  p.rect(10, 8, 2, 4, '#fff6c2');
  p.rect(9, 9, 4, 2, '#fff6c2');
  p.outline('#4a1230');
  return p.toDataUrl();
}

export function drawMillLunchIcon(): string {
  const p = new PixelPainter(24);
  // Meal wrapped in a red checked cloth, tied on a stick
  p.line(3, 21, 20, 4, '#8a5428');
  p.line(4, 21, 21, 4, '#b87a42');
  p.ellipse(12, 15, 7, 5.6, '#c2331f');
  p.ellipse(11.4, 14.4, 5.4, 4, '#ef5a3a');
  for (const [x, y] of [[8, 12], [12, 12], [10, 15], [14, 15], [8, 18], [12, 18]] as const) p.rect(x, y, 2, 2, '#fff0d6');
  p.rect(9, 8, 6, 2, '#c2331f');
  p.rect(7, 6, 3, 2, '#ef5a3a');
  p.rect(14, 6, 3, 2, '#ef5a3a');
  p.outline('#3d1008');
  return p.toDataUrl();
}

export function drawMillWaxIcon(): string {
  const p = new PixelPainter(24);
  // Golden honeycomb dripping wax over a sting
  for (const [x, y] of [[5, 4], [12, 4], [8, 9], [15, 9], [5, 14]] as const) {
    p.rect(x, y + 1, 6, 3, '#d98a12');
    p.rect(x + 1, y, 4, 5, '#d98a12');
    p.rect(x + 2, y + 1, 2, 3, '#ffe07a');
  }
  p.rect(13, 14, 3, 4, '#ffc02e');
  p.rect(14, 18, 1, 3, '#ffe07a');
  p.line(18, 15, 20, 21, '#eef1f5');
  p.outline('#3b1f06');
  return p.toDataUrl();
}

export function drawMillThunderIcon(): string {
  const p = new PixelPainter(24);
  // Two bolts side by side: the hit counts twice
  for (const [x, y, light, dark] of [[3, 2, '#ffe46b', '#ffc02e'], [13, 5, '#8cf0ff', '#36b2e6']] as const) {
    p.rect(x + 3, y, 4, 4, light);
    p.rect(x + 2, y + 4, 4, 3, light);
    p.rect(x + 1, y + 7, 7, 2, light);
    p.rect(x + 4, y + 9, 3, 3, dark);
    p.rect(x + 3, y + 12, 2, 3, dark);
  }
  p.outline('#1d2340');
  return p.toDataUrl();
}

export function drawMillFeastIcon(): string {
  const p = new PixelPainter(24);
  // Banner over a laden table
  p.rect(3, 3, 18, 2, '#8a5428');
  for (const [x, color] of [[4, '#ef5a3a'], [9, '#ffe07a'], [14, '#36b2e6'], [18, '#8cf578']] as const) {
    p.rect(x, 5, 3, 2, color);
    p.px(x + 1, 7, color);
  }
  p.ellipse(8, 13, 3.4, 2.4, '#e09a3a');
  p.ellipse(15, 13, 3, 2.6, '#c2331f');
  p.rect(14, 9, 2, 2, '#4fae3c');
  p.rect(3, 15, 18, 3, '#fff0d6');
  p.rect(5, 18, 3, 4, '#8a5428');
  p.rect(16, 18, 3, 4, '#8a5428');
  p.outline('#26160a');
  return p.toDataUrl();
}

export function drawMillInfusionIcon(): string {
  const p = new PixelPainter(24);
  // Amber drop steeping in a glass, with a rising arrow
  p.rect(4, 7, 11, 14, '#d9f8ff');
  p.rect(5, 11, 9, 9, '#f2a33a');
  p.rect(5, 11, 9, 1, '#ffd98a');
  p.ellipse(9.5, 15, 2.8, 3.4, '#d9620f');
  p.rect(9, 3, 1, 9, '#fff0d6');
  p.rect(8, 13, 1, 3, '#ffe07a');
  p.rect(17, 8, 3, 12, '#4fae3c');
  p.rect(16, 7, 5, 2, '#8cf578');
  p.rect(17, 5, 3, 2, '#8cf578');
  p.outline('#3b1f06');
  return p.toDataUrl();
}

export function drawMillGoldenIcon(): string {
  const p = new PixelPainter(24);
  // Golden lotus spilling coins of light
  p.ellipse(12, 13, 3, 5.6, '#ffe07a');
  p.ellipse(7, 14, 3.6, 3.6, '#f5b324');
  p.ellipse(17, 14, 3.6, 3.6, '#f5b324');
  p.ellipse(12, 16.5, 7, 2.8, '#d98a12');
  p.rect(11, 9, 1, 5, '#fff6c2');
  for (const [x, y] of [[4, 5], [18, 4], [11, 3]] as const) {
    p.rect(x, y - 1, 1, 3, '#fff6c2');
    p.rect(x - 1, y, 3, 1, '#fff6c2');
  }
  p.outline('#4a2a06');
  return p.toDataUrl();
}

export function drawMillNectarIcon(): string {
  const p = new PixelPainter(24);
  // Jar of nectar with a pearly Butterfly on its rim
  p.rect(4, 11, 12, 11, '#c76a1c');
  p.rect(5, 12, 10, 9, '#ffb638');
  p.rect(5, 12, 10, 2, '#ffe28a');
  p.rect(6, 15, 1, 5, '#fff3c0');
  p.rect(3, 9, 14, 3, '#e6d3b0');
  p.rect(3, 9, 14, 1, '#fff8e6');
  p.ellipse(15, 5, 2.6, 2.8, '#c9b8ee');
  p.ellipse(20, 5, 2.4, 2.8, '#b5e4f5');
  p.rect(17, 3, 1, 8, '#5b4a86');
  p.ellipse(19, 17, 2.8, 2.8, '#8fdcef');
  p.ellipse(18.6, 16.6, 1.8, 1.8, '#f2fdff');
  p.outline('#3a1c08');
  return p.toDataUrl();
}
