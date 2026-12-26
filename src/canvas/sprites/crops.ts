// 24x24 Neo-Pixel Art crop growth stages and mature harvest sprites.

import { INK, PixelPainter } from '../pixelPainter';

export function bakeSeed(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Warm tilled soil mound
  p.ellipse(12, 18.5, 6.5, 2.8, '#663c20');
  p.ellipse(12, 17.8, 5.2, 2.0, '#855330');
  p.rect(9, 17, 2, 1, '#a16b40');
  p.rect(14, 18, 2, 1, '#543018');
  // Plump golden-tan seeds & tiny tip
  p.ellipse(9.5, 16, 1.4, 1.1, '#d9a452');
  p.px(9, 15, '#fff0b8');
  p.ellipse(14.5, 16, 1.4, 1.1, '#d9a452');
  p.px(14, 15, '#fff0b8');
  // Tiny fresh shoot peeking out
  p.rect(11, 13, 2, 3, '#5da142');
  p.px(11, 12, '#a8e06c');
  p.px(12, 12, '#7ec452');
  p.outline(INK);
  return p.canvas;
}

export function bakeSprout(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Soil base
  p.ellipse(12, 19, 6.2, 2.4, '#663c20');
  p.ellipse(12, 18.3, 4.8, 1.6, '#855330');
  // Stem
  p.rect(11, 11, 2, 7, '#4c8738');
  p.rect(11, 11, 1, 6, '#79bd50');
  // Left leaf
  p.ellipse(7.8, 10.2, 3.2, 2.0, '#5ea142');
  p.ellipse(7.3, 9.5, 2.0, 1.1, '#9be065');
  p.px(6, 9, '#c6f593');
  // Right leaf
  p.ellipse(16.2, 10.5, 3.2, 2.0, '#4f8c39');
  p.ellipse(15.6, 9.8, 2.0, 1.1, '#84cc56');
  p.px(15, 9, '#b3eb7f');
  // Center tender bud
  p.rect(11, 9, 2, 2, '#9be065');
  p.outline(INK);
  return p.canvas;
}

export function bakeBud(
  accentDark: string,
  accentBright: string,
  accentHighlight: string,
): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Soil base
  p.ellipse(12, 19.5, 6.2, 2.2, '#663c20');
  p.ellipse(12, 18.8, 4.8, 1.4, '#855330');
  // Lush leafy base
  p.ellipse(12, 14.5, 5.5, 3.8, '#417832');
  p.ellipse(9.5, 13.5, 3.6, 2.6, '#62a644');
  p.ellipse(14.5, 13.8, 3.4, 2.5, '#55963c');
  p.ellipse(12, 12.2, 4.0, 2.6, '#7ec752');
  p.px(9, 12, '#b0ed7e');
  p.px(13, 11, '#b0ed7e');
  // Emerging crop-tinted buds (teases the mature crop!)
  const buds: [number, number][] = [
    [9, 9],
    [12, 7.5],
    [15, 9.5],
  ];
  for (const [bx, by] of buds) {
    p.ellipse(bx, by, 2.1, 2.2, accentDark);
    p.ellipse(bx - 0.3, by - 0.4, 1.3, 1.3, accentBright);
    p.px(bx - 1, by - 1, accentHighlight);
  }
  p.outline(INK);
  return p.canvas;
}

