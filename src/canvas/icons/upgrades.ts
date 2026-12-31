/** Icons for Bench, Prestige and Shop upgrades. */
import { PixelPainter } from '../pixelPainter';

export function drawUpArrow(p: PixelPainter, x: number, y: number, fill: string, light: string): void {
  p.rect(x + 1, y, 2, 1, light);
  p.rect(x, y + 1, 4, 2, fill);
  p.rect(x + 1, y + 3, 2, 3, fill);
  p.px(x + 1, y + 1, light);
}

export function drawScytheDamageIcon(): string {
  const p = new PixelPainter(24);
  p.line(6, 19, 17, 6, '#8c5527');
  p.line(7, 19, 18, 6, '#bd7a40');
  p.ellipse(11.5, 6.5, 6.2, 2.4, '#b8cad6');
  p.ellipse(11.2, 5.8, 4.8, 1.5, '#f0f8ff');
  p.rect(5, 7, 3, 2, '#91a7b5');
  drawUpArrow(p, 15, 14, '#f5b82e', '#fff29c');
  p.outline();
  return p.toDataUrl();
}

export function drawExtraPlotIcon(): string {
  const p = new PixelPainter(24);
  p.rect(4, 6, 14, 13, '#6e4021');
  p.rect(5, 7, 12, 11, '#8c5832');
  p.rect(6, 9, 10, 2, '#5e3418');
  p.rect(6, 13, 10, 2, '#5e3418');
  p.rect(14, 14, 7, 3, '#f5b82e');
  p.rect(16, 12, 3, 7, '#f5b82e');
  p.rect(16, 14, 3, 1, '#fff5b8');
  p.outline();
  return p.toDataUrl();
}

export function drawWaterPowerIcon(): string {
  const p = new PixelPainter(24);
  p.ellipse(11, 14.5, 5.6, 5.8, '#2894c9');
  p.ellipse(11, 10.5, 3.6, 4.4, '#4cc4f0');
  p.rect(10, 4, 2, 3, '#8ce6ff');
  p.ellipse(9.5, 13.5, 2.2, 2.8, '#9eeeff');
  p.px(9, 11, '#ffffff');
  drawUpArrow(p, 16, 14, '#7be8ff', '#ffffff');
  p.outline('#11344a');
  return p.toDataUrl();
}

export function drawHarvestYieldIcon(): string {
  const p = new PixelPainter(24);
  p.line(8, 20, 8, 9, '#c98216');
  p.line(13, 20, 13, 7, '#e39e1e');
  p.ellipse(8, 8.5, 2.3, 4.2, '#f5be42');
  p.ellipse(8, 8, 1.2, 2.8, '#fff2a6');
  p.ellipse(13, 7.5, 2.5, 4.5, '#ffd447');
  p.ellipse(12.8, 7, 1.3, 3, '#fffbe0');
  p.rect(15, 14, 6, 2, '#5bd446');
  p.rect(17, 12, 2, 6, '#5bd446');
  p.outline('#3d2208');
  return p.toDataUrl();
}

export function drawBladeTemperIcon(): string {
  const p = new PixelPainter(24);
  // Forged golden scythe blade + coin gleam
  p.line(6, 19, 17, 6, '#6e3d18');
  p.line(7, 19, 18, 6, '#ad6c32');
  p.ellipse(11.5, 6.5, 6.4, 2.5, '#d98e16');
  p.ellipse(11.2, 5.8, 4.9, 1.5, '#fff08c');
  p.rect(5, 7, 3, 2, '#b06a0c');
  p.ellipse(17.5, 16.5, 3.4, 3.4, '#c77f12');
  p.ellipse(17.2, 16.1, 2.4, 2.4, '#ffe066');
  p.px(16, 15, '#ffffff');
  p.outline('#381d06');
  return p.toDataUrl();
}

