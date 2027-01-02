/** Icons of the Talent tree, its points, and what raises the chance to find them. */
import { CLOVER_PIECES } from '../../engine/config';
import { PixelPainter } from '../pixelPainter';

const LEAF = { main: '#a679ff', light: '#dcc6ff' };

/** Violet clover with five leaves, one for each piece it is made of. `r` is its radius. */
function drawClover(p: PixelPainter, cx: number, cy: number, r: number): void {
  const leaf = r * 0.42;
  for (let i = 0; i < CLOVER_PIECES; i++) {
    const angle = (Math.PI * 2 * i) / CLOVER_PIECES - Math.PI / 2;
    const x = cx + Math.cos(angle) * (r - leaf);
    const y = cy + Math.sin(angle) * (r - leaf);
    p.ellipse(x, y, leaf + 0.3, leaf + 0.3, LEAF.main);
    p.px(x, y - leaf * 0.4, LEAF.light);
  }
  p.ellipse(cx, cy, Math.max(0.6, r * 0.16), Math.max(0.6, r * 0.16), '#ffe27a');
}

export function drawTalentPointIcon(): string {
  const p = new PixelPainter(24);
  p.line(12, 13, 15, 22, '#6b46b8');
  p.line(13, 13, 16, 22, '#6b46b8');
  drawClover(p, 11.5, 10, 9.5);
  p.outline('#2c1650');
  return p.toDataUrl();
}

/** A single leaf of the clover. */
export function drawCloverPieceIcon(): string {
  const p = new PixelPainter(24);
  p.line(11, 15, 11, 21, '#6b46b8');
  p.line(12, 15, 12, 21, '#6b46b8');
  p.ellipse(8, 8.5, 4.6, 4.8, LEAF.main);
  p.ellipse(15, 8.5, 4.6, 4.8, LEAF.main);
  p.ellipse(11.5, 12, 4.4, 4.6, LEAF.main);
  p.ellipse(7, 7, 2, 1.8, LEAF.light);
  p.ellipse(14.5, 7, 2, 1.8, LEAF.light);
  p.outline('#2c1650');
  return p.toDataUrl();
}

export function drawTalentTreeIcon(): string {
  const p = new PixelPainter(24);
  // Trunk and two boughs, a clover at the end of each
  p.rect(10, 12, 3, 10, '#8a5a30');
  p.rect(10, 12, 1, 10, '#b57d48');
  p.rect(8, 21, 7, 1, '#6e4421');
  p.line(11, 15, 5, 11, '#8a5a30');
  p.line(12, 15, 18, 11, '#8a5a30');
  drawClover(p, 11, 6, 6);
  drawClover(p, 4, 10, 4);
  drawClover(p, 19, 10, 4);
  p.outline('#2c1650');
  return p.toDataUrl();
}

/** Ear of wheat. */
export function drawHarvestBranchIcon(): string {
  const p = new PixelPainter(24);
  p.line(11, 11, 11, 22, '#9a6a1e');
  p.line(12, 11, 12, 22, '#c9922e');
  p.ellipse(11.5, 4, 2, 3, '#ffe27a');
  for (const y of [8, 12, 16]) {
    p.ellipse(7.5, y, 2.6, 2.2, '#f0b93a');
    p.ellipse(15.5, y, 2.6, 2.2, '#f0b93a');
    p.px(7, y - 1, '#fff0b0');
    p.px(15, y - 1, '#fff0b0');
  }
  p.outline('#3d2208');
  return p.toDataUrl();
}

/** Sprout with a drop of water. */
export function drawNatureBranchIcon(): string {
  const p = new PixelPainter(24);
  p.line(11, 11, 11, 21, '#3b7a2c');
  p.line(12, 11, 12, 21, '#57a83f');
  p.ellipse(6.5, 10, 4.5, 3, '#57a83f');
  p.ellipse(6, 9, 2.5, 1.2, '#a6e77c');
  p.ellipse(16.5, 8, 4.5, 3, '#6cc24e');
  p.ellipse(16, 7, 2.5, 1.2, '#b9f090');
  p.ellipse(17, 17, 2.4, 2.8, '#4fb8e0');
  p.px(17, 13, '#4fb8e0');
  p.px(16, 16, '#d8f6ff');
  p.rect(7, 21, 9, 1, '#7a4a22');
  p.outline('#12301a');
  return p.toDataUrl();
}

