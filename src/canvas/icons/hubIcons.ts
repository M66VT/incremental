// 24x24 Neo-Pixel Art Menu Hub icons (12 emblems).

import { PixelPainter } from '../pixelPainter';

export function drawBenchIcon(): string {
  // Golden Scythe crossed over a wooden workbench anvil
  const p = new PixelPainter();
  // Sturdy timber bench top & legs
  p.rect(4, 15, 16, 3, '#a86c39');
  p.rect(5, 15, 14, 1, '#d99c5e');
  p.rect(5, 18, 3, 4, '#734521');
  p.rect(16, 18, 3, 4, '#734521');
  // Curved gleaming scythe blade
  p.line(7, 13, 16, 4, '#8f582b');
  p.line(8, 13, 17, 4, '#b87a42');
  p.ellipse(11.5, 5.5, 5.8, 2.2, '#b9cad6');
  p.ellipse(11.2, 5.0, 4.5, 1.4, '#eef7fc');
  p.rect(6, 6, 3, 2, '#99b0bf');
  // Sparkle on honed edge
  p.px(6, 4, '#fff29c');
  p.px(19, 8, '#ffe066');
  p.outline();
  return p.toDataUrl();
}

export function drawMillIcon(): string {
  // Cozy stone windmill tower + golden grain sails
  const p = new PixelPainter();
  // Stone tower
  p.rect(8, 11, 8, 10, '#e8dac0');
  p.rect(8, 11, 2, 10, '#faf2e1');
  p.rect(14, 11, 2, 10, '#c2b092');
  // Terracotta roof
  p.rect(7, 9, 10, 3, '#c74f32');
  p.rect(9, 7, 6, 2, '#e36b46');
  p.rect(11, 6, 2, 1, '#f0875d');
  // Arched warm door
  p.rect(10, 16, 4, 5, '#7a4722');
  p.rect(11, 16, 2, 5, '#9e6234');
  // Diagonal rotating sails
  p.line(4, 4, 20, 18, '#6e401e');
  p.line(20, 4, 4, 18, '#6e401e');
  p.rect(5, 4, 3, 4, '#fff3d4');
  p.rect(16, 4, 3, 4, '#fff3d4');
  p.rect(5, 14, 3, 4, '#f2dfba');
  p.rect(16, 14, 3, 4, '#f2dfba');
  // Brass hub
  p.rect(11, 10, 2, 2, '#ffd047');
  p.outline();
  return p.toDataUrl();
}

export function drawMarketIcon(): string {
  // Village market stall with red & cream striped awning + gold coins
  const p = new PixelPainter();
  // Wooden counter & posts
  p.rect(4, 14, 16, 7, '#a86a38');
  p.rect(5, 15, 14, 2, '#d49459');
  p.rect(5, 10, 2, 5, '#7d4a23');
  p.rect(17, 10, 2, 5, '#7d4a23');
  // Striped awning (red & cream!)
  for (let x = 3; x < 21; x += 3) {
    const isRed = ((x - 3) / 3) % 2 === 0;
    p.rect(x, 5, 3, 5, isRed ? '#d6453a' : '#fff5de');
    p.rect(x, 9, 3, 2, isRed ? '#a82c24' : '#e6d3b3');
  }
  // Stacked shiny gold coins on counter
  p.ellipse(9, 13.5, 2.2, 1.5, '#d98f1c');
  p.ellipse(9, 12.6, 2.0, 1.2, '#ffd859');
  p.ellipse(14.5, 13.5, 2.4, 1.6, '#d98f1c');
  p.ellipse(14.5, 12.3, 2.1, 1.3, '#ffd859');
  p.px(14, 11, '#fff8cc');
  p.outline();
  return p.toDataUrl();
}

export function drawMilestonesIcon(): string {
  // Golden compass & ascending mountain milestone flag (1 -> 100)
  const p = new PixelPainter();
  // Compass brass ring
  p.ellipse(12, 12, 8.2, 8.2, '#b8761c');
  p.ellipse(12, 12, 6.8, 6.8, '#f5c74c');
  p.ellipse(12, 12, 5.4, 5.4, '#245873');
  p.ellipse(12, 12, 4.4, 4.4, '#367fa3');
  // Cardinal points
  p.px(12, 6, '#fff6cc');
  p.px(12, 18, '#b8e8ff');
  p.px(6, 12, '#b8e8ff');
  p.px(18, 12, '#b8e8ff');
  // Compass needle (crimson north / ivory south)
  p.line(12, 12, 15, 8, '#f25041');
  p.line(12, 11, 15, 8, '#ff8e7a');
  p.line(12, 12, 9, 16, '#f5ebd6');
  p.rect(11, 11, 2, 2, '#ffe475');
  // Top compass loop
  p.rect(10, 2, 4, 2, '#f5c74c');
  p.outline();
  return p.toDataUrl();
}

