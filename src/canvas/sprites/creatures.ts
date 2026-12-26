// 24x24 Neo-Pixel Art farm helpers, wildlife, and companion sprites.

import { INK, PixelPainter } from '../pixelPainter';

export function bakeBee(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Translucent fluttering wings
  p.ellipse(9.5, 8.5, 3.2, 2.4, '#d9f2ff');
  p.ellipse(9.2, 8.0, 2.0, 1.4, '#ffffff');
  p.ellipse(14.5, 8.5, 3.2, 2.4, '#c7e8fa');
  p.ellipse(14.2, 8.0, 2.0, 1.4, '#ffffff');
  // Plump fuzzy bee body
  p.ellipse(12, 13.5, 5.8, 4.2, '#e8a825');
  p.ellipse(11.8, 12.6, 5.0, 3.0, '#ffd859');
  p.ellipse(11.0, 11.4, 3.2, 1.4, '#fff4b8');
  // Dark brown stripes
  p.rect(9, 10, 2, 7, '#3b2414');
  p.rect(13, 10, 2, 7, '#3b2414');
  // Cute face & eyes
  p.px(7, 13, '#24140a');
  p.px(7, 12, '#ffffff');
  // Tiny stinger
  p.rect(18, 13, 2, 1, '#3b2414');
  p.outline(INK);
  return p.canvas;
}

export function bakeButterfly(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Upper golden wings
  p.ellipse(7.0, 9.0, 4.6, 4.2, '#d97a1c');
  p.ellipse(7.2, 8.6, 3.5, 3.1, '#ffd047');
  p.ellipse(6.8, 8.0, 1.8, 1.6, '#fff7cc');
  p.ellipse(17.0, 9.0, 4.6, 4.2, '#d97a1c');
  p.ellipse(16.8, 8.6, 3.5, 3.1, '#ffd047');
  p.ellipse(17.2, 8.0, 1.8, 1.6, '#fff7cc');
  // Lower wings
  p.ellipse(8.2, 15.0, 3.4, 3.0, '#c76418');
  p.ellipse(8.2, 14.6, 2.3, 2.0, '#f5ba3b');
  p.ellipse(15.8, 15.0, 3.4, 3.0, '#c76418');
  p.ellipse(15.8, 14.6, 2.3, 2.0, '#f5ba3b');
  // Body & antennae
  p.rect(11, 7, 2, 10, '#4a2a14');
  p.line(11, 7, 9, 4, '#4a2a14');
  p.line(12, 7, 14, 4, '#4a2a14');
  p.outline(INK);
  return p.canvas;
}

export function bakeSheepdog(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Fluffy white-and-brown farm sheepdog sitting alertly
  p.ellipse(12, 16, 5.2, 4.2, '#e8dfd1');
  p.ellipse(11.5, 15.2, 4.2, 3.2, '#fbf7f0');
  // Head & floppy warm brown ears
  p.ellipse(12, 9.5, 4.2, 3.6, '#fbf7f0');
  p.ellipse(7.8, 9.8, 1.8, 2.8, '#8a5532');
  p.ellipse(16.2, 9.8, 1.8, 2.8, '#8a5532');
  // Cute red bandanna!
  p.rect(9, 13, 6, 2, '#d14338');
  p.rect(10, 15, 4, 1, '#a82c24');
  // Eyes & nose
  p.px(10, 9, '#2b180d');
  p.px(14, 9, '#2b180d');
  p.rect(11, 10, 2, 1, '#3b2416');
  // Paws & wagging tail
  p.ellipse(9.5, 19.5, 1.6, 1.2, '#d6cbb8');
  p.ellipse(14.5, 19.5, 1.6, 1.2, '#d6cbb8');
  p.ellipse(17.5, 15.5, 2.0, 1.5, '#8a5532');
  p.outline(INK);
  return p.canvas;
}

export function bakeMillFox(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Cozy sitting orange-russet fox with fluffy white-tipped tail
  p.ellipse(16.8, 16.5, 4.2, 2.8, '#d96b27');
  p.ellipse(18.5, 16.0, 2.2, 1.8, '#fff7e8');
  p.ellipse(11.5, 16.2, 4.4, 4.0, '#d96b27');
  p.ellipse(11.2, 16.8, 2.6, 2.8, '#fff5e0');
  // Pointed fox head & ears
  p.ellipse(11.5, 10.2, 4.2, 3.4, '#e87a2e');
  p.rect(8, 6, 2, 3, '#c7571a');
  p.px(8, 6, '#3a2214');
  p.rect(13, 6, 2, 3, '#c7571a');
  p.px(14, 6, '#3a2214');
  // White cheeks & cute nose
  p.rect(8, 11, 2, 2, '#fff5e0');
  p.rect(13, 11, 2, 2, '#fff5e0');
  p.px(10, 10, '#24140b');
  p.px(13, 10, '#24140b');
  p.px(11, 12, '#24140b');
  p.outline(INK);
  return p.canvas;
}

export function bakeNightOwl(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Wise violet-indigo celestial owl with golden eyes
  p.ellipse(12, 14.5, 5.2, 5.6, '#56437d');
  p.ellipse(12, 15.8, 3.4, 3.8, '#c8bddb');
  p.rect(10, 15, 1, 1, '#6f5c96');
  p.rect(13, 15, 1, 1, '#6f5c96');
  p.rect(11, 17, 2, 1, '#6f5c96');
  // Ear tufts & facial disc
  p.rect(7, 6, 2, 3, '#423263');
  p.rect(15, 6, 2, 3, '#423263');
  p.ellipse(10, 10.2, 2.2, 2.1, '#ebe4f5');
  p.ellipse(14, 10.2, 2.2, 2.1, '#ebe4f5');
  // Glowing golden eyes + beak
  p.px(10, 10, '#f5c23b');
  p.px(14, 10, '#f5c23b');
  p.px(12, 11, '#e8982c');
  p.px(12, 12, '#c4751b');
  // Tiny talons
  p.rect(9, 20, 2, 1, '#d99626');
  p.rect(13, 20, 2, 1, '#d99626');
  p.outline('#1c162b');
  return p.canvas;
}