export function bakeWheat(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Leafy stems tied in a radiant Épi de Soleil sheaf
  const stalks = [
    { bx: 9, tx: 6, ty: 7 },
    { bx: 11, tx: 9, ty: 4 },
    { bx: 13, tx: 14, ty: 4 },
    { bx: 15, tx: 18, ty: 7 },
    { bx: 12, tx: 12, ty: 4 },
  ];
  for (const s of stalks) {
    p.line(s.bx, 20, s.tx, s.ty + 5, '#598734');
    p.line(s.bx + 1, 20, s.tx + 1, s.ty + 5, '#89ba4a');
  }
  // Radiant molten-amber & sun-gold ears
  for (const s of stalks) {
    for (let k = 0; k < 5; k++) {
      const kx = s.tx + (s.bx - s.tx) * (k * 0.14);
      const ky = s.ty + k * 1.8;
      p.ellipse(kx, ky, 1.9, 1.5, '#c46e14');
      p.ellipse(kx - 0.3, ky - 0.3, 1.3, 1.0, '#f7c948');
      p.px(kx - 1, ky - 1, '#fff6bd');
    }
    // Luminous sun-amber awns at tips
    p.px(s.tx, s.ty - 2, '#ffe478');
  }
  // Tiny radiant amber crystal glint at the crown of the central ear
  p.px(12, 2, '#fff9d6');
  p.px(12, 5, '#ffffff');
  // Base grass blades & signature copper-crimson harvest ribbon
  p.rect(8, 17, 8, 2, '#9e3824');
  p.rect(9, 17, 6, 1, '#e06743');
  p.px(11, 17, '#ffd866'); // tiny brass clasp
  p.ellipse(7.5, 19, 2.5, 1.3, '#528734');
  p.ellipse(16.5, 19, 2.5, 1.3, '#45752b');
  p.outline(INK);
  return p.canvas;
}

export function bakeApple(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Sturdy Pomme-Braise orchard trunk
  p.rect(10, 14, 4, 7, '#66381c');
  p.rect(11, 14, 2, 7, '#8f552e');
  p.rect(11, 15, 1, 5, '#b06f40');
  p.ellipse(12, 20.5, 4.2, 1.4, '#542d15');
  // Warm sunlit multi-layered canopy
  p.ellipse(12, 10.5, 8.2, 6.8, '#326328');
  p.ellipse(9.5, 9.5, 5.8, 5.2, '#4f8f38');
  p.ellipse(14.5, 10.2, 5.4, 4.8, '#427d30');
  p.ellipse(11.5, 7.8, 5.6, 3.8, '#74ba48');
  p.ellipse(9.5, 6.5, 3.2, 2.0, '#a6e36b');
  // Glowing ember-red Pommes-Braise with warm golden-ember blush
  const apples: [number, number][] = [
    [8, 10.5],
    [13.5, 7.5],
    [15.5, 12],
    [11, 13],
  ];
  for (const [ax, ay] of apples) {
    p.ellipse(ax, ay, 2.3, 2.1, '#9c1f24');
    p.ellipse(ax - 0.3, ay - 0.3, 1.7, 1.5, '#eb4636');
    p.px(ax, ay, '#ff8e47'); // ember core
    p.px(ax - 1, ay - 1, '#ffe4a8'); // warm specular glint
  }
  p.outline(INK);
  return p.canvas;
}

export function bakeBerry(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Lush Mûre de Rosée deep-emerald forest bush
  p.ellipse(12, 14.2, 8.8, 6.4, '#245234');
  p.ellipse(8.5, 12.5, 5.6, 5.0, '#387544');
  p.ellipse(15.5, 12.8, 5.4, 4.8, '#2e663d');
  p.ellipse(12, 10.5, 6.5, 4.6, '#4f9650');
  p.ellipse(10.5, 8.5, 3.8, 2.4, '#7ac76b');
  // Clusters of jewel violet-indigo berries with morning dewdrop sparkles
  const berries: [number, number][] = [
    [7.5, 12.5],
    [9.8, 14.5],
    [12.5, 10.2],
    [15.5, 11.8],
    [14.2, 15.2],
    [10.2, 9.2],
  ];
  for (const [bx, by] of berries) {
    p.ellipse(bx, by, 2.0, 2.0, '#4c2278');
    p.ellipse(bx - 0.3, by - 0.3, 1.4, 1.4, '#9252d9');
    p.px(bx - 1, by - 1, '#d9f6ff'); // morning dewdrop gleam
  }
  // Tiny pearlescent dewdrop on leaf tip
  p.px(6, 10, '#baf2ff');
  p.px(17, 9, '#e6fbff');
  p.outline(INK);
  return p.canvas;
}

