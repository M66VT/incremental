/** Head icons of the bosses met from the lantern path to the pond of stars. */
import { PixelPainter } from '../pixelPainter';

export function drawEmberSalamanderIcon(): string {
  const p = new PixelPainter(24);
  // Flame crest over a wide flat head
  p.ellipse(12, 6.5, 3.4, 3.4, '#ff8f1f');
  p.ellipse(12, 7, 1.8, 2.4, '#ffe27a');
  p.rect(12, 1, 1, 3, '#ff8f1f');
  p.px(8, 5, '#ff8f1f');
  p.px(16, 4, '#ff8f1f');
  p.ellipse(12, 13.5, 8.6, 5.6, '#a82c1a');
  p.ellipse(12, 12.8, 7.6, 4.6, '#d8461f');
  p.ellipse(6, 9.5, 2.6, 2.6, '#d8461f');
  p.ellipse(18, 9.5, 2.6, 2.6, '#d8461f');
  p.ellipse(12, 16.8, 6, 2, '#ffd777');
  for (const x of [5, 17]) {
    p.rect(x, 8, 2, 3, '#ffd83d');
    p.rect(x + 1, 9, 1, 2, '#26090c');
  }
  p.rect(6, 15, 12, 1, '#4a0f12');
  p.px(8, 16, '#ffffff');
  p.px(15, 16, '#ffffff');
  p.outline('#26090c');
  return p.toDataUrl();
}

export function drawSilkSpiderIcon(): string {
  const p = new PixelPainter(24);
  // Round body between arched legs
  for (const [kx, ky, fx, fy] of [[3, 5, 1, 13], [4, 11, 2, 19], [6, 15, 6, 21]]) {
    p.line(9, 11, kx, ky, '#8a5cb8');
    p.line(kx, ky, fx, fy, '#8a5cb8');
    p.line(14, 11, 23 - kx, ky, '#8a5cb8');
    p.line(23 - kx, ky, 23 - fx, fy, '#8a5cb8');
    p.px(kx, ky, '#f3dcff');
    p.px(23 - kx, ky, '#f3dcff');
  }
  p.ellipse(11.5, 6.5, 4.6, 4.4, '#a57bd0');
  p.line(9, 7, 11, 5, '#ffd763');
  p.line(14, 7, 12, 5, '#ffd763');
  p.ellipse(11.5, 13.5, 5, 4.4, '#6b4094');
  p.rect(8, 12, 3, 3, '#ff5f9e');
  p.rect(13, 12, 3, 3, '#ff5f9e');
  p.px(8, 12, '#ffffff');
  p.px(13, 12, '#ffffff');
  p.rect(10, 17, 1, 2, '#fff3d9');
  p.rect(13, 17, 1, 2, '#fff3d9');
  p.outline('#1d0d2b');
  return p.toDataUrl();
}

export function drawHourglassOwlIcon(): string {
  const p = new PixelPainter(24);
  // Ear tufts and clock-face eyes
  p.line(4, 3, 8, 7, '#5f7bb8');
  p.line(4, 4, 7, 8, '#3d5389');
  p.line(19, 3, 15, 7, '#5f7bb8');
  p.line(19, 4, 16, 8, '#3d5389');
  p.ellipse(11.5, 13, 8.4, 7.4, '#2f4274');
  p.ellipse(11.5, 11.6, 7.2, 5.6, '#4a6299');
  for (const x of [7.5, 15.5]) {
    p.ellipse(x, 12.5, 4, 4, '#f7efd8');
    p.ellipse(x, 12.5, 2.6, 2.6, '#ffc93d');
    p.rect(Math.floor(x), 11, 1, 2, '#1b2444');
    p.rect(Math.floor(x), 13, 2, 1, '#1b2444');
  }
  p.rect(11, 14, 2, 3, '#e8921f');
  p.px(11, 14, '#ffe08a');
  p.outline('#10162c');
  return p.toDataUrl();
}

export function drawGildedStagIcon(): string {
  const p = new PixelPainter(24);
  // Branching antlers over a slender head
  for (const s of [-1, 1]) {
    const x = (o: number) => 11.5 + s * o;
    p.line(x(1.5), 9, x(5.5), 7, '#ffe27a');
    p.line(x(5.5), 7, x(8.5), 2, '#ffe27a');
    p.line(x(5.5), 7, x(5.5), 2, '#e0a02e');
    p.line(x(6.5), 6, x(9.5), 6, '#e0a02e');
    p.px(x(8.5), 1, '#ffffff');
    p.ellipse(x(6), 11.5, 2.4, 1.2, '#c47a1c');
  }
  p.ellipse(11.5, 13, 4.4, 4.8, '#e0982a');
  p.ellipse(11.5, 12, 3.4, 3.4, '#f7bd4d');
  p.ellipse(11.5, 18, 3, 3.2, '#fff6df');
  p.rect(9, 13, 1, 2, '#2f1a10');
  p.rect(14, 13, 1, 2, '#2f1a10');
  p.rect(11, 10, 2, 2, '#fff9d6');
  p.rect(10, 19, 3, 2, '#3a1a10');
  p.outline('#331705');
  return p.toDataUrl();
}

