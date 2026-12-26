// 24x24 Neo-Pixel Art icons for Établi (Bench) upgrades.

import { PixelPainter } from '../pixelPainter';

export function drawScytheUpgradeIcon(): string {
  const p = new PixelPainter();
  // Gleaming forged scythe + upward power spark
  p.line(5, 19, 16, 6, '#8f582b');
  p.line(6, 19, 17, 6, '#c4864b');
  p.ellipse(10.5, 7.2, 6.2, 2.6, '#9eb5c4');
  p.ellipse(10.2, 6.6, 4.8, 1.5, '#f0f8ff');
  // Upward golden glint arrow
  p.rect(16, 13, 2, 6, '#ffd24d');
  p.rect(15, 14, 4, 2, '#ffe88a');
  p.px(16, 12, '#fff9d6');
  p.outline();
  return p.toDataUrl();
}

export function drawWateringIcon(): string {
  const p = new PixelPainter();
  // Sky-blue watering can & sparkling droplet
  p.rect(8, 10, 9, 8, '#3b8eb5');
  p.rect(9, 11, 7, 3, '#6ac2e6');
  p.rect(16, 11, 3, 6, '#2a6b8c');
  p.rect(10, 7, 5, 3, '#2a6b8c');
  p.line(8, 14, 4, 10, '#3b8eb5');
  p.rect(3, 9, 2, 2, '#6ac2e6');
  // Water drops
  p.rect(4, 14, 2, 3, '#8ae6ff');
  p.px(4, 13, '#d9f8ff');
  p.outline('#122a38');
  return p.toDataUrl();
}

export function drawHarvestYieldIcon(): string {
  const p = new PixelPainter();
  // Golden wheat bundle with radiant plus glint
  p.line(7, 19, 12, 6, '#c78a22');
  p.line(12, 19, 12, 5, '#e8ad35');
  p.line(17, 19, 12, 6, '#c78a22');
  p.ellipse(12, 7.5, 4.2, 2.8, '#ffd447');
  p.ellipse(12, 11, 3.6, 2.2, '#f0b835');
  p.rect(9, 14, 6, 2, '#9c4c24'); // red-brown tie
  p.rect(17, 4, 2, 5, '#8ff578');
  p.rect(16, 5, 4, 2, '#8ff578');
  p.outline();
  return p.toDataUrl();
}

export function drawBasketIcon(): string {
  const p = new PixelPainter();
  // Woven harvest basket overflowing with golden wheat & x2 sparkle
  p.ellipse(12, 8, 5, 3, '#8c5627');
  p.ellipse(12, 8, 3.5, 2, '#2b190e');
  p.rect(5, 11, 14, 8, '#c98842');
  p.rect(6, 12, 12, 2, '#e8ad64');
  p.rect(6, 15, 12, 2, '#a86c2f');
  // Golden produce peeking out
  p.ellipse(9, 10, 2.4, 2.0, '#ffd447');
  p.ellipse(14.5, 10, 2.5, 2.1, '#e85d4a');
  p.px(15, 9, '#ffb3a8');
  p.outline();
  return p.toDataUrl();
}

export function drawMillStoneIcon(): string {
  const p = new PixelPainter();
  // Carved millstone wheel with golden speed glint
  p.ellipse(12, 12, 7.5, 7.5, '#a89f91');
  p.ellipse(11.5, 11.5, 6.2, 6.2, '#cfc6b8');
  p.ellipse(12, 12, 2.4, 2.4, '#5e442c');
  p.line(12, 5, 12, 19, '#8c8376');
  p.line(5, 12, 19, 12, '#8c8376');
  // Speed spark
  p.rect(17, 4, 3, 2, '#ffe066');
  p.rect(18, 3, 2, 4, '#fff6b8');
  p.outline();
  return p.toDataUrl();
}

