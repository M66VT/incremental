/** Goods made after Bread and the Mill upgrades they pay for. */
import { PixelPainter } from '../pixelPainter';

export function drawCompoteIcon(): string {
  const p = new PixelPainter(24);
  // Glass jar of red compote under a cloth lid
  p.rect(7, 8, 10, 12, '#f2d9c4');
  p.rect(8, 10, 8, 9, '#c2331f');
  p.rect(8, 10, 8, 2, '#f06a45');
  p.rect(9, 13, 2, 4, '#ff9d78');
  p.rect(6, 5, 12, 3, '#f5b842');
  p.rect(8, 4, 8, 1, '#ffe89c');
  p.outline('#3d1008');
  return p.toDataUrl();
}

export function drawTartIcon(): string {
  const p = new PixelPainter(24);
  // Round red tart with a golden rim and lattice
  p.ellipse(12, 14, 8.6, 5.8, '#9e5316');
  p.ellipse(12, 12.6, 8.6, 5.4, '#e09a3a');
  p.ellipse(12, 12.4, 6.6, 3.8, '#cf3a24');
  p.line(8, 10, 14, 16, '#f7c552');
  p.line(16, 10, 10, 16, '#f7c552');
  p.line(6, 12, 18, 12, '#f7c552');
  p.outline('#381a06');
  return p.toDataUrl();
}

export function drawTurnoverIcon(): string {
  const p = new PixelPainter(24);
  // Golden half-moon pastry with a crimped edge, leaking red compote
  p.ellipse(12, 15, 9.0, 5.6, '#9e5316');
  p.ellipse(12, 13, 8.6, 6.4, '#e09a3a');
  p.ellipse(11, 11.5, 5.6, 3.6, '#f7c552');
  for (const x of [4, 8, 12, 16, 19]) p.rect(x, 17, 2, 2, '#ffe07a');
  p.line(9, 9, 11, 13, '#9e5316');
  p.line(13, 9, 15, 13, '#9e5316');
  p.rect(18, 14, 3, 3, '#d9402b');
  p.outline('#381a06');
  return p.toDataUrl();
}

export function drawJamIcon(): string {
  const p = new PixelPainter(24);
  // Squat jar of violet jam under a checked cloth
  p.ellipse(12, 15, 7.4, 6, '#e4d6f2');
  p.ellipse(12, 15.4, 6.4, 4.8, '#6a35a8');
  p.ellipse(11.4, 14.8, 5, 3.4, '#9252d9');
  p.rect(8, 13, 1, 4, '#e2c8ff');
  p.rect(10, 13, 6, 6, '#fff3d6');
  p.ellipse(12.5, 15.5, 1.6, 1.6, '#8a4fd6');
  p.rect(6, 6, 12, 3, '#7ce8ff');
  p.rect(5, 8, 14, 2, '#ffffff');
  p.rect(8, 5, 8, 1, '#d9f8ff');
  for (const x of [6, 10, 14, 18]) p.rect(x, 8, 1, 2, '#36b2e6');
  p.outline('#26103d');
  return p.toDataUrl();
}

export function drawSoupIcon(): string {
  const p = new PixelPainter(24);
  // Bowl of pumpkin soup with a lantern grin, steaming
  p.line(8, 6, 9, 3, '#fff0d6');
  p.line(14, 6, 15, 2, '#fff0d6');
  p.ellipse(12, 13, 9, 7.6, '#a63e10');
  p.ellipse(11.4, 13, 7.8, 6.4, '#e8741f');
  p.ellipse(12, 9.4, 9, 2.8, '#c4540f');
  p.ellipse(12, 9.2, 7.8, 2, '#ffb23e');
  p.rect(8, 9, 3, 1, '#ffe8a8');
  p.px(14, 9, '#6ca343');
  p.px(15, 10, '#6ca343');
  for (const x of [7, 14]) {
    p.rect(x, 13, 3, 2, '#ffe46b');
    p.px(x + 1, 12, '#ffe46b');
  }
  p.rect(8, 17, 8, 1, '#ffe46b');
  p.px(10, 18, '#ffe46b');
  p.px(13, 18, '#ffe46b');
  p.outline('#3d1406');
  return p.toDataUrl();
}

export function drawSyrupIcon(): string {
  const p = new PixelPainter(24);
  // Slender flask of moonlit syrup
  p.rect(10, 2, 4, 3, '#b0713a');
  p.rect(10, 5, 4, 5, '#c6d6ff');
  p.rect(9, 7, 6, 1, '#ffd763');
  p.ellipse(12, 15, 6.8, 6.2, '#c6d6ff');
  p.ellipse(12, 15.6, 5.8, 5, '#3a55b8');
  p.ellipse(11.4, 16, 4.6, 3.6, '#6d8cf0');
  // Crescent moon glowing inside
  p.ellipse(12.4, 15.4, 2.8, 2.8, '#fff6c2');
  p.ellipse(13.8, 14.6, 2.2, 2.2, '#3a55b8');
  p.rect(8, 12, 1, 3, '#ffffff');
  p.outline('#141b40');
  return p.toDataUrl();
}