export function drawStoneTortoiseIcon(): string {
  const p = new PixelPainter(24);
  // Mossy rock dome with a glowing crack
  p.rect(4, 17, 4, 4, '#7f8062');
  p.rect(12, 17, 4, 4, '#7f8062');
  p.ellipse(19, 14.5, 3.6, 3.4, '#a9aa82');
  p.rect(20, 13, 1, 2, '#1d1f1c');
  p.ellipse(10, 12.5, 8.4, 7, '#737988');
  p.ellipse(9.4, 11.4, 6.6, 5.2, '#9aa0ad');
  p.rect(1, 16, 18, 2, '#4d5160');
  p.ellipse(9.5, 6.5, 5.6, 2, '#6cb045');
  p.line(5, 11, 8, 14, '#f5a623');
  p.line(8, 14, 12, 13, '#f5a623');
  p.line(12, 13, 14, 9, '#f5a623');
  p.px(8, 14, '#fff6c2');
  p.outline('#1d1f1c');
  return p.toDataUrl();
}

export function drawMistWolfIcon(): string {
  const p = new PixelPainter(24);
  for (const s of [-1, 1]) {
    const x = (o: number) => 11.5 + s * o;
    for (let i = 0; i < 6; i++) p.line(x(3 + i * 0.4), 9, x(6.5), 2 + i, '#3d4870');
    p.line(x(5.5), 7, x(6.5), 5, '#d79ac4');
    p.line(x(5), 12, x(9.5), 14, '#a9bce2');
    p.line(x(5), 14, x(8.5), 17, '#a9bce2');
    p.line(x(5), 13, x(9.5), 15, '#5f70a1');
  }
  p.ellipse(11.5, 12.5, 7, 5.8, '#5f70a1');
  p.ellipse(11.5, 11.6, 5.8, 4.4, '#8ea3cf');
  p.rect(11, 6, 2, 6, '#4a5785');
  p.ellipse(11.5, 17, 3.6, 3.4, '#f2f7ff');
  p.rect(7, 11, 2, 2, '#7dfff0');
  p.rect(15, 11, 2, 2, '#7dfff0');
  p.line(6, 9, 9, 10, '#232b4a');
  p.line(17, 9, 14, 10, '#232b4a');
  p.rect(10, 15, 3, 2, '#1a1f38');
  p.rect(10, 18, 3, 1, '#1a1f38');
  p.outline('#141830');
  return p.toDataUrl();
}

export function drawHornetQueenIcon(): string {
  const p = new PixelPainter(24);
  // Crowned head with slanted red eyes
  p.line(6, 7, 3, 3, '#35131a');
  p.line(17, 7, 20, 3, '#35131a');
  p.rect(8, 5, 8, 2, '#ffd242');
  for (const x of [8, 11, 12, 15]) p.rect(x, 3, 1, 2, '#ffe27a');
  p.px(11, 6, '#ff3d5e');
  p.px(12, 6, '#ff3d5e');
  p.ellipse(11.5, 12, 7, 5.4, '#c4501a');
  p.ellipse(11.5, 11.4, 6, 4.4, '#f5852a');
  p.ellipse(11.5, 16.5, 3.6, 3, '#f5852a');
  for (let i = 0; i < 4; i++) {
    p.line(5 + i * 0.4, 9 + i, 9, 12 + i * 0.6, '#ff3d5e');
    p.line(18 - i * 0.4, 9 + i, 14, 12 + i * 0.6, '#ff3d5e');
  }
  p.px(6, 10, '#ffd0d8');
  p.px(17, 10, '#ffd0d8');
  p.line(8, 17, 10, 21, '#35131a');
  p.line(15, 17, 13, 21, '#35131a');
  p.outline('#260b10');
  return p.toDataUrl();
}

export function drawIronMoleIcon(): string {
  const p = new PixelPainter(24);
  // Drill helmet over a star nose
  p.rect(11, 1, 2, 2, '#ffd27a');
  p.rect(10, 3, 4, 2, '#c9862a');
  p.ellipse(11.5, 14, 7.2, 6.4, '#4b4468');
  p.ellipse(11.5, 13.6, 6, 5.2, '#6a6190');
  p.ellipse(11.5, 9, 7.4, 4.6, '#94a5b5');
  p.ellipse(9, 7.4, 2.6, 1.8, '#dbe6ee');
  p.rect(3, 10, 18, 2, '#46525f');
  p.rect(10, 7, 3, 3, '#7dfff0');
  p.px(10, 7, '#ffffff');
  p.rect(6, 13, 2, 2, '#7dfff0');
  p.rect(16, 13, 2, 2, '#7dfff0');
  p.rect(9, 15, 6, 2, '#ff8fa8');
  p.rect(11, 13, 2, 6, '#ff8fa8');
  p.rect(11, 15, 2, 2, '#ffe0e6');
  p.rect(10, 19, 1, 2, '#ffffff');
  p.rect(13, 19, 1, 2, '#ffffff');
  p.outline('#15111f');
  return p.toDataUrl();
}

