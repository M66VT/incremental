/** Icons of the Hive upgrades that come one after the other from wave 45 on. */
import { PixelPainter } from '../pixelPainter';
import { drawUpArrow } from './upgrades';

/** Side view of a small bee, head on the left. */
function drawSmallBee(p: PixelPainter, x: number, y: number, body: string, stripe: string): void {
  p.ellipse(x - 0.5, y - 3.4, 2, 1.8, '#eef9ff');
  p.ellipse(x + 2, y - 3, 1.6, 1.4, '#cfe8f2');
  p.ellipse(x, y, 3.8, 2.8, body);
  p.rect(x - 1, y - 2, 1, 5, stripe);
  p.rect(x + 1, y - 2, 1, 5, stripe);
  p.px(x - 3, y - 1, '#1c0d05');
}

function drawDrop(p: PixelPainter, x: number, y: number, r: number): void {
  p.ellipse(x, y, r, r, '#1b86bd');
  p.rect(x - 1, y - r - 2, 2, r, '#4cc4ea');
  p.ellipse(x - r * 0.2, y - r * 0.2, r * 0.65, r * 0.65, '#6fdcf7');
  p.px(x - r * 0.5, y - r * 0.4, '#ffffff');
}

export function drawBigDropIcon(): string {
  const p = new PixelPainter(24);
  // One heavy drop over two sprouts
  drawDrop(p, 12, 9, 5);
  for (const x of [5, 17]) {
    p.rect(x - 2, 20, 6, 2, '#6e4021');
    p.rect(x, 16, 1, 4, '#4f9a33');
    p.ellipse(x - 1, 16, 1.6, 1.1, '#8ed657');
    p.ellipse(x + 2, 15.4, 1.6, 1.1, '#8ed657');
  }
  p.outline('#0f2d3f');
  return p.toDataUrl();
}

export function drawDoubleGleaningIcon(): string {
  const p = new PixelPainter(24);
  // Two baskets, one behind the other
  for (const [x, y, main, light] of [[9, 4, '#8a5a30', '#b98a52'], [3, 11, '#a3693a', '#d9a15e']] as const) {
    p.ellipse(x + 3, y + 1, 2.2, 2, '#f05646');
    p.ellipse(x + 7, y + 1, 2.2, 2, '#9252d9');
    p.ellipse(x + 5, y, 1.6, 2.4, '#ffd447');
    p.rect(x, y + 3, 11, 6, main);
    p.rect(x, y + 3, 11, 1, light);
    for (const dx of [1, 5, 9]) p.rect(x + dx, y + 5, 2, 2, light);
  }
  p.outline('#1a2c12');
  return p.toDataUrl();
}

export function drawCriticalStingIcon(): string {
  const p = new PixelPainter(24);
  // Sting striking in the heart of a burst
  for (const [x, y] of [[17, 3], [21, 9], [20, 16], [13, 20], [10, 4]]) p.line(16, 11, x, y, '#ff7a2c');
  p.ellipse(16, 11, 4.2, 4.2, '#ffae3d');
  p.ellipse(16, 11, 2.4, 2.4, '#fff6c2');
  p.ellipse(5, 16, 4, 3.2, '#ffc53d');
  p.rect(4, 13, 1, 6, '#4a2208');
  p.rect(7, 14, 1, 5, '#4a2208');
  p.line(8, 15, 15, 11, '#3a2a4a');
  p.line(8, 16, 15, 12, '#7a6a92');
  p.outline('#3b1408');
  return p.toDataUrl();
}

export function drawFertileDewIcon(): string {
  const p = new PixelPainter(24);
  // Giant sprout swollen with dew
  p.rect(4, 20, 16, 2, '#6e4021');
  p.rect(11, 10, 2, 10, '#4f9a33');
  p.ellipse(7.5, 12, 4, 2.6, '#6fbf3f');
  p.ellipse(16.5, 12, 4, 2.6, '#8ed657');
  p.ellipse(12, 6.5, 4, 4.4, '#f5b82e');
  p.ellipse(11.4, 5.8, 2.4, 2.6, '#ffe680');
  drawDrop(p, 6, 17, 2);
  drawDrop(p, 18, 17, 2);
  p.outline('#17300c');
  return p.toDataUrl();
}

export function drawButterflyLureIcon(): string {
  const p = new PixelPainter(24);
  // Flower that draws a pearly Butterfly
  for (const [x, y] of [[7, 12], [11, 14], [10, 18], [4, 18], [3, 14]]) p.ellipse(x, y, 2.4, 2.4, '#ff9ec7');
  p.ellipse(7, 15.5, 2.2, 2.2, '#ffd447');
  p.ellipse(14.5, 5, 2.6, 2.8, '#c9b8ee');
  p.ellipse(19.5, 5, 2.6, 2.8, '#b5e4f5');
  p.ellipse(15, 9.6, 2, 2, '#a9cfee');
  p.ellipse(19, 9.6, 2, 2, '#dff6ff');
  p.rect(17, 3, 1, 9, '#5b4a86');
  p.ellipse(18, 17, 2.6, 2.6, '#8fdcef');
  p.ellipse(17.6, 16.6, 1.6, 1.6, '#f2fdff');
  p.outline('#2b2350');
  return p.toDataUrl();
}

export function drawRoyalSwarmIcon(): string {
  const p = new PixelPainter(24);
  // Bees rushing behind a crown
  drawSmallBee(p, 8, 11, '#ffc53d', '#4a2208');
  drawSmallBee(p, 16, 16, '#ffb02e', '#4a2208');
  drawSmallBee(p, 6, 19, '#ffd76a', '#6a3a12');
  p.rect(13, 5, 8, 3, '#ffe25e');
  for (const x of [13, 16, 17, 20]) p.rect(x, 2, 1, 3, '#fff9c8');
  p.px(17, 6, '#ff5e8a');
  drawUpArrow(p, 19, 18, '#ffb638', '#fff0b0');
  p.outline('#2f1238');
  return p.toDataUrl();
}
