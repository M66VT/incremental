/** Icons of the Prestige upgrades from Palier 2 on, and of the Yield and Gold upgrades. */
import { PixelPainter } from '../pixelPainter';
import { drawUpArrow } from './upgrades';

function drawWheatEar(p: PixelPainter, x: number, y: number, dark: string, main: string, light: string): void {
  p.rect(x, y + 4, 2, 12, dark);
  for (let i = 0; i < 4; i++) {
    p.ellipse(x - 1.4, y + 2 + i * 3, 1.6, 1.4, main);
    p.ellipse(x + 2.4, y + 2 + i * 3, 1.6, 1.4, main);
    p.px(x - 2, y + 1 + i * 3, light);
  }
  p.ellipse(x + 0.5, y, 1.4, 2.2, main);
  p.px(x, y - 1, light);
}

const PLOT_LOOKS = {
  3: { rim: '#4b4f8f', soil: '#6d72b8', furrow: '#3a3d73', crop: '#a9c1ff', shine: '#eef2ff' },
  4: { rim: '#1f6b66', soil: '#2f938a', furrow: '#174d4a', crop: '#7dffe8', shine: '#f0fffc' },
  5: { rim: '#a8620f', soil: '#e0982a', furrow: '#8a4d12', crop: '#ff9bd6', shine: '#fff0fa' },
} as const;

/** Extra plot in the colours of the regions reached at that tier, with one shoot per tier. */
export function drawLatePlotIcon(tier: keyof typeof PLOT_LOOKS): string {
  const look = PLOT_LOOKS[tier];
  const p = new PixelPainter(24);
  p.rect(3, 6, 15, 14, look.rim);
  p.rect(4, 7, 13, 12, look.soil);
  p.rect(5, 11, 11, 2, look.furrow);
  p.rect(5, 16, 11, 2, look.furrow);
  const shoots = [[5, 8], [9, 8], [13, 8], [5, 13], [9, 13]].slice(0, tier);
  for (const [x, y] of shoots) {
    p.rect(x, y, 3, 2, look.crop);
    p.rect(x + 1, y - 1, 1, 1, look.crop);
    p.px(x, y, look.shine);
    p.px(x + 1, y + 2, '#8cf578');
  }
  p.rect(14, 15, 7, 3, '#f5b82e');
  p.rect(16, 13, 3, 7, '#f5b82e');
  p.rect(16, 15, 3, 1, '#fff5b8');
  p.outline();
  return p.toDataUrl();
}

export function drawPrestigeYieldIcon(): string {
  const p = new PixelPainter(24);
  // Sheaf bound with an amber clasp
  drawWheatEar(p, 5, 6, '#b06a14', '#f0a52e', '#fff0a8');
  drawWheatEar(p, 14, 6, '#b06a14', '#f0a52e', '#fff0a8');
  drawWheatEar(p, 9, 4, '#c98216', '#ffce4a', '#fffbe0');
  p.rect(4, 16, 13, 3, '#a8431f');
  p.rect(9, 15, 3, 5, '#ff9a1f');
  p.px(9, 15, '#fff5b8');
  drawUpArrow(p, 17, 14, '#ffae2b', '#fff5b8');
  p.outline('#3b1c05');
  return p.toDataUrl();
}

export function drawPrestigeMemoryIcon(): string {
  const p = new PixelPainter(24);
  // Tool set inside amber, kept for the next life
  p.ellipse(11.5, 12, 8, 9.4, '#b5560b');
  p.ellipse(11.5, 11.6, 6.8, 8.2, '#ec8f1c');
  p.ellipse(9.5, 9, 3.6, 4.4, '#ffbd45');
  p.line(8, 17, 14, 8, '#6e3d18');
  p.line(9, 17, 15, 8, '#a86932');
  p.rect(6, 9, 9, 1, '#8a3a08');
  p.rect(7, 6, 7, 1, '#ffffff');
  p.rect(6, 7, 10, 1, '#ffffff');
  p.rect(5, 8, 5, 1, '#dbe9f2');
  p.line(16, 13, 14, 17, '#fff0a8');
  p.outline('#3d1c05');
  return p.toDataUrl();
}

export function drawPrestigeGoldenIcon(): string {
  const p = new PixelPainter(24);
  // One ear of solid gold among sparkles
  drawWheatEar(p, 11, 5, '#c98216', '#ffcf3d', '#ffffff');
  p.ellipse(7, 18, 3.4, 1.6, '#e0982a');
  p.ellipse(16, 18, 3.4, 1.6, '#e0982a');
  for (const [x, y] of [[4, 7], [19, 5], [19, 13]]) {
    p.rect(x, y - 2, 1, 5, '#fff0a0');
    p.rect(x - 2, y, 5, 1, '#fff0a0');
    p.px(x, y, '#ffffff');
  }
  p.outline('#5c3208');
  return p.toDataUrl();
}

export function drawPrestigeFrenzyIcon(): string {
  const p = new PixelPainter(24);
  // Blazing whirl around a stopwatch
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    p.line(12 + Math.cos(a) * 6, 12.5 + Math.sin(a) * 6, 12 + Math.cos(a + 0.45) * 10.4, 12.5 + Math.sin(a + 0.45) * 10, '#ff6a2a');
    p.ellipse(12 + Math.cos(a) * 7, 12.5 + Math.sin(a) * 7, 2, 2, '#ff6a2a');
  }
  p.ellipse(12, 12.5, 6.6, 6.6, '#ffc53d');
  p.ellipse(12, 12.5, 5, 5, '#fff6df');
  p.rect(12, 9, 1, 4, '#8f1f3a');
  p.rect(12, 12, 4, 1, '#8f1f3a');
  p.outline('#4a0f12');
  return p.toDataUrl();
}

