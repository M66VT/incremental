/** Icons for menus, dock, currencies and landmarks. */
import { PixelPainter } from '../pixelPainter';

export function drawBenchIcon(): string {
  const p = new PixelPainter(24);
  p.rect(4, 15, 16, 3, '#a86c39');
  p.rect(5, 15, 14, 1, '#d99c5e');
  p.rect(5, 18, 3, 4, '#734521');
  p.rect(16, 18, 3, 4, '#734521');
  p.line(7, 13, 16, 4, '#8f582b');
  p.line(8, 13, 17, 4, '#b87a42');
  p.ellipse(11.5, 5.5, 5.8, 2.2, '#b9cad6');
  p.ellipse(11.2, 5.0, 4.5, 1.4, '#eef7fc');
  p.rect(6, 6, 3, 2, '#99b0bf');
  p.px(6, 4, '#fff29c');
  p.px(19, 8, '#ffe066');
  p.outline();
  return p.toDataUrl();
}

export function drawAmberCrystalIcon(): string {
  const p = new PixelPainter(24);
  p.ellipse(12, 12, 5.5, 7.2, '#d67413');
  p.ellipse(12, 11.5, 4.4, 6.0, '#f5a623');
  p.rect(10, 5, 4, 2, '#ffd454');
  p.rect(10, 17, 4, 2, '#b5560b');
  p.ellipse(10.5, 10, 2.0, 3.2, '#ffe88a');
  p.px(10, 8, '#ffffff');
  p.px(17, 6, '#fff5b8');
  p.px(6, 17, '#ffe066');
  p.outline('#3d1c05');
  return p.toDataUrl();
}

export function drawDockMenuIcon(): string {
  const p = new PixelPainter(24);
  // Four hub tiles in their place colours: Prestige, Shop, Hive, Mill
  const tiles = [
    [3, 3, '#a8434a', '#d9777c'],
    [13, 3, '#2a86ab', '#62c4e4'],
    [3, 13, '#d98f1c', '#ffc95a'],
    [13, 13, '#85827b', '#bdb9ae'],
  ] as const;
  for (const [x, y, base, light] of tiles) {
    p.rect(x, y, 8, 8, base);
    p.rect(x, y, 8, 2, light);
    p.rect(x + 3, y + 3, 2, 3, '#fff4d8');
  }
  p.outline('#291306');
  return p.toDataUrl();
}

export function drawDockFarmIcon(): string {
  const p = new PixelPainter(24);
  // Lush golden-green wheat sprout over rich soil
  p.ellipse(12, 18.5, 6.5, 2.6, '#6e3f1d');
  p.ellipse(12, 18, 5.0, 1.8, '#8f552a');
  p.rect(11, 10, 2, 8, '#4d9932');
  p.ellipse(7.5, 12, 3.6, 2.2, '#62bd3e');
  p.ellipse(16.5, 11, 3.6, 2.2, '#78d94e');
  p.ellipse(12, 7, 2.6, 3.8, '#f5c23b');
  p.ellipse(11.6, 6.4, 1.3, 2.3, '#fff5b8');
  p.outline('#1c330d');
  return p.toDataUrl();
}

export function drawSettingsIcon(): string {
  const p = new PixelPainter(24);
  p.rect(10, 3, 4, 18, '#c98a2c');
  p.rect(3, 10, 18, 4, '#c98a2c');
  p.rect(5, 5, 14, 14, '#d99c3b');
  p.ellipse(12, 12, 6.8, 6.8, '#f0be59');
  p.ellipse(11.5, 11.2, 5.4, 5.4, '#ffe28a');
  p.ellipse(12, 12, 3.2, 3.2, '#694326');
  p.ellipse(12, 12, 1.8, 1.8, '#3b2414');
  p.outline();
  return p.toDataUrl();
}

export function drawGoldCoinIcon(): string {
  const p = new PixelPainter(24);
  p.ellipse(12, 12, 7.2, 7.2, '#b86f0e');
  p.ellipse(12, 11.6, 6.0, 6.0, '#f0b22b');
  p.ellipse(11.6, 11.0, 4.4, 4.4, '#ffe066');
  p.rect(11, 8, 2, 8, '#c77f12');
  p.px(9, 8, '#ffffff');
  p.px(10, 7, '#fff9cf');
  p.outline('#3b1f05');
  return p.toDataUrl();
}

export function drawMarketIcon(): string {
  const p = new PixelPainter(24);
  // Cozy golden village market stall with crimson-and-cream striped awning
  p.rect(4, 10, 16, 10, '#6e4223');
  p.rect(5, 11, 14, 8, '#2b1a0e');
  // Gold coin emblem on market counter
  p.ellipse(12, 14.5, 2.8, 2.8, '#e39e1e');
  p.ellipse(11.7, 14.2, 1.8, 1.8, '#ffe673');
  p.px(11, 13, '#ffffff');
  // Counter shelf
  p.rect(4, 17, 16, 3, '#a66b38');
  p.rect(5, 17, 14, 1, '#e3ae6b');
  // Striped crimson & cream market canopy
  p.rect(3, 5, 18, 5, '#c93c2b');
  for (let x = 5; x <= 17; x += 4) {
    p.rect(x, 5, 2, 5, '#fff3d6');
  }
  p.rect(3, 4, 18, 1, '#8c2216');
  p.rect(3, 10, 18, 1, '#8c2216');
  p.outline('#1f1008');
  return p.toDataUrl();
}