export function drawFairsIcon(): string {
  // Royal golden harvest trophy with crimson village fair ribbon
  const p = new PixelPainter();
  // Ribbon tails behind cup
  p.rect(5, 16, 4, 5, '#c7342c');
  p.rect(15, 16, 4, 5, '#c7342c');
  p.rect(6, 16, 2, 4, '#eb574b');
  p.rect(16, 16, 2, 4, '#eb574b');
  // Trophy handles
  p.ellipse(6.5, 9.5, 2.5, 3.0, '#d98f1c');
  p.ellipse(6.5, 9.5, 1.3, 1.7, '#2b190e');
  p.ellipse(17.5, 9.5, 2.5, 3.0, '#d98f1c');
  p.ellipse(17.5, 9.5, 1.3, 1.7, '#2b190e');
  // Golden chalice cup
  p.rect(7, 5, 10, 7, '#e6a324');
  p.rect(8, 5, 8, 6, '#ffd859');
  p.rect(8, 5, 3, 5, '#fff5bf');
  p.ellipse(12, 12, 4.2, 2.2, '#d98f1c');
  // Stem & wooden pedestal
  p.rect(10, 14, 4, 3, '#d98f1c');
  p.rect(7, 17, 10, 4, '#6e3f1c');
  p.rect(8, 18, 8, 2, '#9c5e2e');
  p.rect(10, 18, 4, 1, '#ffd859');
  p.outline();
  return p.toDataUrl();
}

export function drawAlmanacIcon(): string {
  // Amethyst ancestral grimoire bound in gold with glowing sprout emblem
  const p = new PixelPainter();
  // Book spine & pages
  p.rect(5, 4, 14, 16, '#5c2d85');
  p.rect(6, 4, 12, 15, '#8648b8');
  p.rect(6, 5, 2, 14, '#472169'); // spine
  // Cream parchment page edge at bottom
  p.rect(7, 18, 12, 3, '#f7ebd2');
  p.rect(8, 19, 11, 1, '#decba4');
  // Brass corner clasps
  p.rect(16, 4, 3, 3, '#f5c74c');
  p.rect(16, 15, 3, 3, '#f5c74c');
  p.rect(5, 4, 3, 2, '#f5c74c');
  // Glowing golden seed emblem on cover
  p.ellipse(12.5, 11.5, 3.0, 3.5, '#e8a825');
  p.ellipse(12.5, 11.2, 2.0, 2.4, '#fff29c');
  p.px(12, 8, '#9be065');
  p.px(13, 7, '#c7ff8c');
  p.outline('#211033');
  return p.toDataUrl();
}

export function drawHerbariumIcon(): string {
  // Fanned botanical mastery cards with emerald leaf & gold border
  const p = new PixelPainter();
  // Back card (tilted left, silver-parchment)
  p.rect(4, 5, 10, 14, '#d9e3eb');
  p.rect(5, 6, 8, 12, '#f5f9fc');
  // Front hero card (warm cream + gold frame)
  p.rect(9, 4, 11, 16, '#d99824');
  p.rect(10, 5, 9, 14, '#fcf3dc');
  // Pressed emerald leaf & star inside card
  p.ellipse(14.5, 11.5, 3.2, 4.2, '#3d874b');
  p.ellipse(14.0, 10.8, 2.1, 3.0, '#6bc76b');
  p.line(14, 15, 14, 9, '#2b6135');
  p.px(13, 9, '#b5f59d');
  // Tiny card tier gem at top-right
  p.rect(16, 6, 2, 2, '#5cc9f0');
  p.outline();
  return p.toDataUrl();
}

export function drawPrestigeIcon(): string {
  // Celestial Mother Tree & sparkling New Year starlight
  const p = new PixelPainter();
  // Trunk
  p.rect(10, 14, 4, 7, '#6e401e');
  p.rect(11, 14, 2, 7, '#965c32');
  // Radiant golden-starlight canopy
  p.ellipse(12, 10.5, 7.2, 5.8, '#4e3c94');
  p.ellipse(11.5, 9.5, 5.8, 4.5, '#7e62cf');
  p.ellipse(11, 8.2, 3.8, 2.8, '#b599ff');
  // Floating starlight orbs
  p.rect(8, 9, 2, 2, '#ffe875');
  p.rect(14, 7, 2, 2, '#8ef5ff');
  p.rect(15, 12, 2, 2, '#ffe875');
  // Shining star above canopy
  p.rect(11, 2, 2, 4, '#fff6b8');
  p.rect(10, 3, 4, 2, '#fff6b8');
  p.outline('#1c1438');
  return p.toDataUrl();
}

