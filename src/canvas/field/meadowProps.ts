/**
 * Renders varied, organic wild-meadow scenery (brush, boulders, mossy logs, wildflowers,
 * hay bales, fern clusters) over uncultivated spots so the homestead looks like a real
 * living meadow rather than an empty 5x5 grid waiting to be unlocked! `tone` turns a daylight
 * colour into the one of the zone.
 */
export function drawWildMeadowProp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tileSize: number,
  index: number,
  elapsed: number,
  reduced: boolean,
  tone: (hex: string) => string,
): void {
  // Keep the top-center footpath entry (index 2 & 7) airy with only tiny verge grasses
  if (index === 2 || index === 7) {
    const sway = reduced ? 0 : Math.sin(elapsed * 2.1 + index) * 1;
    ctx.fillStyle = tone('#4f7a2c');
    ctx.fillRect(Math.round(x + 5 + sway), y + Math.floor(tileSize * 0.4), 2, 5);
    ctx.fillRect(Math.round(x + tileSize - 8 + sway), y + Math.floor(tileSize * 0.55), 2, 5);
    ctx.fillStyle = tone('#fff0a8');
    ctx.fillRect(Math.round(x + 5 + sway), y + Math.floor(tileSize * 0.4) - 2, 3, 2);
    return;
  }

  // Deterministic organic jitter so props never align into a rigid grid!
  const jx = (((index * 19 + 7) % 13) - 6) * (tileSize / 48);
  const jy = (((index * 29 + 11) % 13) - 6) * (tileSize / 48);
  const cx = Math.round(x + tileSize * 0.5 + jx);
  const cy = Math.round(y + tileSize * 0.54 + jy);
  const sway = reduced ? 0 : Math.sin(elapsed * 2.2 + index * 1.1) * 1.1;

  // 7 distinct wild-nature prop archetypes distributed organically around the homestead
  const variant = (index * 5 + 3) % 7;

  if (variant === 0) {
    // Wild leafy berry bush / hedgerow shrub
    ctx.fillStyle = 'rgba(26, 46, 14, 0.25)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 7, 13, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tone('#316122');
    ctx.beginPath();
    ctx.arc(cx - 5, cy + 2, 7, 0, Math.PI * 2);
    ctx.arc(cx + 5, cy + 3, 6.5, 0, Math.PI * 2);
    ctx.arc(cx, cy - 2, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tone('#539432');
    ctx.beginPath();
    ctx.arc(cx - 4, cy, 5.5, 0, Math.PI * 2);
    ctx.arc(cx + 4, cy + 1, 5, 0, Math.PI * 2);
    ctx.arc(cx, cy - 3, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tone('#8ad452');
    ctx.fillRect(cx - 4, cy - 7, 5, 2);
    ctx.fillStyle = tone('#ff6b57'); // wild meadow berries
    ctx.fillRect(cx - 5, cy + 1, 2, 2);
    ctx.fillRect(cx + 3, cy - 2, 2, 2);
    ctx.fillRect(cx + 5, cy + 3, 2, 2);
  } else if (variant === 1) {
    // Mossy field boulder + companion pebbles + grass tuft
    ctx.fillStyle = 'rgba(26, 46, 14, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tone('#615d56');
    ctx.fillRect(cx - 9, cy - 2, 16, 9);
    ctx.fillRect(cx - 7, cy - 5, 11, 4);
    ctx.fillStyle = tone('#8f8b82');
    ctx.fillRect(cx - 8, cy - 2, 13, 6);
    ctx.fillRect(cx - 6, cy - 4, 8, 3);
    ctx.fillStyle = tone('#b8b4aa');
    ctx.fillRect(cx - 6, cy - 4, 5, 2);
    ctx.fillStyle = tone('#5ea334'); // green moss cap
    ctx.fillRect(cx - 1, cy - 5, 5, 2);
    ctx.fillRect(cx + 3, cy - 3, 4, 2);
    // Small pebble beside it
    ctx.fillStyle = tone('#757168');
    ctx.fillRect(cx + 8, cy + 3, 4, 3);
  } else if (variant === 2) {
    // Weathered mossy tree stump + tiny red-cap mushroom
    ctx.fillStyle = 'rgba(26, 46, 14, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 7, 10, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tone('#57331a');
    ctx.fillRect(cx - 6, cy - 2, 12, 9);
    ctx.fillRect(cx - 8, cy + 4, 3, 3);
    ctx.fillRect(cx + 5, cy + 4, 3, 3);
    ctx.fillStyle = tone('#85522c');
    ctx.fillRect(cx - 5, cy - 1, 9, 7);
    ctx.fillStyle = tone('#d4aa72'); // sawn wood rings top
    ctx.fillRect(cx - 5, cy - 3, 10, 3);
    ctx.fillStyle = tone('#a87c47');
    ctx.fillRect(cx - 2, cy - 2, 4, 1);
    // Cute pixel toadstool right beside stump
    ctx.fillStyle = tone('#f5ecd8');
    ctx.fillRect(cx + 7, cy + 3, 2, 3);
    ctx.fillStyle = tone('#e04838');
    ctx.fillRect(cx + 6, cy + 1, 4, 2);
    ctx.fillStyle = tone('#ffffff');
    ctx.fillRect(cx + 7, cy + 1, 1, 1);
  } else if (variant === 3) {
    // Swaying wildflower & clover meadow patch
    const flowers = [tone('#fff4b8'), tone('#ff9982'), tone('#ffe066'), tone('#b8ebff')];
    const blades: Array<[number, number]> = [
      [-9, 3],
      [-3, -2],
      [4, 4],
      [9, -1],
      [-5, 6],
    ];
    for (let b = 0; b < blades.length; b++) {
      const [bx, by] = blades[b];
      const tip = Math.round(sway * (b % 2 === 0 ? 1 : 0.7));
      ctx.fillStyle = tone('#477829');
      ctx.fillRect(cx + bx, cy + by, 2, 6);
      ctx.fillRect(cx + bx + 2 + tip, cy + by - 2, 2, 5);
      if (b < 3) {
        ctx.fillStyle = flowers[(index + b) % flowers.length];
        ctx.fillRect(cx + bx + tip, cy + by - 4, 3, 3);
      }
    }
  } else if (variant === 4) {
    // Fallen weathered log & fern fronds
    ctx.fillStyle = 'rgba(26, 46, 14, 0.22)';
    ctx.fillRect(cx - 11, cy + 4, 22, 4);
    ctx.fillStyle = tone('#4d2b14');
    ctx.fillRect(cx - 11, cy - 1, 21, 6);
    ctx.fillStyle = tone('#7d4a26');
    ctx.fillRect(cx - 10, cy, 19, 4);
    ctx.fillStyle = tone('#b58452');
    ctx.fillRect(cx + 8, cy, 2, 4);
    ctx.fillStyle = tone('#6db842'); // moss & fern
    ctx.fillRect(cx - 5, cy - 2, 7, 2);
    ctx.fillRect(cx - 3 + Math.round(sway), cy - 5, 4, 3);
  } else if (variant === 5) {
    // Tall golden-green wild grass & dry wheat reeds
    for (let g = -2; g <= 2; g++) {
      const gx = cx + g * 4;
      const gh = 7 + ((g + 3) % 3) * 3;
      const tip = Math.round(sway * 1.2);
      ctx.fillStyle = g % 2 === 0 ? tone('#4d822d') : tone('#659c3c');
      ctx.fillRect(gx, cy + 5 - gh, 2, gh);
      if (g === 0 || g === -1) {
        ctx.fillStyle = tone('#dec266'); // wild golden reed tip
        ctx.fillRect(gx + tip, cy + 3 - gh, 2, 3);
      }
    }
  } else {
    // Cozy rolled hay bale or wild clover mound on outer meadow
    if (index === 0 || index === 4 || index === 20 || index === 24) {
      ctx.fillStyle = 'rgba(26, 46, 14, 0.25)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 7, 11, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = tone('#b57f24');
      ctx.fillRect(cx - 9, cy - 4, 18, 11);
      ctx.fillStyle = tone('#e0a938');
      ctx.fillRect(cx - 8, cy - 3, 16, 8);
      ctx.fillStyle = tone('#f7d265');
      ctx.fillRect(cx - 7, cy - 2, 13, 3);
      ctx.fillStyle = tone('#8c5616'); // twine bands
      ctx.fillRect(cx - 4, cy - 4, 2, 11);
      ctx.fillRect(cx + 3, cy - 4, 2, 11);
    } else {
      // Gentle wild clover & tiny pebble
      ctx.fillStyle = tone('#548533');
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, 9, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = tone('#73ab46');
      ctx.fillRect(cx - 5 + Math.round(sway * 0.5), cy - 2, 3, 4);
      ctx.fillRect(cx + 2 + Math.round(sway * 0.5), cy - 1, 3, 4);
      ctx.fillStyle = tone('#fff5c2');
      ctx.fillRect(cx - 4 + Math.round(sway * 0.5), cy - 3, 2, 2);
    }
  }
}