export function drawOrchardHarvestIcon(): string {
  const p = new PixelPainter(24);
  // Plump ember-red apple + golden coin badge
  p.ellipse(10.5, 13.5, 5.5, 5.2, '#c42e23');
  p.ellipse(10.0, 12.6, 4.2, 3.8, '#f05646');
  p.px(8, 11, '#ffd9c2');
  p.rect(10, 6, 2, 3, '#6e4021');
  p.ellipse(13.5, 7.5, 2.4, 1.4, '#6bd44e');
  p.ellipse(17.5, 16.5, 3.4, 3.4, '#c77f12');
  p.ellipse(17.2, 16.1, 2.4, 2.4, '#ffe066');
  p.px(16, 15, '#ffffff');
  p.outline('#38140d');
  return p.toDataUrl();
}

/** Small apple in the corner: marks the Bench upgrades paid in Apples. */
function drawAppleBadge(p: PixelPainter): void {
  p.ellipse(18, 18, 3, 2.8, '#c42e23');
  p.ellipse(17.6, 17.5, 2, 1.8, '#f05646');
  p.rect(18, 14, 1, 2, '#6e4021');
  p.px(19, 14, '#6bd44e');
  p.px(17, 17, '#ffd9c2');
}

export function drawAppleXpIcon(): string {
  const p = new PixelPainter(24);
  p.ellipse(10.5, 11, 5.4, 5.4, '#8b4de8');
  p.rect(9, 3, 3, 16, '#b785ff');
  p.rect(3, 9, 15, 3, '#b785ff');
  p.ellipse(10.5, 10.5, 3.2, 3.2, '#ffe066');
  p.px(10, 9, '#ffffff');
  drawAppleBadge(p);
  p.outline('#261147');
  return p.toDataUrl();
}

export function drawAppleBeeIcon(): string {
  const p = new PixelPainter(24);
  p.ellipse(8, 5.5, 3.4, 2.6, '#d9f2ff');
  p.ellipse(10, 11.5, 6.4, 4.8, '#ffd859');
  p.rect(7, 7, 2, 9, '#3b2414');
  p.rect(11, 7, 2, 9, '#3b2414');
  p.px(15, 10, '#2a170f');
  drawAppleBadge(p);
  p.outline();
  return p.toDataUrl();
}

export function drawAppleButterflyIcon(): string {
  const p = new PixelPainter(24);
  p.ellipse(6, 7.5, 4, 4, '#ff8a5c');
  p.ellipse(15, 7.5, 4, 4, '#ff8a5c');
  p.ellipse(6, 7, 2.2, 2.2, '#ffe0c8');
  p.ellipse(15, 7, 2.2, 2.2, '#ffe0c8');
  p.ellipse(7.5, 14, 2.8, 2.8, '#ffe680');
  p.ellipse(13.5, 14, 2.8, 2.8, '#ffe680');
  p.rect(10, 6, 2, 11, '#4a2a14');
  drawAppleBadge(p);
  p.outline();
  return p.toDataUrl();
}

export function drawAppleCritIcon(): string {
  const p = new PixelPainter(24);
  // Bare blade with a spark on its edge
  p.line(4, 18, 15, 4, '#91a7b5');
  p.line(5, 18, 16, 4, '#e6f3fa');
  p.line(6, 18, 17, 4, '#b8cad6');
  p.rect(3, 17, 4, 3, '#8c5527');
  p.rect(8, 4, 1, 5, '#ffe066');
  p.rect(6, 6, 5, 1, '#ffe066');
  p.px(8, 6, '#ffffff');
  drawAppleBadge(p);
  p.outline('#2a2118');
  return p.toDataUrl();
}

export function drawRelentlessIcon(): string {
  const p = new PixelPainter(24);
  // Three cuts, each brighter than the last
  p.line(3, 15, 9, 5, '#a8431f');
  p.line(4, 15, 10, 5, '#a8431f');
  p.line(8, 16, 14, 6, '#e8781f');
  p.line(9, 16, 15, 6, '#e8781f');
  p.line(13, 14, 19, 4, '#ffd242');
  p.line(14, 14, 20, 4, '#fff2a6');
  drawAppleBadge(p);
  p.outline('#3d1406');
  return p.toDataUrl();
}

