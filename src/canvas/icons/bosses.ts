/** Boss head icons. */
import { PixelPainter } from '../pixelPainter';

export function drawBossIcon(): string {
  const p = new PixelPainter(24);
  // Fierce cute Marmot head silhouette with amber crest
  p.ellipse(7.5, 7, 2.2, 2.2, '#8f5527');
  p.ellipse(16.5, 7, 2.2, 2.2, '#8f5527');
  p.ellipse(12, 12.5, 6.2, 5.4, '#b87235');
  p.ellipse(8.8, 14.2, 2.3, 1.8, '#edd09a');
  p.ellipse(15.2, 14.2, 2.3, 1.8, '#edd09a');
  p.ellipse(12, 8.8, 1.6, 2, '#ffb72b');
  p.px(12, 8, '#fff7ba');
  p.rect(8, 11, 2, 2, '#1f1008');
  p.px(8, 11, '#ffffff');
  p.rect(14, 11, 2, 2, '#1f1008');
  p.px(14, 11, '#ffffff');
  p.rect(11, 13, 2, 2, '#3d1d10');
  p.rect(10, 15, 1, 2, '#ffffff');
  p.rect(13, 15, 1, 2, '#ffffff');
  p.px(4, 17, '#ff5947');
  p.px(19, 17, '#ff5947');
  p.outline('#291307');
  return p.toDataUrl();
}

export function drawGoldenCrowIcon(): string {
  const p = new PixelPainter(24);
  // Golden 3-point crown
  p.rect(8, 5, 7, 2, '#d98f18');
  p.px(8, 4, '#ffe270');
  p.px(11, 3, '#fff5b8');
  p.px(14, 4, '#ffe270');
  // Sleek indigo raven head & chest
  p.ellipse(11.5, 12.5, 5.8, 5.8, '#22213b');
  p.ellipse(11.2, 11.8, 4.4, 4.2, '#3b3c6b');
  // Glowing golden eye
  p.rect(12, 10, 2, 2, '#ffbe2e');
  p.px(12, 10, '#fffbe0');
  // Curved golden beak
  p.rect(16, 11, 5, 2, '#f2ad24');
  p.rect(17, 11, 4, 1, '#ffe885');
  p.px(20, 13, '#c97b12');
  // Gold breast glint
  p.ellipse(11.5, 16.5, 2.6, 1.8, '#ffe066');
  p.outline('#141124');
  return p.toDataUrl();
}

export function drawCopperFoxIcon(): string {
  const p = new PixelPainter(24);
  // Pointed copper fox ears
  p.rect(5, 4, 3, 5, '#b84e1b');
  p.px(5, 4, '#361a0e');
  p.rect(16, 4, 3, 5, '#b84e1b');
  p.px(18, 4, '#361a0e');
  // Sly russet-copper head + cream cheeks
  p.ellipse(12, 12.5, 6.8, 5.6, '#c75a22');
  p.ellipse(12, 11.8, 5.6, 4.4, '#eb7d34');
  p.ellipse(7.5, 14.2, 2.6, 2.0, '#fff2d6');
  p.ellipse(16.5, 14.2, 2.6, 2.0, '#fff2d6');
  p.ellipse(12, 15.6, 2.6, 1.8, '#fff2d6');
  // Emerald eyes + dark nose
  p.rect(8, 11, 2, 2, '#4ee075');
  p.px(8, 11, '#e3ffe8');
  p.rect(14, 11, 2, 2, '#4ee075');
  p.px(14, 11, '#e3ffe8');
  p.rect(11, 15, 2, 2, '#24120a');
  p.outline('#261108');
  return p.toDataUrl();
}

export function drawGranaryRatKingIcon(): string {
  const p = new PixelPainter(24);
  // Ears
  p.ellipse(7, 9, 2.4, 2.4, '#665f6b');
  p.ellipse(7, 9, 1.2, 1.2, '#e09ba3');
  p.ellipse(17, 9, 2.4, 2.4, '#665f6b');
  p.ellipse(17, 9, 1.2, 1.2, '#e09ba3');
  // Head
  p.ellipse(12, 13.5, 5.8, 4.8, '#756e7a');
  p.ellipse(12, 13.0, 4.6, 3.8, '#918996');
  // Golden crown
  p.rect(8, 5, 8, 2, '#f5c23b');
  p.px(8, 4, '#fff2a6');
  p.px(12, 3, '#fff2a6');
  p.px(15, 4, '#fff2a6');
  p.px(12, 5, '#e83535');
  // Red glowing eyes + pink nose
  p.rect(9, 12, 2, 2, '#ff4d4d');
  p.px(9, 12, '#ffe680');
  p.rect(13, 12, 2, 2, '#ff4d4d');
  p.px(13, 12, '#ffe680');
  p.rect(11, 15, 2, 2, '#eb8c97');
  p.outline('#241b26');
  return p.toDataUrl();
}

