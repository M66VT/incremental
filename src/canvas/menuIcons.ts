import type {
  ActiveItemId,
  BeeId,
  BossId,
  MenuIconId,
  MillGoodId,
  MillUpgradeId,
  PrestigeUpgradeId,
  ShopUpgradeId,
  UpgradeId,
} from '../engine/types';
import { PixelPainter } from './pixelPainter';

function drawBenchIcon(): string {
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

function drawBossIcon(): string {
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

function drawAmberCrystalIcon(): string {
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

function drawDockMenuIcon(): string {
  const p = new PixelPainter(24);
  // Warm brass farm compass / emblem
  p.ellipse(12, 12, 7.5, 7.5, '#b8711b');
  p.ellipse(12, 12, 6.2, 6.2, '#f5c049');
  p.ellipse(12, 12, 4.8, 4.8, '#3b2412');
  // Compass needle (crimson north, cream south)
  p.line(12, 7, 15, 11, '#ff5c47');
  p.line(12, 7, 9, 11, '#ff5c47');
  p.rect(11, 8, 2, 4, '#ff7359');
  p.rect(11, 12, 2, 4, '#f5e2ba');
  p.rect(11, 11, 2, 2, '#ffe680');
  p.px(12, 5, '#fff5c2');
  p.outline('#291306');
  return p.toDataUrl();
}

function drawDockFarmIcon(): string {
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

function drawSettingsIcon(): string {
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

function drawUpArrow(p: PixelPainter, x: number, y: number, fill: string, light: string): void {
  p.rect(x + 1, y, 2, 1, light);
  p.rect(x, y + 1, 4, 2, fill);
  p.rect(x + 1, y + 3, 2, 3, fill);
  p.px(x + 1, y + 1, light);
}

function drawScytheDamageIcon(): string {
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

function drawExtraPlotIcon(): string {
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

function drawWaterPowerIcon(): string {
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

function drawHarvestYieldIcon(): string {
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

function drawBladeTemperIcon(): string {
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

function drawOrchardHarvestIcon(): string {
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

function drawGoldCoinIcon(): string {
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

function drawMarketIcon(): string {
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

function drawGoldenCrowIcon(): string {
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

function drawWaterSplashIcon(): string {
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

function drawPrestigeWaterIcon(): string {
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

function drawPrestigeDamageIcon(): string {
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

function drawGiantCropIcon(): string {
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

function drawPrestigeXpIcon(): string {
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

function drawPearlIcon(): string {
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

function drawShopDamageIcon(): string {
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

function drawShopWaterIcon(): string {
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

function drawShopCapacityIcon(): string {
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

function drawShopBeeIcon(): string {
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

function drawShopStallIcon(): string {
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

function drawDewVialSprite(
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
    for (let i = 1; i < maxCharges; i++) {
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

function drawCopperFoxIcon(): string {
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

function drawWideScytheIcon(): string {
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

function drawMillHubIcon(): string {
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

function drawGranaryRatKingIcon(): string {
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

function drawFlourIcon(): string {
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

function drawBreadIcon(): string {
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

function drawMillCritIcon(): string {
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

function drawMillCritDmgIcon(): string {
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

function drawMillSpeedIcon(): string {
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

function drawHiveHubIcon(): string {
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

function drawWatererBeeIcon(): string {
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

function drawStatsIcon(): string {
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

const HUB_DRAWERS: Record<MenuIconId, () => string> = {
  bench: drawBenchIcon,
  prestige: drawAmberCrystalIcon,
  shop: drawShopStallIcon,
  hive: drawHiveHubIcon,
  market: drawMarketIcon,
  mill: drawMillHubIcon,
  stats: drawStatsIcon,
  settings: drawSettingsIcon,
};

const UPGRADE_DRAWERS: Record<UpgradeId, () => string> = {
  scythe_damage: drawScytheDamageIcon,
  water_power: drawWaterPowerIcon,
  harvest_yield: drawHarvestYieldIcon,
  giant_chance: drawGiantCropIcon,
  water_splash: drawWaterSplashIcon,
  blade_temper: drawBladeTemperIcon,
  orchard_harvest: drawOrchardHarvestIcon,
};

function drawPrestigeComboIcon(): string {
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

const PRESTIGE_UPGRADE_DRAWERS: Record<PrestigeUpgradeId, () => string> = {
  extra_plot: drawExtraPlotIcon,
  prestige_combo: drawPrestigeComboIcon,
  prestige_damage: drawPrestigeDamageIcon,
  prestige_water: drawPrestigeWaterIcon,
  prestige_xp: drawPrestigeXpIcon,
  prestige_giant: drawGiantCropIcon,
  prestige_splash: drawWaterSplashIcon,
};

const SHOP_UPGRADE_DRAWERS: Record<ShopUpgradeId, () => string> = {
  shop_damage: drawShopDamageIcon,
  shop_water: drawShopWaterIcon,
  shop_capacity: drawShopCapacityIcon,
};

const BEE_DRAWERS: Record<BeeId, () => string> = {
  reaper: drawShopBeeIcon,
  waterer: drawWatererBeeIcon,
};

function drawOrchardBoarIcon(): string {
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

const BOSS_ICON_DRAWERS: Record<BossId, () => string> = {
  amber_marmot: drawBossIcon,
  orchard_boar: drawOrchardBoarIcon,
  copper_fox: drawCopperFoxIcon,
  golden_crow: drawGoldenCrowIcon,
  granary_rat_king: drawGranaryRatKingIcon,
};

const MILL_GOOD_DRAWERS: Record<MillGoodId, () => string> = {
  flour: drawFlourIcon,
  bread: drawBreadIcon,
};

const MILL_UPGRADE_DRAWERS: Record<MillUpgradeId, () => string> = {
  mill_crit: drawMillCritIcon,
  mill_crit_dmg: drawMillCritDmgIcon,
  mill_speed: drawMillSpeedIcon,
};

function drawSunHourglassIcon(): string {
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

function drawGiantDewIcon(): string {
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

function drawRoyalNectarIcon(): string {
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

const ACTIVE_ITEM_DRAWERS: Record<ActiveItemId, () => string> = {
  wide_scythe: drawWideScytheIcon,
  sun_hourglass: drawSunHourglassIcon,
  giant_dew: drawGiantDewIcon,
  royal_nectar: drawRoyalNectarIcon,
};

const hubCache = new Map<MenuIconId, string>();
const upgradeCache = new Map<UpgradeId, string>();
const prestigeUpgradeCache = new Map<PrestigeUpgradeId, string>();
const shopUpgradeCache = new Map<ShopUpgradeId, string>();
const bossIconCache = new Map<BossId, string>();
const activeItemCache = new Map<ActiveItemId, string>();
const millGoodCache = new Map<MillGoodId, string>();
const millUpgradeCache = new Map<MillUpgradeId, string>();
const beeIconCache = new Map<BeeId, string>();
const dewVialCache = new Map<string, string>();
let amberCache: string | null = null;
let pearlCache: string | null = null;
let goldCache: string | null = null;
let dockMenuCache: string | null = null;
let dockFarmCache: string | null = null;

export function getMenuIconUrl(id: MenuIconId): string {
  if (typeof document === 'undefined') return '';
  const hit = hubCache.get(id);
  if (hit !== undefined) return hit;
  const url = HUB_DRAWERS[id]();
  hubCache.set(id, url);
  return url;
}

export function getUpgradeIconUrl(id: UpgradeId): string {
  if (typeof document === 'undefined') return '';
  const hit = upgradeCache.get(id);
  if (hit !== undefined) return hit;
  const url = UPGRADE_DRAWERS[id]();
  upgradeCache.set(id, url);
  return url;
}

export function getPrestigeUpgradeIconUrl(id: PrestigeUpgradeId): string {
  if (typeof document === 'undefined') return '';
  const hit = prestigeUpgradeCache.get(id);
  if (hit !== undefined) return hit;
  const url = PRESTIGE_UPGRADE_DRAWERS[id]();
  prestigeUpgradeCache.set(id, url);
  return url;
}

export function getShopUpgradeIconUrl(id: ShopUpgradeId): string {
  if (typeof document === 'undefined') return '';
  const hit = shopUpgradeCache.get(id);
  if (hit !== undefined) return hit;
  const url = SHOP_UPGRADE_DRAWERS[id]();
  shopUpgradeCache.set(id, url);
  return url;
}

export function getAmberIconUrl(): string {
  if (typeof document === 'undefined') return '';
  if (amberCache !== null) return amberCache;
  amberCache = drawAmberCrystalIcon();
  return amberCache;
}

export function getPearlIconUrl(): string {
  if (typeof document === 'undefined') return '';
  if (pearlCache !== null) return pearlCache;
  pearlCache = drawPearlIcon();
  return pearlCache;
}

export function getGoldIconUrl(): string {
  if (typeof document === 'undefined') return '';
  if (goldCache !== null) return goldCache;
  goldCache = drawGoldCoinIcon();
  return goldCache;
}

export function getDewVialIconUrl(
  fillFraction: number,
  ready: boolean,
  unlocked: boolean,
  maxCharges: number,
): string {
  if (typeof document === 'undefined') return '';
  const maxSteps = 20;
  const clamped = Math.max(0, Math.min(1, fillFraction));
  const steps = unlocked
    ? clamped <= 0
      ? 0
      : Math.max(1, Math.min(maxSteps, Math.round(clamped * maxSteps)))
    : 0;
  const key = `${steps}:${ready ? 1 : 0}:${unlocked ? 1 : 0}:${maxCharges}`;
  const hit = dewVialCache.get(key);
  if (hit !== undefined) return hit;
  const url = drawDewVialSprite(steps, maxSteps, ready, unlocked, maxCharges);
  dewVialCache.set(key, url);
  return url;
}

export function getBossIconUrl(bossId: BossId = 'amber_marmot'): string {
  if (typeof document === 'undefined') return '';
  const hit = bossIconCache.get(bossId);
  if (hit !== undefined) return hit;
  const url = BOSS_ICON_DRAWERS[bossId]();
  bossIconCache.set(bossId, url);
  return url;
}

export function getActiveItemIconUrl(id: ActiveItemId): string {
  if (typeof document === 'undefined') return '';
  const hit = activeItemCache.get(id);
  if (hit !== undefined) return hit;
  const url = ACTIVE_ITEM_DRAWERS[id]();
  activeItemCache.set(id, url);
  return url;
}

export function getMillGoodIconUrl(id: MillGoodId): string {
  if (typeof document === 'undefined') return '';
  const hit = millGoodCache.get(id);
  if (hit !== undefined) return hit;
  const url = MILL_GOOD_DRAWERS[id]();
  millGoodCache.set(id, url);
  return url;
}

export function getMillUpgradeIconUrl(id: MillUpgradeId): string {
  if (typeof document === 'undefined') return '';
  const hit = millUpgradeCache.get(id);
  if (hit !== undefined) return hit;
  const url = MILL_UPGRADE_DRAWERS[id]();
  millUpgradeCache.set(id, url);
  return url;
}

export function getBeeIconUrl(id: BeeId): string {
  if (typeof document === 'undefined') return '';
  const hit = beeIconCache.get(id);
  if (hit !== undefined) return hit;
  const url = BEE_DRAWERS[id]();
  beeIconCache.set(id, url);
  return url;
}

export function getDockMenuIconUrl(): string {
  if (typeof document === 'undefined') return '';
  if (dockMenuCache !== null) return dockMenuCache;
  dockMenuCache = drawDockMenuIcon();
  return dockMenuCache;
}

export function getDockFarmIconUrl(): string {
  if (typeof document === 'undefined') return '';
  if (dockFarmCache !== null) return dockFarmCache;
  dockFarmCache = drawDockFarmIcon();
  return dockFarmCache;
}