export function drawWideCutIcon(): string {
  const p = new PixelPainter(24);
  // One sweep across two plots
  p.rect(2, 11, 8, 7, '#8c5832');
  p.rect(11, 11, 8, 7, '#8c5832');
  p.rect(3, 13, 6, 1, '#5e3418');
  p.rect(12, 13, 6, 1, '#5e3418');
  p.ellipse(10.5, 6, 8, 2.4, '#b8cad6');
  p.ellipse(10.5, 5.2, 6.4, 1.4, '#f0f8ff');
  drawAppleBadge(p);
  p.outline();
  return p.toDataUrl();
}

export function drawComboWindowIcon(): string {
  const p = new PixelPainter(24);
  // Combo flame inside a clock ring
  p.ellipse(10.5, 11, 8, 8, '#e4d1af');
  p.ellipse(10.5, 11, 6.4, 6.4, '#5a371d');
  p.ellipse(10.5, 12.2, 3.4, 3.6, '#f07b1d');
  p.ellipse(10.5, 13, 1.9, 2.2, '#ffd242');
  p.rect(10, 6, 2, 3, '#ffae2b');
  drawAppleBadge(p);
  p.outline('#3d1406');
  return p.toDataUrl();
}

export function drawWaterSplashIcon(): string {
  const p = new PixelPainter(24);
  p.ellipse(12, 12, 4.2, 4.2, '#35a9db');
  p.ellipse(11.5, 11.2, 2.3, 2.3, '#a6f0ff');
  p.px(11, 10, '#ffffff');
  p.ellipse(12, 4.5, 1.8, 2.2, '#6ee3ff');
  p.ellipse(12, 19.5, 1.8, 2.2, '#6ee3ff');
  p.ellipse(4.5, 12, 2.2, 1.8, '#6ee3ff');
  p.ellipse(19.5, 12, 2.2, 1.8, '#6ee3ff');
  p.outline('#11344a');
  return p.toDataUrl();
}

export function drawPrestigeWaterIcon(): string {
  const p = new PixelPainter(24);
  // Bright glossy water droplet with golden-amber Prestige up arrow!
  p.ellipse(11, 14.5, 5.6, 5.8, '#2894c9');
  p.ellipse(11, 10.5, 3.6, 4.4, '#4cc4f0');
  p.rect(10, 4, 2, 3, '#8ce6ff');
  p.ellipse(9.5, 13.5, 2.2, 2.8, '#9eeeff');
  p.px(9, 11, '#ffffff');
  drawUpArrow(p, 16, 14, '#ffae2b', '#fff5b8');
  p.outline('#11344a');
  return p.toDataUrl();
}

export function drawPrestigeDamageIcon(): string {
  const p = new PixelPainter(24);
  p.line(6, 19, 17, 6, '#8c5527');
  p.line(7, 19, 18, 6, '#bd7a40');
  p.ellipse(11.5, 6.5, 6.2, 2.4, '#e0891b');
  p.ellipse(11.2, 5.8, 4.8, 1.5, '#ffe680');
  p.rect(5, 7, 3, 2, '#b86411');
  drawUpArrow(p, 15, 14, '#ffae2b', '#fff5b8');
  p.outline('#3b1c05');
  return p.toDataUrl();
}

export function drawGiantCropIcon(): string {
  const p = new PixelPainter(24);
  // Towering oversized wheat stalk bursting upward with lush emerald leaves (NO golden halo!)
  p.rect(10, 14, 4, 8, '#3f8a2e');
  p.rect(11, 14, 2, 7, '#6bd44e');
  // Wide vibrant side leaves
  p.ellipse(6.5, 16, 4.2, 2.2, '#4ba632');
  p.ellipse(17.5, 16, 4.2, 2.2, '#5cc23e');
  p.ellipse(17, 15.4, 2.2, 1.0, '#b5f799');
  // Big plump oversized wheat head
  p.ellipse(12, 8.5, 4.6, 6.2, '#d99526');
  p.ellipse(12, 8.2, 3.6, 5.2, '#f5c249');
  p.ellipse(11.3, 7.2, 1.8, 3.4, '#fff2b2');
  // Crisp upward size chevron
  drawUpArrow(p, 17, 4, '#6bd44e', '#d6ffbf');
  p.outline('#1c3310');
  return p.toDataUrl();
}