export function drawPrestigeBeeIcon(): string {
  const p = new PixelPainter(24);
  // Bee cast in amber
  p.ellipse(8, 7, 3.4, 2.6, '#fff3d0');
  p.ellipse(14, 7, 3.4, 2.6, '#ffe6ae');
  p.ellipse(11, 13, 6.4, 4.8, '#d9720f');
  p.ellipse(10.8, 12, 5.4, 3.4, '#ffa62b');
  p.rect(9, 9, 2, 8, '#5a2208');
  p.rect(13, 9, 2, 8, '#5a2208');
  p.rect(6, 11, 1, 2, '#2e0c05');
  p.px(6, 11, '#ffffff');
  drawUpArrow(p, 17, 14, '#ffae2b', '#fff5b8');
  p.outline('#3b1c05');
  return p.toDataUrl();
}

export function drawPrestigeAmberIcon(): string {
  const p = new PixelPainter(24);
  // Cluster of flawless crystals
  for (const [x, top, w, dark, main] of [
    [3, 11, 5, '#b5560b', '#ec8f1c'],
    [15, 9, 5, '#b5560b', '#ec8f1c'],
    [8, 3, 7, '#d67413', '#ffb52e'],
  ] as const) {
    p.rect(x, top + 2, w, 19 - top, dark);
    p.rect(x + 1, top, w - 2, 21 - top, main);
    p.rect(x + 1, top + 2, 1, 14 - top / 2, '#fff0a8');
  }
  p.px(10, 6, '#ffffff');
  p.rect(18, 3, 1, 5, '#fff6cf');
  p.rect(16, 5, 5, 1, '#fff6cf');
  p.outline('#3d1c05');
  return p.toDataUrl();
}

export function drawGoldenPlotIcon(): string {
  const p = new PixelPainter(24);
  // Gilded plot bearing a star
  p.rect(3, 4, 18, 17, '#b8741a');
  p.rect(4, 5, 16, 15, '#ffcf3d');
  p.rect(4, 5, 16, 1, '#fff6c2');
  p.rect(6, 7, 12, 11, '#8a4d12');
  p.rect(7, 8, 10, 9, '#a8681f');
  p.rect(11, 8, 2, 9, '#ffe27a');
  p.rect(8, 11, 8, 2, '#ffe27a');
  p.rect(10, 10, 4, 4, '#ffffff');
  p.outline('#3b1f05');
  return p.toDataUrl();
}

export function drawShopYieldIcon(): string {
  const p = new PixelPainter(24);
  // Dew-laden ears
  drawWheatEar(p, 6, 6, '#136b94', '#2ec4eb', '#e3fdff');
  drawWheatEar(p, 12, 4, '#1782b8', '#6ee3ff', '#ffffff');
  drawUpArrow(p, 17, 14, '#38d2f5', '#fff5b8');
  p.outline('#0c2d42');
  return p.toDataUrl();
}

export function drawShopGoldIcon(): string {
  const p = new PixelPainter(24);
  // Coin under a drop of dew
  p.ellipse(10.5, 13.5, 7, 7, '#b86f0e');
  p.ellipse(10.2, 13, 5.8, 5.8, '#f0b22b');
  p.ellipse(9.8, 12.4, 4.2, 4.2, '#ffe066');
  p.rect(9, 10, 2, 6, '#c77f12');
  p.ellipse(17, 7.4, 3, 3, '#1b96c9');
  p.rect(16, 2, 2, 4, '#6ee3ff');
  p.ellipse(16.6, 7, 1.8, 2, '#8ef0ff');
  p.px(16, 6, '#ffffff');
  drawUpArrow(p, 17, 14, '#38d2f5', '#e3fdff');
  p.outline('#0c2d42');
  return p.toDataUrl();
}

export function drawGleanerShareIcon(): string {
  const p = new PixelPainter(24);
  // Basket overflowing with older crops
  p.ellipse(7, 9, 2.8, 2.6, '#f05646');
  p.px(6, 8, '#ffd9c2');
  p.ellipse(16, 9, 2.6, 2.6, '#9252d9');
  p.px(15, 8, '#e9d6ff');
  p.ellipse(11.5, 7, 2, 4.4, '#ffd447');
  p.px(11, 5, '#fffbe0');
  p.ellipse(11.5, 12, 8.4, 2.4, '#d9a15e');
  p.rect(4, 12, 16, 5, '#a3693a');
  p.rect(5, 17, 14, 3, '#a3693a');
  for (const x of [5, 9, 13, 17]) {
    p.rect(x, 13, 2, 2, '#d9a15e');
    p.rect(x - 1, 16, 2, 2, '#d9a15e');
  }
  drawUpArrow(p, 18, 14, '#8ed657', '#e2ffb8');
  p.outline('#1a2c12');
  return p.toDataUrl();
}

export function drawQueenPowerIcon(): string {
  const p = new PixelPainter(24);
  // Royal jelly in a crowned comb cell
  p.rect(7, 4, 10, 2, '#ffe25e');
  for (const x of [7, 11, 12, 16]) p.rect(x, 2, 1, 2, '#fff9c8');
  p.px(11, 5, '#ff5e8a');
  p.px(12, 5, '#ff5e8a');
  p.rect(5, 9, 14, 9, '#8a3f9c');
  p.rect(8, 7, 8, 13, '#8a3f9c');
  p.rect(7, 10, 10, 7, '#e8a5f0');
  p.rect(9, 9, 6, 9, '#e8a5f0');
  p.ellipse(11, 12, 2.4, 2, '#fff0ff');
  p.rect(9, 18, 2, 3, '#e8a5f0');
  drawUpArrow(p, 18, 14, '#ffb638', '#fff0b0');
  p.outline('#2f1238');
  return p.toDataUrl();
}
