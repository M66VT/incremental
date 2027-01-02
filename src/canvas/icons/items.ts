/** Icons for Satchel items, Mill goods and upgrades, the bee and the dew vial. */
import { PixelPainter } from '../pixelPainter';

export function drawButterflyIcon(): string {
  const p = new PixelPainter(24);
  p.ellipse(6.5, 8.5, 4.2, 4.2, '#5cd9ff');
  p.ellipse(16.5, 8.5, 4.2, 4.2, '#5cd9ff');
  p.ellipse(6.5, 8, 2.4, 2.4, '#c8f6ff');
  p.ellipse(16.5, 8, 2.4, 2.4, '#c8f6ff');
  p.ellipse(8, 15.5, 3, 3, '#ffe680');
  p.ellipse(15, 15.5, 3, 3, '#ffe680');
  p.rect(11, 7, 2, 11, '#4a2a14');
  p.line(10, 6, 8, 3, '#4a2a14');
  p.line(13, 6, 15, 3, '#4a2a14');
  p.outline();
  return p.toDataUrl();
}

/** Graduations that the vial has room for. */
const MAX_TICKS = 10;

export function drawDewVialSprite(
  fillSteps: number,
  maxSteps: number,
  ready: boolean,
  unlocked: boolean,
  maxCharges: number,
): string {
  // Crisp 24x44 pixel-art vertical brass-and-glass cylinder (inspired by Obelisk Miner tubes)
  const p = new PixelPainter(24, 44);
  const topY = 12;
  const botY = 39;
  const innerH = botY - topY - 2; // 25px liquid chamber

  // Dark glass cylinder backdrop
  p.rect(6, topY, 12, botY - topY, unlocked ? '#102230' : '#1b1614');
  p.rect(7, topY, 10, botY - topY, unlocked ? '#152d40' : '#241e1b');
  // Subtle inner glass vertical shading
  p.rect(6, topY, 1, botY - topY, '#09141d');
  p.rect(17, topY, 1, botY - topY, '#0c1a26');

  // Bottom oval brass base
  p.ellipse(12, botY, 6.8, 2.6, '#7a4912');
  p.ellipse(12, botY - 0.6, 6.2, 2.1, '#d9962b');
  p.ellipse(12, botY - 1.1, 4.8, 1.3, '#ffe285');

  // Glowing 3D cylindrical liquid column rising bottom-to-top
  if (unlocked && fillSteps > 0) {
    const pxH = Math.max(2, Math.round((fillSteps / maxSteps) * innerH));
    const liqTop = botY - 2 - pxH;
    const baseFill = ready ? '#1fb8e8' : '#158ec2';
    const midFill = ready ? '#52e8ff' : '#2bc4eb';
    const shineFill = ready ? '#c9fcff' : '#85f0ff';
    const capFill = ready ? '#e8feff' : '#aef7ff';

    p.rect(7, liqTop, 10, pxH + 1, baseFill);
    p.rect(8, liqTop, 7, pxH + 1, midFill);
    p.rect(8, liqTop, 2, pxH, shineFill);
    // 3D oval liquid meniscus surface!
    p.ellipse(12, liqTop, 4.9, 1.8, capFill);
    p.px(9, liqTop, '#ffffff');
    p.px(10, liqTop, '#ffffff');
  }

  // Capacity graduation ticks when upgraded beyond x1
  if (unlocked && maxCharges > 1) {
    const step = Math.ceil(maxCharges / MAX_TICKS); // Too many would fill the glass
    for (let i = step; i < maxCharges; i += step) {
      const ty = Math.round(botY - 2 - (i / maxCharges) * innerH);
      p.rect(7, ty, 3, 1, '#09141d');
      p.rect(14, ty, 3, 1, '#09141d');
    }
  }

  // Crisp glass specular streak along left side of tube
  p.rect(8, topY + 2, 1, botY - topY - 5, 'rgba(255,255,255,0.42)');
  p.rect(9, topY + 3, 1, botY - topY - 7, 'rgba(255,255,255,0.18)');

  // Top oval brass collar
  p.ellipse(12, topY, 6.8, 2.6, '#7a4912');
  p.ellipse(12, topY - 0.5, 6.2, 2.0, '#d9962b');
  p.ellipse(12, topY - 0.9, 4.8, 1.3, '#ffe68c');
  p.ellipse(12, topY - 0.6, 3.6, 0.9, '#1b2c38');

  // Perched Pearl of Dew gem crowned on top of the brass collar!
  const gemDark = unlocked ? '#1378a6' : '#4a433d';
  const gemMid = unlocked ? '#2ec4eb' : '#6e655d';
  const gemHi = unlocked ? '#9ef4ff' : '#968b80';
  p.ellipse(12, 7.5, 4.2, 4.4, gemDark);
  p.ellipse(12, 7.0, 3.3, 3.6, gemMid);
  p.ellipse(10.8, 6.0, 1.5, 1.9, gemHi);
  if (unlocked) {
    p.px(10, 5, '#ffffff');
    p.px(11, 5, '#ffffff');
    if (ready) {
      p.px(5, 4, '#fff6a8');
      p.px(18, 5, '#fff6a8');
      p.px(12, 1, '#ffffff');
    }
  }

  p.outline('#1c1008');
  return p.toDataUrl();
}