export function drawPrestigeXpIcon(): string {
  const p = new PixelPainter(24);
  p.ellipse(11.5, 12, 5.4, 5.4, '#8b4de8');
  p.rect(10, 4, 3, 16, '#b785ff');
  p.rect(4, 10, 15, 3, '#b785ff');
  p.ellipse(11.5, 11.5, 3.2, 3.2, '#ffe066');
  p.px(11, 10, '#ffffff');
  drawUpArrow(p, 16, 14, '#ffe066', '#ffffff');
  p.outline('#261147');
  return p.toDataUrl();
}

export function drawPrestigeComboIcon(): string {
  const p = new PixelPainter(24);
  // Warm golden-amber combo flame with bright rising sparks
  p.ellipse(12, 14.5, 6.0, 5.5, '#c94318');
  p.ellipse(12, 13.5, 4.6, 5.2, '#f07b1d');
  p.ellipse(12, 14.2, 3.0, 3.6, '#ffd242');
  p.ellipse(12, 15.0, 1.6, 2.0, '#fff7c2');
  // Flame tip + rising combo sparks
  p.rect(11, 6, 2, 4, '#ffae2b');
  p.px(12, 5, '#fff5b8');
  p.px(6, 8, '#ffe066');
  p.px(18, 7, '#ffe066');
  p.px(17, 11, '#fff5b8');
  p.outline('#3d1406');
  return p.toDataUrl();
}

export function drawShopDamageIcon(): string {
  const p = new PixelPainter(24);
  p.line(6, 19, 17, 6, '#5c3c24');
  p.line(7, 19, 18, 6, '#9e6b3b');
  p.ellipse(11.5, 6.5, 6.2, 2.4, '#1b96c9');
  p.ellipse(11.2, 5.8, 4.8, 1.5, '#aef5ff');
  p.rect(5, 7, 3, 2, '#136b94');
  drawUpArrow(p, 15, 14, '#38d2f5', '#e3fdff');
  p.outline('#0c2d42');
  return p.toDataUrl();
}

export function drawShopWaterIcon(): string {
  const p = new PixelPainter(24);
  p.ellipse(11, 14.5, 5.6, 5.8, '#1782b8');
  p.ellipse(11, 10.5, 3.6, 4.4, '#3ed6ff');
  p.rect(10, 4, 2, 3, '#b8f7ff');
  p.ellipse(9.5, 13.5, 2.2, 2.8, '#c2f8ff');
  p.px(9, 11, '#ffffff');
  drawUpArrow(p, 16, 14, '#38d2f5', '#fff5b8');
  p.outline('#0c2d42');
  return p.toDataUrl();
}

export function drawShopCapacityIcon(): string {
  const p = new PixelPainter(24);
  // Crystal flask / chalice holding glowing pearls with + sign
  p.rect(8, 4, 8, 2, '#9e6b35');
  p.rect(9, 6, 6, 2, '#694326');
  p.ellipse(12, 14, 6.2, 6.0, '#136e99');
  p.ellipse(12, 14.2, 4.9, 4.7, '#2ec4eb');
  p.ellipse(10.5, 13, 2.0, 2.6, '#b8f7ff');
  p.px(10, 11, '#ffffff');
  p.rect(15, 14, 6, 2, '#ffe066');
  p.rect(17, 12, 2, 6, '#ffe066');
  p.outline('#0c2d42');
  return p.toDataUrl();
}