export function drawBarnRamIcon(): string {
  const p = new PixelPainter(24);
  // Wool crown, curled horns on both sides, then a dark long face
  p.ellipse(12, 7, 5.5, 3.6, '#e2d3b8');
  p.ellipse(11.5, 6.2, 4.4, 2.6, '#fff6e2');
  for (const [x, inner] of [[5, 6], [19, 18]]) {
    p.ellipse(x, 11, 3.6, 4.2, '#8f6a35');
    p.ellipse(x, 10.6, 2.6, 3.2, '#d6a95a');
    p.ellipse(inner, 11.4, 1.2, 1.5, '#5b3d1a');
    p.px(x, 8, '#ffe6a8');
  }
  p.ellipse(12, 13.5, 4.2, 6.2, '#4a3a3a');
  p.ellipse(12, 12.8, 3.2, 5, '#665252');
  p.rect(9, 11, 2, 2, '#ffd35a');
  p.rect(13, 11, 2, 2, '#ffd35a');
  p.px(10, 12, '#1f1210');
  p.px(13, 12, '#1f1210');
  p.rect(11, 17, 2, 1, '#c98f86');
  p.outline('#21140f');
  return p.toDataUrl();
}

export function drawOrchardBoarIcon(): string {
  const p = new PixelPainter(24);
  // Fiery ember mane crest
  p.ellipse(11.5, 6.5, 4.5, 2.5, '#eb5c24');
  p.px(11, 5, '#ffe270');
  // Stocky boar head + ears
  p.ellipse(7, 8, 2.0, 2.2, '#5e2b1d');
  p.ellipse(17, 8, 2.0, 2.2, '#5e2b1d');
  p.ellipse(12, 13, 6.8, 6.0, '#6e3422');
  p.ellipse(12, 12.2, 5.5, 4.6, '#87432b');
  // Glowing amber eyes
  p.rect(8, 10, 2, 2, '#ffae2b');
  p.px(8, 10, '#fff7bd');
  p.rect(14, 10, 2, 2, '#ffae2b');
  p.px(14, 10, '#fff7bd');
  // Broad boar snout + curved ivory tusks
  p.ellipse(12, 15.5, 3.8, 2.6, '#c76c50');
  p.px(10, 15, '#38150d');
  p.px(13, 15, '#38150d');
  p.line(7, 17, 6, 13, '#fff8e0');
  p.line(17, 17, 18, 13, '#fff8e0');
  p.outline('#240e07');
  return p.toDataUrl();
}

export function drawBrambleHedgehogIcon(): string {
  const p = new PixelPainter(24);
  // Quill crown
  for (const [x, y] of [[3, 13], [4, 8], [7, 4], [11, 3], [15, 4], [19, 7]]) {
    p.line(11, 13, x, y, '#6b4550');
    p.px(x, y, '#f0dcc0');
  }
  p.ellipse(11, 12.5, 7, 6.4, '#4a2f38');
  p.ellipse(10.5, 11.5, 5.8, 5, '#6b4550');
  // Berry caught in the quills
  p.ellipse(7, 8, 1.6, 1.6, '#8a4fd6');
  p.px(6, 7, '#d9b8ff');
  // Sandy face with a pointed snout
  p.ellipse(13.5, 14.5, 5.2, 4.2, '#edcb9d');
  p.ellipse(18, 15.6, 2.4, 1.6, '#edcb9d');
  p.rect(19, 14, 2, 2, '#2b161a');
  p.rect(13, 13, 2, 2, '#1f0d10');
  p.px(13, 13, '#ffffff');
  p.outline('#241319');
  return p.toDataUrl();
}

export function drawPondToadIcon(): string {
  const p = new PixelPainter(24);
  p.ellipse(12, 14.5, 8.4, 5.8, '#4a9670');
  p.ellipse(12, 13, 6.8, 3.4, '#6fc08d');
  p.ellipse(12, 17.6, 5.6, 2.4, '#e3f3cd');
  for (const x of [6.5, 17.5]) {
    p.ellipse(x, 8.5, 3, 3, '#2f6b52');
    p.ellipse(x, 8.5, 2, 2, '#ffd35a');
    p.rect(Math.round(x - 1), 8, 2, 1, '#17352a');
  }
  p.line(7, 15, 16, 15, '#1f4a39');
  p.rect(16, 11, 2, 2, '#7ce8ff');
  p.outline('#12291f');
  return p.toDataUrl();
}

export function drawMerchantBadgerIcon(): string {
  const p = new PixelPainter(24);
  p.ellipse(6, 7, 2.2, 2.2, '#3a3b42');
  p.ellipse(18, 7, 2.2, 2.2, '#3a3b42');
  p.ellipse(12, 12.5, 7, 6, '#d8d6cf');
  p.ellipse(12, 11.8, 6, 5, '#f7f4ea');
  p.ellipse(8, 11.5, 1.9, 4.6, '#33343b');
  p.ellipse(16, 11.5, 1.9, 4.6, '#33343b');
  p.rect(7, 11, 2, 2, '#ffd859');
  p.rect(15, 11, 2, 2, '#ffd859');
  p.rect(11, 15, 3, 2, '#1f1a1f');
  // Gold coin
  p.ellipse(18, 18, 2.8, 2.8, '#c77f12');
  p.ellipse(17.8, 17.8, 1.8, 1.8, '#ffe066');
  p.outline('#1b181f');
  return p.toDataUrl();
}