/** Gold coin stamped with a clover. */
export function drawFortuneBranchIcon(): string {
  const p = new PixelPainter(24);
  p.ellipse(11.5, 11.5, 9.5, 9.5, '#c98a1e');
  p.ellipse(11.5, 11, 8.5, 8.5, '#ffcf3d');
  p.ellipse(8, 6.5, 2.6, 1.4, '#fff3b0');
  drawClover(p, 11.5, 12, 6);
  p.outline('#47290a');
  return p.toDataUrl();
}

export function drawShopTalentIcon(): string {
  const p = new PixelPainter(24);
  // A Pearl with a clover inside
  p.ellipse(11.5, 12, 9, 9, '#2f9cc4');
  p.ellipse(11.5, 11.5, 8, 8, '#8fe6f7');
  p.ellipse(8, 7.5, 2.4, 1.6, '#ffffff');
  drawClover(p, 12, 12, 6);
  p.outline('#123f56');
  return p.toDataUrl();
}

export function drawMillCloverIcon(): string {
  const p = new PixelPainter(24);
  // Four-leaf clover
  p.line(12, 13, 15, 21, '#3b7a2c');
  p.line(13, 13, 16, 21, '#3b7a2c');
  for (const [x, y] of [[7.5, 7.5], [15.5, 7.5], [7.5, 14.5], [15.5, 14.5]] as const) {
    p.ellipse(x, y, 3.6, 3.4, '#4fae3c');
    p.ellipse(x - 0.6, y - 0.8, 2, 1.8, '#8fdc6a');
  }
  p.rect(11, 10, 2, 2, '#d9f7b8');
  p.outline('#173512');
  return p.toDataUrl();
}

export function drawTalentBladeIcon(): string {
  const p = new PixelPainter(24);
  // Scythe with a clover on its edge
  p.line(6, 21, 13, 5, '#7a4a22');
  p.line(7, 21, 14, 5, '#b57d48');
  p.rect(5, 5, 11, 2, '#dbe9f2');
  p.rect(3, 7, 9, 2, '#aebfcc');
  p.rect(2, 9, 5, 2, '#8799a8');
  p.rect(5, 5, 9, 1, '#ffffff');
  drawClover(p, 17, 15, 6);
  p.outline('#241a38');
  return p.toDataUrl();
}

export function drawTalentHarvestIcon(): string {
  const p = new PixelPainter(24);
  // Basket full of wheat with a clover on its side
  for (const x of [5, 9, 13, 17]) {
    p.line(x, 6, x, 12, '#c9922e');
    p.ellipse(x, 5, 1.8, 3, '#f0b93a');
    p.px(x, 3, '#fff0b0');
  }
  p.rect(2, 11, 19, 2, '#b57d48');
  p.rect(3, 13, 17, 8, '#8a5a30');
  p.rect(3, 15, 17, 1, '#6e4421');
  p.rect(3, 18, 17, 1, '#6e4421');
  drawClover(p, 12, 16, 6);
  p.outline('#2a1608');
  return p.toDataUrl();
}

export function drawTalentComboIcon(): string {
  const p = new PixelPainter(24);
  // Three ears cut one after the other, each higher than the last, and a clover
  [[4, 15], [10, 10], [16, 5]].forEach(([x, y], i) => {
    p.line(x, y + 2, x, 21, '#c9922e');
    p.ellipse(x, y, 2.2, 3.4, ['#c98a1e', '#f0b93a', '#ffe27a'][i]);
    p.px(x, y - 2, '#fff6cf');
  });
  drawClover(p, 16, 16, 6);
  p.outline('#2a1608');
  return p.toDataUrl();
}