export function drawWideScytheIcon(): string {
  const p = new PixelPainter(24);
  // Expanding golden range halo rings around a gleaming wide scythe blade!
  p.ellipse(12, 12, 8.6, 8.6, '#d98e16');
  p.ellipse(12, 12, 6.8, 6.8, '#2b180c');
  p.ellipse(12, 12, 5.2, 5.2, '#f5c23b');
  p.ellipse(12, 12, 3.6, 3.6, '#1f1209');
  // Diagonal scythe handle + glowing wide crescent blade
  p.line(6, 19, 16, 7, '#a86932');
  p.ellipse(12, 7.5, 6.5, 2.5, '#ffe066');
  p.ellipse(11.5, 6.8, 5.0, 1.4, '#ffffff');
  // Cardinal range expansion sparks
  p.px(12, 2, '#fff5b8');
  p.px(21, 12, '#fff5b8');
  p.px(3, 12, '#fff5b8');
  p.px(12, 21, '#fff5b8');
  p.outline('#291306');
  return p.toDataUrl();
}

export function drawSunHourglassIcon(): string {
  const p = new PixelPainter(24);
  // Wooden/gold hourglass caps
  p.rect(6, 3, 12, 2, '#d98f2b');
  p.rect(7, 3, 10, 1, '#ffe484');
  p.rect(6, 19, 12, 2, '#d98f2b');
  p.rect(7, 19, 10, 1, '#ffe484');
  // Glass bulbs
  p.rect(7, 5, 10, 4, '#d9f5ff');
  p.rect(9, 9, 6, 2, '#b3ebff');
  p.rect(10, 11, 4, 2, '#8cdbff');
  p.rect(9, 13, 6, 2, '#b3ebff');
  p.rect(7, 15, 10, 4, '#d9f5ff');
  // Radiant golden solar sand (top cone, stream, bottom mound)
  p.rect(8, 6, 8, 2, '#f5b82e');
  p.rect(10, 8, 4, 1, '#ffe478');
  p.rect(11, 10, 2, 5, '#ffe478');
  p.rect(8, 16, 8, 3, '#f0a624');
  p.rect(10, 15, 4, 1, '#fff2ad');
  // Sun sparkles
  p.px(4, 11, '#fff3a8');
  p.px(19, 11, '#fff3a8');
  p.outline('#3b2208');
  return p.toDataUrl();
}

export function drawGiantDewIcon(): string {
  const p = new PixelPainter(24);
  // Emerald-gold glowing abundance vial / droplet
  p.ellipse(12, 14.5, 6.2, 6.0, '#2aa84a');
  p.ellipse(12, 14.0, 4.8, 4.6, '#5be06a');
  p.rect(10, 6, 4, 4, '#5be06a');
  p.rect(11, 4, 2, 2, '#b8ff9e');
  // Bright highlight + golden giant star
  p.rect(9, 11, 2, 3, '#e3ffd4');
  p.px(15, 8, '#ffe66b');
  p.px(17, 10, '#fff5b8');
  p.px(6, 9, '#ffe66b');
  p.outline('#123819');
  return p.toDataUrl();
}