export function drawShopBeeIcon(): string {
  const p = new PixelPainter(24);
  // Plump fuzzy honeybee from main (24x24)
  p.ellipse(9.5, 8.5, 3.2, 2.4, '#d9f2ff');
  p.ellipse(9.2, 8.0, 2.0, 1.4, '#ffffff');
  p.ellipse(14.5, 8.5, 3.2, 2.4, '#c7e8fa');
  p.ellipse(14.2, 8.0, 2.0, 1.4, '#ffffff');
  p.ellipse(12, 13.5, 5.8, 4.2, '#e8a825');
  p.ellipse(11.8, 12.6, 5.0, 3.0, '#ffd859');
  p.ellipse(11.0, 11.4, 3.2, 1.4, '#fff4b8');
  p.rect(9, 10, 2, 7, '#3b2414');
  p.rect(13, 10, 2, 7, '#3b2414');
  p.px(7, 13, '#24140a');
  p.px(7, 12, '#ffffff');
  p.rect(18, 13, 2, 1, '#3b2414');
  p.outline('#2a170f');
  return p.toDataUrl();
}

export function drawShopStallIcon(): string {
  const p = new PixelPainter(24);
  // Cozy pixel-art Boutique awning (turquoise & cream stripes) over warm wooden counter
  p.rect(4, 10, 16, 10, '#6e4223');
  p.rect(5, 11, 14, 8, '#173245');
  // Glowing pearl display inside shop window
  p.ellipse(12, 14.5, 2.6, 2.8, '#2ec4eb');
  p.px(11, 13, '#d6fcff');
  p.px(12, 13, '#ffffff');
  // Wooden front counter
  p.rect(4, 17, 16, 3, '#a66b38');
  p.rect(5, 17, 14, 1, '#dba160');
  // Striped turquoise & cream awning roof
  p.rect(3, 5, 18, 5, '#1b94c4');
  for (let x = 5; x <= 17; x += 4) {
    p.rect(x, 5, 2, 5, '#f7f1de');
  }
  p.rect(3, 4, 18, 1, '#0e5f85');
  p.rect(3, 10, 18, 1, '#0e5f85');
  p.outline('#1c1109');
  return p.toDataUrl();
}

export function drawPrestigeSweepIcon(): string {
  const p = new PixelPainter(24);
  // Wide amber swing arc behind a small scythe
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI * (1.08 + i * 0.07);
    p.ellipse(12 + Math.cos(a) * 9, 14 + Math.sin(a) * 9, 1.3, 1.3, '#f5a623');
    p.px(12 + Math.cos(a) * 9, 13 + Math.sin(a) * 9, '#fff3a6');
  }
  p.line(8, 21, 14, 11, '#8a5628');
  p.line(9, 21, 15, 11, '#c08142');
  p.line(14, 11, 7, 11, '#dfe8f2');
  p.line(13, 12, 6, 13, '#9fb2c6');
  p.outline('#2a170f');
  return p.toDataUrl();
}

export function drawDampSoilIcon(): string {
  const p = new PixelPainter(24);
  // Dark soil mound soaking up two drops
  p.ellipse(10.5, 16.5, 8, 4, '#4a2814');
  p.ellipse(10.5, 15.2, 6.8, 2.8, '#7a4a26');
  p.rect(5, 15, 5, 1, '#36b2e6');
  p.rect(11, 16, 4, 1, '#7ce8ff');
  for (const [x, y] of [[7, 7], [14, 5]]) {
    p.ellipse(x, y + 1, 2, 2.2, '#36b2e6');
    p.rect(x, y - 3, 1, 2, '#36b2e6');
    p.px(x - 1, y, '#e3fbff');
  }
  drawAppleBadge(p);
  p.outline('#26130a');
  return p.toDataUrl();
}

export function drawSaleGoldIcon(): string {
  const p = new PixelPainter(24);
  // Rising pile of coins
  for (const [x, y] of [[6, 17], [6, 14], [12, 15], [12, 12], [12, 9]]) {
    p.ellipse(x, y, 3.4, 1.9, '#b8720f');
    p.ellipse(x, y - 0.8, 3, 1.4, '#ffd859');
    p.px(x - 1, y - 1, '#fff6c2');
  }
  p.rect(17, 5, 2, 6, '#5bd446');
  p.rect(15, 7, 6, 1, '#5bd446');
  drawAppleBadge(p);
  p.outline('#2a170f');
  return p.toDataUrl();
}