export function drawMillSavingIcon(): string {
  const p = new PixelPainter(24);
  // Wheat ear beside a green "less" arrow
  p.line(8, 21, 8, 8, '#b87a1e');
  for (const y of [5, 8, 11, 14]) {
    p.rect(5, y, 3, 2, '#f2be42');
    p.rect(9, y, 3, 2, '#ffe07a');
  }
  p.rect(16, 5, 3, 9, '#4fae3c');
  p.rect(14, 14, 7, 2, '#4fae3c');
  p.rect(15, 16, 5, 1, '#4fae3c');
  p.rect(16, 17, 3, 2, '#8cf578');
  p.outline('#2b1c0a');
  return p.toDataUrl();
}

export function drawMillGrowthIcon(): string {
  const p = new PixelPainter(24);
  // Sprout on a mound of rich soil
  p.ellipse(12, 18, 8.4, 3.6, '#5a3318');
  p.ellipse(12, 17, 6.4, 2.2, '#8a5428');
  p.rect(11, 8, 2, 8, '#4fae3c');
  p.ellipse(8, 8, 3.4, 2.2, '#6fd052');
  p.ellipse(16, 6, 3.4, 2.2, '#8cf578');
  p.outline('#1f2a0e');
  return p.toDataUrl();
}

export function drawMillBeeIcon(): string {
  const p = new PixelPainter(24);
  // Bee striking two targets at once
  p.ellipse(8, 6, 3.0, 2.2, '#d9f8ff');
  p.ellipse(9, 11, 5.4, 4.0, '#f5b324');
  p.rect(7, 8, 2, 7, '#3b220c');
  p.rect(11, 8, 2, 7, '#3b220c');
  p.line(14, 12, 20, 9, '#fff7c2');
  p.line(13, 14, 19, 19, '#fff7c2');
  p.rect(19, 7, 3, 3, '#ff6a3a');
  p.rect(18, 18, 3, 3, '#ff6a3a');
  p.outline('#2b1707');
  return p.toDataUrl();
}

export function drawMillGiantIcon(): string {
  const p = new PixelPainter(24);
  // Oversized apple wearing a crown
  p.ellipse(12, 15, 7.6, 6.2, '#c2331f');
  p.ellipse(11, 14, 5.6, 4.4, '#ef5a3a');
  p.rect(8, 12, 2, 3, '#ffc0a0');
  p.rect(7, 6, 10, 3, '#f5b842');
  p.rect(7, 3, 2, 3, '#ffe07a');
  p.rect(11, 2, 2, 4, '#ffe07a');
  p.rect(15, 3, 2, 3, '#ffe07a');
  p.outline('#3d1008');
  return p.toDataUrl();
}

export function drawMillOfflineIcon(): string {
  const p = new PixelPainter(24);
  // Food basket under a full moon
  p.ellipse(17, 6, 4.0, 4.0, '#ffe89c');
  p.ellipse(9, 11, 4.0, 2.6, '#d98424');
  p.rect(4, 12, 14, 8, '#a8692c');
  p.rect(4, 12, 14, 2, '#d99a4e');
  p.rect(4, 16, 14, 1, '#7a4618');
  p.outline('#26160a');
  return p.toDataUrl();
}

export function drawMillVatIcon(): string {
  const p = new PixelPainter(24);
  // Wide copper vat, full to the brim, on short feet
  p.rect(6, 19, 3, 3, '#5a3216');
  p.rect(15, 19, 3, 3, '#5a3216');
  p.ellipse(12, 14, 9, 7, '#a8562c');
  p.ellipse(11, 13.4, 7, 5.4, '#d97e42');
  p.ellipse(12, 8, 9.4, 3.2, '#f0a566');
  p.ellipse(12, 8, 7.4, 2, '#f7d76a');
  p.rect(8, 7, 3, 1, '#fff5c2');
  p.rect(5, 12, 2, 4, '#f7c08e');
  p.outline('#2e1408');
  return p.toDataUrl();
}

export function drawMillItemsIcon(): string {
  const p = new PixelPainter(24);
  // Sealed blue preserve jar with a clock face
  p.rect(6, 7, 12, 13, '#6fb7d9');
  p.rect(7, 4, 10, 3, '#c79f61');
  p.ellipse(12, 14, 4.2, 4.2, '#fff7dc');
  p.rect(11, 11, 2, 4, '#7a3c06');
  p.rect(12, 14, 3, 1, '#7a3c06');
  p.outline('#13303f');
  return p.toDataUrl();
}

export function drawMillDoubleIcon(): string {
  const p = new PixelPainter(24);
  // Two stacked loaves
  p.ellipse(9, 15.5, 6.0, 4.2, '#9e5316');
  p.ellipse(9, 14.5, 5.4, 3.4, '#e09a3a');
  p.ellipse(15, 9.5, 6.0, 4.2, '#9e5316');
  p.ellipse(15, 8.5, 5.4, 3.4, '#f7c552');
  p.line(13, 7, 15, 9, '#fff0b0');
  p.line(16, 7, 18, 9, '#fff0b0');
  p.outline('#381a06');
  return p.toDataUrl();
}

export function drawMillAmberIcon(): string {
  const p = new PixelPainter(24);
  // Amber drop served on a silver platter
  p.ellipse(12, 19, 9.0, 2.4, '#b8bcc4');
  p.rect(5, 18, 14, 1, '#eef1f5');
  p.ellipse(12, 12, 5.0, 5.0, '#d97a12');
  p.ellipse(12, 11.5, 3.6, 3.8, '#ffb52e');
  p.rect(11, 4, 2, 4, '#ffb52e');
  p.rect(10, 9, 2, 3, '#fff0b0');
  p.outline('#3b1f06');
  return p.toDataUrl();
}