export function drawRoyalNectarIcon(): string {
  const p = new PixelPainter(24);
  // Honey pot with royal amber nectar & tiny crown shimmer
  p.rect(8, 5, 8, 2, '#f5c242');
  p.px(8, 4, '#fff2a6');
  p.px(12, 4, '#fff2a6');
  p.px(15, 4, '#fff2a6');
  p.ellipse(12, 14.5, 6.5, 5.8, '#c96f16');
  p.ellipse(12, 14.0, 5.2, 4.4, '#f2a422');
  // Dripping golden nectar rim
  p.rect(7, 8, 10, 3, '#ffd242');
  p.rect(9, 11, 2, 3, '#ffe885');
  p.rect(14, 11, 2, 2, '#ffe885');
  p.px(10, 14, '#fff7c7');
  p.outline('#3d1c05');
  return p.toDataUrl();
}

export function drawFlourIcon(): string {
  const p = new PixelPainter(24);
  // Plump burlap flour sack tied at top with wheat emblem
  p.rect(9, 4, 6, 3, '#c79f61');
  p.rect(8, 7, 8, 2, '#8f521e'); // tie cord
  p.ellipse(12, 15, 6.5, 6.0, '#d9b578');
  p.ellipse(12, 14.5, 5.2, 4.8, '#f5dfb0');
  // Bright white-gold flour puff on front
  p.ellipse(12, 14.5, 2.6, 2.4, '#fff9e6');
  p.px(11, 13, '#ffffff');
  p.outline('#3b220c');
  return p.toDataUrl();
}

export function drawBreadIcon(): string {
  const p = new PixelPainter(24);
  // Warm golden artisan loaf with diagonal crust scores
  p.ellipse(12, 14.5, 7.6, 5.0, '#9e5316');
  p.ellipse(12, 13.5, 7.2, 4.6, '#d98424');
  p.ellipse(12, 12.6, 5.8, 3.2, '#f5b842');
  // Diagonal bakery score slashes
  p.line(8, 11, 10, 14, '#ffe89c');
  p.line(12, 10, 14, 14, '#ffe89c');
  p.line(15, 11, 17, 13, '#ffe89c');
  p.outline('#381a06');
  return p.toDataUrl();
}

export function drawMillCritIcon(): string {
  const p = new PixelPainter(24);
  // Starburst critical strike spark with gleaming blade flash
  p.ellipse(12, 12, 6.2, 6.2, '#d94816');
  p.ellipse(12, 12, 4.4, 4.4, '#ff9d24');
  p.line(12, 3, 12, 21, '#ffe45e');
  p.line(3, 12, 21, 12, '#ffe45e');
  p.line(6, 6, 18, 18, '#fff7c2');
  p.line(18, 6, 6, 18, '#fff7c2');
  p.rect(11, 11, 2, 2, '#ffffff');
  p.outline('#3d1204');
  return p.toDataUrl();
}

export function drawMillCritDmgIcon(): string {
  const p = new PixelPainter(24);
  // Fiery golden double-chevron crit power emblem
  p.ellipse(12, 13, 7.2, 6.5, '#b83214');
  p.ellipse(12, 12.5, 5.6, 5.0, '#f27c1b');
  p.line(7, 15, 12, 9, '#ffe870');
  p.line(12, 9, 17, 15, '#ffe870');
  p.line(8, 11, 12, 6, '#fff8c9');
  p.line(12, 6, 16, 11, '#fff8c9');
  p.outline('#380f04');
  return p.toDataUrl();
}

