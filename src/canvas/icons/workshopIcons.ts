// 24x24 Neo-Pixel Art icons specific to Atelier (Workshop) upgrades.

import { PixelPainter } from '../pixelPainter';

export function drawPlotSizeIcon(): string {
  const p = new PixelPainter();
  // Tilled fertile 2x2 grid tiles + bright green "+" expansion arrow
  p.rect(3, 5, 7, 6, '#9c6334');
  p.rect(4, 6, 5, 4, '#c28248');
  p.rect(12, 5, 7, 6, '#9c6334');
  p.rect(13, 6, 5, 4, '#c28248');
  p.rect(3, 13, 7, 6, '#9c6334');
  p.rect(4, 14, 5, 4, '#c28248');
  // Sprout on top-left tile
  p.rect(6, 7, 1, 2, '#5db846');
  p.px(5, 6, '#8ee06c');
  p.px(7, 6, '#8ee06c');
  // Green plus badge at bottom-right
  p.rect(15, 13, 3, 7, '#64cf48');
  p.rect(13, 15, 7, 3, '#64cf48');
  p.rect(16, 14, 1, 5, '#c7ff9e');
  p.outline();
  return p.toDataUrl();
}

export function drawBeeUpgradeIcon(): string {
  const p = new PixelPainter();
  // Cute striped honeybee
  p.ellipse(11, 8, 3.2, 2.2, '#e3f6ff');
  p.ellipse(15, 8, 2.8, 2.0, '#c2e9ff');
  p.ellipse(12, 13.5, 6.2, 4.5, '#f5c236');
  p.rect(9, 10, 2, 7, '#332011');
  p.rect(13, 10, 2, 7, '#332011');
  p.px(7, 13, '#1f130a');
  p.px(18, 13, '#332011');
  p.outline();
  return p.toDataUrl();
}

export function drawMillSacksIcon(): string {
  const p = new PixelPainter();
  // Plump tied flour sack
  p.rect(9, 4, 6, 3, '#d9c49e');
  p.rect(8, 7, 8, 2, '#a3652e'); // rope tie
  p.ellipse(12, 14.5, 6.2, 5.8, '#efe2c6');
  p.ellipse(11, 13.8, 4.4, 4.4, '#fff7e6');
  // Wheat sheaf emblem
  p.rect(11, 12, 2, 5, '#d99c36');
  p.px(10, 13, '#f5c74c');
  p.px(13, 14, '#f5c74c');
  p.outline();
  return p.toDataUrl();
}

export function drawCrossScytheIcon(): string {
  const p = new PixelPainter();
  // 5-tile cross pattern with golden center blade
  p.rect(9, 3, 6, 18, '#d99c3b');
  p.rect(3, 9, 18, 6, '#d99c3b');
  p.rect(10, 4, 4, 16, '#ffe066');
  p.rect(4, 10, 16, 4, '#ffe066');
  p.rect(10, 10, 4, 4, '#ffffff');
  p.outline();
  return p.toDataUrl();
}

export function drawMillerCraftIcon(): string {
  const p = new PixelPainter();
  // Twin golden wheat loaves (x2 craft!)
  p.ellipse(9, 13, 5.2, 4.2, '#b86a22');
  p.ellipse(8.8, 12.2, 4.0, 3.0, '#eb9d42');
  p.ellipse(15, 15, 5.2, 4.2, '#b86a22');
  p.ellipse(14.8, 14.2, 4.0, 3.0, '#f5b85b');
  p.rect(16, 5, 3, 2, '#ffe066');
  p.rect(17, 4, 2, 4, '#fff6b8');
  p.outline();
  return p.toDataUrl();
}

export function drawMarketScaleIcon(): string {
  const p = new PixelPainter();
  // Brass merchant balance scale
  p.rect(11, 5, 2, 14, '#c78a28');
  p.rect(7, 18, 10, 3, '#8f5a16');
  p.rect(4, 7, 16, 2, '#f5c74c');
  p.line(5, 9, 4, 13, '#d9a438');
  p.line(7, 9, 8, 13, '#d9a438');
  p.rect(3, 13, 6, 2, '#ffe066');
  p.line(17, 9, 16, 13, '#d9a438');
  p.line(19, 9, 20, 13, '#d9a438');
  p.rect(15, 13, 6, 2, '#ffe066');
  p.outline();
  return p.toDataUrl();
}

export function drawAutoLoopIcon(): string {
  const p = new PixelPainter();
  // Crisp emerald infinity/cycle arrows
  p.ellipse(12, 12, 7.2, 7.2, '#3d8739');
  p.ellipse(12, 12, 4.2, 4.2, '#1a2414');
  p.rect(14, 4, 5, 4, '#7be067');
  p.rect(5, 16, 5, 4, '#7be067');
  p.outline();
  return p.toDataUrl();
}

export function drawSprinklerIcon(): string {
  const p = new PixelPainter();
  // Golden-blue misty raincloud over sprout
  p.ellipse(12, 8, 6.2, 3.6, '#7ecdf0');
  p.ellipse(11.5, 7.2, 4.5, 2.5, '#c7f2ff');
  p.rect(7, 13, 2, 3, '#5cc2eb');
  p.rect(11, 14, 2, 3, '#5cc2eb');
  p.rect(15, 13, 2, 3, '#5cc2eb');
  p.rect(10, 18, 4, 3, '#64cf48');
  p.outline('#122a38');
  return p.toDataUrl();
}

export function drawAutoBenchIcon(): string {
  const p = new PixelPainter();
  // Gear + hammer workbench automation emblem
  p.rect(4, 14, 16, 5, '#b8763b');
  p.rect(5, 14, 14, 2, '#e8ad64');
  p.ellipse(12, 9, 5.2, 5.2, '#f0be59');
  p.ellipse(12, 9, 2.2, 2.2, '#4a3019');
  p.px(12, 3, '#ffe28a');
  p.px(18, 9, '#ffe28a');
  p.px(6, 9, '#ffe28a');
  p.outline();
  return p.toDataUrl();
}

export function drawMerchantBellIcon(): string {
  const p = new PixelPainter();
  // Shining golden village market bell
  p.rect(11, 4, 2, 3, '#a66b14');
  p.ellipse(12, 12, 5.5, 5.8, '#e6a324');
  p.ellipse(11.4, 11.2, 3.8, 4.4, '#ffd859');
  p.rect(5, 16, 14, 3, '#d48b1c');
  p.ellipse(12, 19.5, 2.2, 1.8, '#fff2b2');
  p.outline();
  return p.toDataUrl();
}

export function drawButterflyWingsIcon(): string {
  const p = new PixelPainter();
  // Radiant golden butterfly wings
  p.ellipse(7.5, 10, 4.2, 4.6, '#ffd24d');
  p.ellipse(16.5, 10, 4.2, 4.6, '#ffd24d');
  p.ellipse(8.2, 15.5, 3.0, 3.2, '#f5a623');
  p.ellipse(15.8, 15.5, 3.0, 3.2, '#f5a623');
  p.px(7, 9, '#fff7cc');
  p.px(17, 9, '#fff7cc');
  p.rect(11, 7, 2, 11, '#4f2b11');
  p.outline();
  return p.toDataUrl();
}