export function drawCursedScarecrowIcon(): string {
  const p = new PixelPainter(24);
  p.ellipse(11.5, 14, 6.4, 6, '#a87a3e');
  p.ellipse(11.2, 13.4, 5.4, 5, '#dbb06a');
  // Crooked hat
  p.ellipse(12, 6, 4.6, 3.6, '#7a4c22');
  p.rect(12, 2, 6, 2, '#7a4c22');
  p.rect(17, 4, 3, 1, '#7a4c22');
  p.rect(7, 7, 10, 1, '#c23a34');
  p.ellipse(11.5, 9, 9.4, 1.6, '#95622e');
  for (const x of [7, 14]) {
    p.rect(x, 12, 3, 3, '#2a1530');
    p.rect(x + 1, 13, 2, 1, '#a4ff4a');
  }
  p.line(7, 17, 9, 18, '#2a1530');
  p.rect(9, 18, 6, 1, '#2a1530');
  p.line(15, 18, 17, 17, '#2a1530');
  p.rect(10, 17, 1, 3, '#2a1530');
  p.rect(13, 17, 1, 3, '#2a1530');
  p.outline('#1e0f16');
  return p.toDataUrl();
}

export function drawStormHeronIcon(): string {
  const p = new PixelPainter(24);
  // Crested profile and a lightning bolt
  for (let i = 0; i < 3; i++) p.line(2, 6 + i * 2, 10, 5 + i, '#2a3a6b');
  p.ellipse(9, 16, 3, 5, '#eef5ff');
  p.ellipse(10.5, 9, 4.6, 4, '#eef5ff');
  p.ellipse(10, 6.4, 4.4, 1.8, '#2a3a6b');
  p.rect(9, 8, 5, 2, '#2a3a6b');
  p.rect(11, 8, 2, 2, '#ffe03d');
  p.rect(14, 9, 8, 1, '#ffeaa3');
  p.rect(14, 10, 7, 1, '#f2a42a');
  p.rect(14, 11, 4, 1, '#d9861c');
  p.rect(17, 14, 3, 3, '#ffe03d');
  p.rect(15, 16, 4, 1, '#ffe03d');
  p.line(18, 17, 15, 21, '#ffe03d');
  p.line(17, 17, 15, 20, '#fff6b0');
  p.outline('#0f1730');
  return p.toDataUrl();
}

export function drawFrostBearIcon(): string {
  const p = new PixelPainter(24);
  p.ellipse(5.5, 8, 2.6, 2.6, '#6f94b8');
  p.ellipse(17.5, 8, 2.6, 2.6, '#6f94b8');
  p.ellipse(11.5, 14, 8, 6.6, '#9dbdd8');
  p.ellipse(11.3, 13.2, 7, 5.6, '#e2f1fa');
  // Crown of ice shards
  for (const [x, h] of [[7, 4], [9, 6], [11, 8], [12, 8], [14, 6], [16, 4]]) {
    p.rect(x, 10 - h, 1, h, '#7fd9ff');
    p.px(x, 10 - h, '#ffffff');
  }
  p.ellipse(11.5, 17, 4, 3, '#ffffff');
  p.rect(10, 15, 4, 2, '#24344f');
  p.rect(10, 18, 4, 1, '#4a1a34');
  p.rect(6, 12, 2, 2, '#1fa9e8');
  p.rect(16, 12, 2, 2, '#1fa9e8');
  p.line(5, 10, 8, 11, '#2c4668');
  p.line(18, 10, 15, 11, '#2c4668');
  p.outline('#1a2a44');
  return p.toDataUrl();
}

export function drawAmberDragonIcon(): string {
  const p = new PixelPainter(24);
  // Swept horns, long snout and a glowing eye
  for (const [x0, y0, x1, y1] of [[8, 7, 2, 3], [11, 6, 7, 1]]) {
    p.line(x0, y0, x1, y1, '#f3e3c0');
    p.line(x0, y0 + 1, x1, y1 + 1, '#c9a26b');
  }
  p.ellipse(5.5, 16.5, 3.8, 4.8, '#c4530f');
  p.ellipse(9, 10.5, 5.6, 4.8, '#c4530f');
  p.ellipse(15.5, 11.6, 5.8, 2.8, '#c4530f');
  p.ellipse(9.5, 8.6, 4, 2, '#f08a1f');
  p.rect(11, 9, 8, 1, '#f08a1f');
  p.rect(19, 6, 1, 3, '#f3e3c0');
  p.ellipse(7.5, 18, 2, 3.4, '#ffc53d');
  p.rect(10, 14, 11, 1, '#5a0f0a');
  p.rect(10, 15, 9, 1, '#ff9a1f');
  p.ellipse(13, 17, 5, 1.4, '#a03f0b');
  for (const x of [13, 16, 19]) p.rect(x, 14, 1, 2, '#ffffff');
  p.rect(9, 9, 3, 3, '#fff27a');
  p.rect(10, 10, 1, 2, '#2e0c05');
  p.line(8, 7, 12, 9, '#5a1a06');
  p.px(20, 11, '#2e0c05');
  p.outline('#2e0c05');
  return p.toDataUrl();
}