export function drawSharpEdgeIcon(): string {
  const p = new PixelPainter();
  // Whetting stone + bright crimson-gold critical spark
  p.rect(4, 15, 16, 5, '#7a756d');
  p.rect(5, 15, 14, 2, '#aba49a');
  p.line(7, 13, 17, 5, '#e8f2f7');
  p.line(8, 14, 18, 6, '#9cb0bd');
  p.rect(11, 4, 2, 6, '#ffe066');
  p.rect(9, 6, 6, 2, '#ffe066');
  p.px(11, 6, '#ffffff');
  p.outline();
  return p.toDataUrl();
}

export function drawGiantCompostIcon(): string {
  const p = new PixelPainter();
  // Rich glowing green compost mound + huge emerald sprout (x3!)
  p.ellipse(12, 17, 7.5, 3.8, '#5c3b1e');
  p.ellipse(12, 16.2, 5.8, 2.6, '#7a5029');
  // Giant glowing sprout
  p.rect(11, 7, 2, 9, '#3d8f38');
  p.ellipse(8.5, 9.5, 3.5, 2.2, '#62c94f');
  p.ellipse(15.5, 9.0, 3.5, 2.2, '#62c94f');
  p.ellipse(12, 6, 2.8, 2.4, '#a2f578');
  p.px(5, 6, '#ffe875');
  p.px(19, 6, '#ffe875');
  p.outline();
  return p.toDataUrl();
}

export function drawGoldenManureIcon(): string {
  const p = new PixelPainter();
  // Golden shimmering sprout + sparkling gold dust (x4!)
  p.ellipse(12, 17, 7.2, 3.6, '#7a5216');
  p.ellipse(12, 16.2, 5.5, 2.5, '#b88225');
  p.rect(11, 7, 2, 9, '#d99b1e');
  p.ellipse(8.5, 9.5, 3.2, 2.0, '#ffd447');
  p.ellipse(15.5, 9.0, 3.2, 2.0, '#ffd447');
  p.ellipse(12, 6, 2.6, 2.2, '#fff5b8');
  p.px(5, 5, '#ffffff');
  p.px(18, 6, '#ffe066');
  p.outline();
  return p.toDataUrl();
}

export function drawHarvestRhythmIcon(): string {
  const p = new PixelPainter();
  // Blazing harvest combo flame / speed chevrons
  p.ellipse(12, 14, 6.2, 6.4, '#c74322');
  p.ellipse(12, 12.5, 4.6, 5.2, '#eb7231');
  p.ellipse(12, 11.2, 2.8, 3.6, '#ffd24d');
  p.rect(11, 5, 2, 4, '#fff2a6');
  p.px(6, 7, '#ff9c59');
  p.px(18, 8, '#ffe066');
  p.outline();
  return p.toDataUrl();
}

export function drawChainEdgeIcon(): string {
  const p = new PixelPainter();
  // Electric turquoise chain lightning arc across scythe blade
  p.ellipse(12, 12, 7.2, 7.2, '#1d5e58');
  p.ellipse(12, 12, 5.6, 5.6, '#2d8c80');
  // Jagged lightning arc
  p.line(6, 15, 11, 10, '#8ff7ff');
  p.line(11, 10, 12, 14, '#d9fdff');
  p.line(12, 14, 18, 7, '#8ff7ff');
  p.rect(17, 6, 2, 2, '#ffffff');
  p.rect(5, 15, 2, 2, '#ffffff');
  p.outline('#0c2926');
  return p.toDataUrl();
}

export function drawAstralEdgeIcon(): string {
  const p = new PixelPainter();
  // Radiant cyan-violet astral 4-point star
  p.ellipse(12, 12, 7.2, 7.2, '#2d2463');
  p.ellipse(12, 12, 5.4, 5.4, '#4c3e9c');
  p.rect(11, 3, 2, 18, '#8ff7ff');
  p.rect(3, 11, 18, 2, '#8ff7ff');
  p.ellipse(12, 12, 3.2, 3.2, '#d9faff');
  p.rect(11, 11, 2, 2, '#ffffff');
  p.outline('#140f33');
  return p.toDataUrl();
}