export function drawMillSpeedIcon(): string {
  const p = new PixelPainter(24);
  // Spinning carved millstone with motion arcs
  p.ellipse(12, 12, 7.0, 7.0, '#8f8578');
  p.ellipse(12, 12, 5.6, 5.6, '#bfb4a4');
  p.line(7, 12, 17, 12, '#756b5e');
  p.line(12, 7, 12, 17, '#756b5e');
  p.ellipse(12, 12, 2.2, 2.2, '#4a3d31');
  p.px(12, 12, '#ffe478');
  // Speed swoosh sparks
  p.px(4, 6, '#ffe478');
  p.px(6, 4, '#fff5b8');
  p.px(19, 18, '#ffe478');
  p.outline('#29221c');
  return p.toDataUrl();
}

export function drawWatererBeeIcon(): string {
  const p = new PixelPainter(24);
  // Sky-blue translucent wings
  p.ellipse(9, 8, 3.2, 2.4, '#d9f8ff');
  p.ellipse(15, 8, 3.2, 2.4, '#d9f8ff');
  // Dew-blue & amber striped bee body
  p.ellipse(12, 14, 6.0, 4.4, '#36b2e6');
  p.rect(9, 10, 2, 8, '#1b4766');
  p.rect(13, 10, 2, 8, '#1b4766');
  p.px(16, 13, '#ffffff');
  // Tiny water drop beneath
  p.rect(11, 19, 2, 2, '#7ce8ff');
  p.outline('#12293b');
  return p.toDataUrl();
}

export function drawBeeDamageIcon(): string {
  const p = new PixelPainter(24);
  // Honeybee charging with a long red stinger
  p.ellipse(8, 6, 3.2, 2.4, '#d9f2ff');
  p.ellipse(9, 12, 5.8, 4.4, '#ffd859');
  p.rect(7, 8, 2, 8, '#3b2414');
  p.rect(11, 8, 2, 8, '#3b2414');
  p.line(15, 13, 21, 17, '#ff6a3a');
  p.line(15, 14, 20, 18, '#d92f1a');
  p.outline('#2a170f');
  return p.toDataUrl();
}

export function drawBeeSpeedIcon(): string {
  const p = new PixelPainter(24);
  // Honeybee leaving speed lines behind
  p.ellipse(15, 7, 3.2, 2.4, '#d9f2ff');
  p.ellipse(15, 13, 5.8, 4.4, '#ffd859');
  p.rect(13, 9, 2, 8, '#3b2414');
  p.rect(17, 9, 2, 8, '#3b2414');
  p.rect(2, 9, 6, 1, '#7ce8ff');
  p.rect(1, 13, 7, 1, '#7ce8ff');
  p.rect(3, 17, 6, 1, '#7ce8ff');
  p.outline('#2a170f');
  return p.toDataUrl();
}

export function drawWatererSpeedIcon(): string {
  const p = new PixelPainter(24);
  // Waterer bee leaving speed lines behind
  p.ellipse(15, 7, 3.2, 2.4, '#d9f2ff');
  p.ellipse(15, 13, 5.8, 4.4, '#4cc4f2');
  p.rect(13, 9, 2, 8, '#1b4766');
  p.rect(17, 9, 2, 8, '#1b4766');
  p.rect(2, 9, 6, 1, '#d9f8ff');
  p.rect(1, 13, 7, 1, '#d9f8ff');
  p.rect(3, 17, 6, 1, '#d9f8ff');
  p.outline('#12293b');
  return p.toDataUrl();
}

export function drawWatererPowerIcon(): string {
  const p = new PixelPainter(24);
  // Waterer bee above a large drop
  p.ellipse(8, 5, 3, 2.2, '#d9f8ff');
  p.ellipse(9, 9, 5, 3.6, '#4cc4f2');
  p.rect(7, 6, 2, 7, '#1b4766');
  p.rect(11, 6, 2, 7, '#1b4766');
  p.ellipse(16.5, 17, 3.4, 3.6, '#36b2e6');
  p.rect(16, 11, 1, 3, '#36b2e6');
  p.ellipse(15.8, 16.4, 1.4, 1.6, '#c9f4ff');
  p.outline('#12293b');
  return p.toDataUrl();
}