export function drawAmberIcon(): string {
  // Glowing golden-honey Solar Amber crystal droplet with sunlit sparkle
  const p = new PixelPainter();
  // Faceted amber drop silhouette
  p.ellipse(12, 14.5, 6.2, 6.4, '#b8530b');
  p.ellipse(12, 11.0, 4.4, 5.2, '#d46e12');
  p.ellipse(12, 7.5, 2.4, 3.6, '#eb8c1c');
  p.rect(11, 3, 2, 3, '#ffbe42');
  // Bright warm inner glow & specular facets
  p.ellipse(11.4, 14.0, 4.4, 4.5, '#f5a623');
  p.ellipse(10.8, 12.2, 2.8, 3.2, '#ffd659');
  p.rect(9, 10, 2, 3, '#fff5bf');
  p.px(10, 8, '#ffffff');
  // Tiny floating solar sparkles
  p.px(5, 7, '#fff2b2');
  p.px(19, 8, '#ffe066');
  p.px(18, 18, '#fff2b2');
  p.outline('#3d1c05');
  return p.toDataUrl();
}

export function drawSeasonsIcon(): string {
  // 4-Season Medallion Wheel: Spring green, Summer gold, Autumn rust, Winter cyan!
  const p = new PixelPainter();
  // Brass outer ring
  p.ellipse(12, 12, 8.6, 8.6, '#b8761c');
  p.ellipse(12, 12, 7.2, 7.2, '#f5c74c');
  // 4 seasonal quadrants inside the wheel
  for (let y = 6; y <= 18; y++) {
    for (let x = 6; x <= 18; x++) {
      const dx = x - 12;
      const dy = y - 12;
      if (dx * dx + dy * dy > 36) continue;
      if (dx < 0 && dy < 0) p.px(x, y, '#6bc953'); // Spring
      else if (dx >= 0 && dy < 0) p.px(x, y, '#ffd24d'); // Summer
      else if (dx >= 0 && dy >= 0) p.px(x, y, '#e07232'); // Autumn
      else p.px(x, y, '#6ad8f5'); // Winter
    }
  }
  // Tiny seasonal highlights
  p.px(9, 9, '#ffd1e3'); // pink petal
  p.px(15, 9, '#fff7cc'); // sun glint
  p.px(15, 15, '#ffbe66'); // leaf
  p.px(9, 15, '#ffffff'); // snowflake
  // Center golden cross & hub
  p.rect(11, 5, 2, 14, '#5e3914');
  p.rect(5, 11, 14, 2, '#5e3914');
  p.ellipse(12, 12, 2.3, 2.3, '#ffe475');
  p.outline();
  return p.toDataUrl();
}

export function drawSettingsIcon(): string {
  // Warm brass mechanical gear with wood core
  const p = new PixelPainter();
  // Gear teeth
  p.rect(10, 3, 4, 18, '#c98a2c');
  p.rect(3, 10, 18, 4, '#c98a2c');
  p.rect(5, 5, 14, 14, '#d99c3b');
  p.ellipse(12, 12, 6.8, 6.8, '#f0be59');
  p.ellipse(11.5, 11.2, 5.4, 5.4, '#ffe28a');
  // Inner hub
  p.ellipse(12, 12, 3.2, 3.2, '#694326');
  p.ellipse(12, 12, 1.8, 1.8, '#3b2414');
  p.outline();
  return p.toDataUrl();
}

export function drawObeliskIcon(): string {
  const p = new PixelPainter();
  // Carved ancient runic harvest monolith with glowing amber crystal rune
  p.rect(9, 4, 6, 3, '#a6a89e');
  p.rect(10, 3, 4, 2, '#d4d6cb');
  p.rect(8, 7, 8, 12, '#7d8076');
  p.rect(9, 7, 3, 12, '#a8aba0');
  p.rect(13, 7, 3, 12, '#585b53');
  p.rect(6, 18, 12, 3, '#52544d');
  p.rect(7, 18, 10, 1, '#85887d');
  // Glowing golden/cyan core rune
  p.rect(11, 9, 2, 6, '#ffe066');
  p.px(11, 10, '#fff9d6');
  p.px(10, 11, '#f5a623');
  p.px(13, 11, '#f5a623');
  p.outline('#1c1c1a');
  return p.toDataUrl();
}