export function bakePumpkin(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Broad trailing vine leaves at base
  p.ellipse(6.5, 18.5, 4.2, 2.4, '#386b2b');
  p.ellipse(6.0, 18.0, 2.8, 1.4, '#64a640');
  p.ellipse(17.5, 18.5, 4.0, 2.2, '#2f5e24');
  p.ellipse(17.2, 18.0, 2.6, 1.3, '#528f36');
  // Sculpted copper-amber Courge-Lanterne with warm glowing lantern heart
  p.ellipse(8.0, 14.0, 4.2, 5.6, '#a63e10');
  p.ellipse(16.0, 14.0, 4.2, 5.6, '#a63e10');
  p.ellipse(8.2, 13.4, 3.2, 4.8, '#de681c');
  p.ellipse(15.6, 13.4, 3.2, 4.8, '#d45c17');
  p.ellipse(12.0, 14.0, 4.4, 6.0, '#bd4c13');
  p.ellipse(12.0, 13.3, 3.5, 5.2, '#f08229');
  p.ellipse(11.4, 11.4, 2.0, 3.0, '#ffb052');
  // Luminous golden lantern star-emblem glowing from within!
  p.rect(11, 13, 2, 3, '#ffe46b');
  p.rect(10, 14, 4, 1, '#ffe46b');
  p.px(11, 14, '#fffbe0');
  p.px(12, 14, '#fffbe0');
  // Curled woody stem with tiny tendril
  p.rect(11, 6, 2, 3, '#4c7a32');
  p.rect(12, 5, 3, 2, '#6ca343');
  p.px(15, 6, '#8ac754');
  p.outline(INK);
  return p.canvas;
}

export function bakeLavender(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Silvery-sage misty foliage tuft (Lavande de Brume)
  p.ellipse(12, 18.5, 6.5, 3.2, '#3d6659');
  p.ellipse(11.5, 17.5, 5.2, 2.4, '#5d9180');
  p.ellipse(10.5, 16.5, 3.0, 1.4, '#8ec2ae');
  // 5 slender lavender stalks with luminous amethyst spikes
  const spikes = [
    { bx: 8, tx: 6, ty: 8 },
    { bx: 10, tx: 9, ty: 5 },
    { bx: 12, tx: 12, ty: 4 },
    { bx: 14, tx: 15, ty: 5 },
    { bx: 16, tx: 18, ty: 8 },
  ];
  for (const s of spikes) {
    p.line(s.bx, 18, s.tx, s.ty + 6, '#487866');
    for (let k = 0; k < 5; k++) {
      const kx = s.tx + (s.bx - s.tx) * (k * 0.1);
      const ky = s.ty + k * 1.8;
      p.ellipse(kx, ky, 1.7, 1.4, '#5c3399');
      p.ellipse(kx - 0.3, ky - 0.3, 1.2, 1.0, '#a372eb');
      p.px(kx - 1, ky - 1, '#f0e0ff');
    }
  }
  // Delicate silver-mist motes floating beside the spikes
  p.px(5, 6, '#e6f5ff');
  p.px(19, 6, '#f2e6ff');
  p.outline(INK);
  return p.canvas;
}

export function bakeStarflower(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Deep midnight-teal fern leaves (Lys Astral)
  p.ellipse(12, 18.2, 6.8, 3.2, '#224757');
  p.ellipse(11.5, 17.4, 5.4, 2.3, '#346e7d');
  p.ellipse(10.5, 16.6, 3.2, 1.3, '#5eb0b8');
  // Stem
  p.rect(11, 12, 2, 6, '#346e7d');
  // Luminous 5-petal celestial blossom with twilight-cyan shimmer
  const petals: [number, number][] = [
    [12, 5.2],
    [17.4, 9.2],
    [15.2, 14.2],
    [8.8, 14.2],
    [6.6, 9.2],
  ];
  for (const [px, py] of petals) {
    p.ellipse(px, py, 2.9, 2.6, '#3a6ec4');
    p.ellipse(px, py - 0.3, 2.1, 1.8, '#6be0ff');
    p.px(px - 0.5, py - 1, '#ebfdff');
  }
  // Radiant molten-amber starlight heart (connects back to L'Épi d'Ambre!)
  p.ellipse(12, 10.2, 3.3, 3.0, '#d98a1c');
  p.ellipse(12, 10.0, 2.3, 2.0, '#ffe066');
  p.rect(11, 9, 2, 2, '#ffffff');
  // Starlight sparkles
  p.px(5, 5, '#ccf7ff');
  p.px(19, 5, '#fff4b8');
  p.px(12, 2, '#ffffff');
  p.outline('#181f36');
  return p.canvas;
}