export function drawPearlIcon(): string {
  const p = new PixelPainter(24);
  // Faceted pearlescent dew-gem (distinct turquoise-aqua jewel with pale pearl sheen)
  p.ellipse(12, 13, 6.0, 6.5, '#1378a6');
  p.ellipse(12, 12.2, 4.9, 5.5, '#2ec4eb');
  p.rect(10, 5, 4, 3, '#6ee7ff');
  p.rect(11, 4, 2, 2, '#d6fcff');
  p.ellipse(10.5, 11, 2.3, 3.0, '#9ef4ff');
  p.px(10, 9, '#ffffff');
  p.px(11, 9, '#ffffff');
  p.px(17, 6, '#fff4a8');
  p.px(6, 17, '#a8f8ff');
  p.outline('#0c2f45');
  return p.toDataUrl();
}

export function drawMillHubIcon(): string {
  const p = new PixelPainter(24);
  // Stone windmill tower + wooden roof
  p.rect(8, 10, 8, 11, '#b5a998');
  p.rect(9, 11, 6, 9, '#d6cab8');
  p.rect(10, 16, 4, 5, '#6e3f1d');
  p.ellipse(12, 9.5, 5.2, 2.8, '#8f3d24');
  // Four wooden windmill sails crossed at center (12, 9)
  p.line(5, 3, 19, 15, '#e6b865');
  p.line(19, 3, 5, 15, '#e6b865');
  p.rect(11, 8, 2, 2, '#ffe885');
  p.outline('#2b180c');
  return p.toDataUrl();
}

export function drawHiveHubIcon(): string {
  const p = new PixelPainter(24);
  // Warm rustic woven skep beehive with dark entrance & golden honey sheen
  p.ellipse(12, 14, 7.2, 7.0, '#c77d1c');
  p.ellipse(12, 13.5, 6.2, 6.0, '#ebaa31');
  p.rect(6, 10, 12, 1, '#a86214');
  p.rect(5, 13, 14, 1, '#a86214');
  p.rect(6, 16, 12, 1, '#a86214');
  p.ellipse(12, 7.5, 3.6, 2.0, '#ffd45e');
  // Dark hive entrance arch
  p.ellipse(12, 17, 2.2, 2.6, '#2b1608');
  // Tiny highlight
  p.px(9, 9, '#fff2b0');
  p.outline('#381c06');
  return p.toDataUrl();
}

export function drawStatsIcon(): string {
  const p = new PixelPainter(24);
  // Warm parchment scroll with colorful rising stat bars!
  p.rect(4, 3, 16, 18, '#c79c5e');
  p.rect(5, 4, 14, 16, '#f2dfb8');
  // 3 rising chart bars (green, sky-blue, golden-amber)
  p.rect(7, 13, 3, 5, '#46b54a');
  p.px(7, 13, '#9cf596');
  p.rect(11, 10, 3, 8, '#3aa8db');
  p.px(11, 10, '#a6ecff');
  p.rect(15, 7, 3, 11, '#e69b24');
  p.px(15, 7, '#fff099');
  // Baseline
  p.rect(6, 18, 12, 1, '#5e3c1e');
  p.outline('#38200c');
  return p.toDataUrl();
}

export function drawBarnIcon(): string {
  const p = new PixelPainter(24);
  // Red barn with a gambrel roof, white-trimmed doors and hay in the loft
  p.rect(4, 11, 16, 10, '#a8341f');
  p.rect(5, 12, 14, 8, '#c94a2c');
  for (let i = 0; i < 4; i++) p.rect(4 + i, 10 - i, 16 - i * 2, 1, '#b5402a');
  p.rect(9, 5, 6, 2, '#b5402a');
  p.line(3, 11, 7, 6, '#5b4a48');
  p.line(20, 11, 16, 6, '#5b4a48');
  p.line(7, 6, 11, 3, '#8a7a76');
  p.line(16, 6, 12, 3, '#8a7a76');
  p.rect(10, 7, 4, 3, '#3b1a10');
  p.rect(10, 9, 4, 1, '#ffd35a');
  p.rect(8, 14, 8, 7, '#fff0d2');
  p.rect(9, 15, 6, 6, '#8c2d1a');
  p.line(9, 15, 14, 20, '#fff0d2');
  p.line(14, 15, 9, 20, '#fff0d2');
  p.outline('#2a120b');
  return p.toDataUrl();
}

export function drawPlanIcon(): string {
  const p = new PixelPainter(24);
  // Field seen from above, one plot gilded
  p.rect(3, 3, 18, 18, '#4d7a2c');
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const x = 4 + col * 6;
      const y = 4 + row * 6;
      p.rect(x, y, 5, 5, '#8c5832');
      p.rect(x, y, 5, 1, '#b57a48');
      p.rect(x + 1, y + 3, 3, 1, '#5e3418');
    }
  }
  p.rect(9, 9, 7, 7, '#c77f12');
  p.rect(10, 10, 5, 5, '#ffd242');
  p.rect(12, 10, 1, 5, '#fff9d6');
  p.rect(10, 12, 5, 1, '#fff9d6');
  p.outline();
  return p.toDataUrl();
}
