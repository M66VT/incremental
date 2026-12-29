import type { BossId } from '../engine/types';
import {
  drawBrambleHedgehogPainter,
  drawMerchantBadgerPainter,
  drawPondToadPainter,
  type BossPose,
} from './boss/orchardSprites';
import { PixelPainter } from './pixelPainter';

export type { BossPose };

function drawAmberMarmotPainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(32);

  // Plump bushy tail sticking out on the left (puffs up in panic!)
  const tailY = pose === 'panic' ? 20.5 : 22.5;
  p.ellipse(7.5, tailY, 4.2, 3.2, '#7d4a22');
  p.ellipse(7, tailY - 0.7, 2.6, 1.8, '#a66833');

  // Chubby body (warm chestnut-amber fur)
  p.ellipse(16.5, 21, 7.6, 6.8, '#8f5527');
  p.ellipse(16, 20.5, 6.5, 5.8, '#b57135');
  // Soft cream-gold belly
  p.ellipse(16.5, 22.5, 4.5, 4.2, '#e8c48b');
  p.ellipse(16.5, 21.8, 3.2, 2.8, '#f7dfb0');

  // Round ears (perk higher when panicking!)
  const earY = pose === 'panic' ? 7.6 : 8.5;
  p.ellipse(11, earY, 2.5, 2.4, '#8f5527');
  p.ellipse(11, earY, 1.3, 1.2, '#e09b6c');
  p.ellipse(22, earY, 2.5, 2.4, '#8f5527');
  p.ellipse(22, earY, 1.3, 1.2, '#e09b6c');

  // Big expressive head
  p.ellipse(16.5, 12.2, 6.8, 5.6, '#9c5d2b');
  p.ellipse(16.3, 11.4, 5.8, 4.6, '#c77f3e');
  // Fluffy cheeks (puff slightly wider when nibbling!)
  const cheekR = pose === 'nibble' ? 2.9 : 2.6;
  p.ellipse(12.2, 13.8, cheekR, 2.2, '#e8c084');
  p.ellipse(20.8, 13.8, cheekR, 2.2, '#e8c084');

  // Forehead glowing amber crest
  p.ellipse(16.5, 8.8, 1.8, 2.2, '#f5a623');
  p.px(16, 8, '#fff5b8');

  // Eyes & eyebrows by expression!
  if (pose === 'panic') {
    p.rect(10, 9, 3, 1, '#4f2810');
    p.rect(20, 9, 3, 1, '#4f2810');
    p.rect(11, 10, 3, 3, '#ffffff');
    p.rect(19, 10, 3, 3, '#ffffff');
    p.rect(12, 11, 2, 2, '#1f1008');
    p.rect(19, 11, 2, 2, '#1f1008');
    // Glossy panic sweat drop on temple
    p.rect(9, 10, 2, 3, '#63dcff');
    p.px(9, 10, '#e3fbff');
  } else if (pose === 'nibble') {
    p.rect(11, 11, 3, 1, '#291307');
    p.rect(19, 11, 3, 1, '#291307');
    p.px(11, 12, '#4f2810');
    p.px(21, 12, '#4f2810');
  } else {
    p.rect(11, 10, 3, 1, '#4f2810');
    p.rect(19, 10, 3, 1, '#4f2810');
    p.rect(12, 11, 2, 2, '#1f1008');
    p.px(12, 11, '#ffffff');
    p.rect(19, 11, 2, 2, '#1f1008');
    p.px(19, 11, '#ffffff');
  }

  // Cute dark button nose + iconic buck teeth
  p.rect(15, 13, 3, 2, '#401f12');
  p.px(16, 13, '#75412b');
  if (pose === 'panic') {
    p.rect(15, 15, 3, 2, '#591d19');
    p.px(15, 15, '#ffffff');
    p.px(17, 15, '#ffffff');
  } else if (pose === 'nibble') {
    p.rect(15, 15, 1, 1, '#ffffff');
    p.rect(17, 15, 1, 1, '#ffffff');
    p.px(16, 15, '#6e3d1d');
  } else {
    p.rect(15, 15, 1, 2, '#ffffff');
    p.rect(17, 15, 1, 2, '#ffffff');
    p.px(16, 15, '#6e3d1d');
  }

  // Glowing Amber Wheat Stalk clutched in paws (leans toward mouth when nibbling!)
  const stalkTopX = pose === 'nibble' ? 23 : 26;
  const stalkTopY = pose === 'nibble' ? 11 : 9;
  p.line(22, 23, stalkTopX, stalkTopY, '#d98a1e');
  p.ellipse(stalkTopX + 0.5, stalkTopY - 0.5, 2.4, 4.2, '#ffbf36');
  p.ellipse(stalkTopX + 0.2, stalkTopY - 1.2, 1.3, 2.8, '#fff3a6');
  p.px(stalkTopX, stalkTopY - 4, '#ffffff');

  // Little front paws hugging the belly & wheat stalk
  p.ellipse(13, pose === 'panic' ? 18.5 : 20.5, 2.1, 1.6, '#804920');
  p.ellipse(21.5, pose === 'nibble' ? 18 : 19.5, 2.2, 1.7, '#804920');

  // Sturdy hind feet
  p.ellipse(12.5, 27.2, 2.8, 1.7, '#6b3b19');
  p.ellipse(20.5, 27.2, 2.8, 1.7, '#6b3b19');

  p.outline('#291307');
  return p;
}

function drawOrchardBoarPainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(32);

  // Curly wild boar tail wagging on the left
  const tailY = pose === 'panic' ? 16.5 : 19;
  p.rect(4, tailY, 3, 2, '#5c2d1b');
  p.px(3, tailY - 1, '#d9532b');

  // Stocky dark mahogany wild boar body
  p.ellipse(15.5, 19.5, 9.2, 6.8, '#4f2419');
  p.ellipse(15.2, 18.8, 8.2, 5.8, '#6e3422');
  // Warm ember-brown flank highlight
  p.ellipse(14.5, 17.2, 6.0, 3.2, '#8f472d');

  // Fiery ember-amber dorsal mane spikes (bristles higher in panic!)
  const bristleLift = pose === 'panic' ? -1.5 : 0;
  p.ellipse(11.5, 12.2 + bristleLift, 2.4, 2.6, '#c73a1d');
  p.ellipse(15.2, 10.6 + bristleLift, 2.8, 3.2, '#eb5c24');
  p.ellipse(18.8, 11.4 + bristleLift, 2.5, 2.7, '#ff9d2e');
  p.px(15, Math.round(9 + bristleLift), '#ffe270');
  p.px(18, Math.round(10 + bristleLift), '#fff2a6');

  // Pointed tufted boar ears
  const earY = pose === 'panic' ? 10 : 11.2;
  p.ellipse(18.2, earY, 2.1, 2.6, '#5c281b');
  p.px(18, Math.round(earY), '#d97a54');
  p.ellipse(24.0, earY + 0.5, 2.0, 2.5, '#5c281b');
  p.px(24, Math.round(earY + 0.5), '#d97a54');

  // Heavy furrowed boar head facing front-right
  p.ellipse(20.5, 16.6, 5.8, 5.2, '#5e2b1d');
  p.ellipse(20.5, 16.0, 4.9, 4.3, '#7d3c27');

  // Broad flat pink-terracotta snout with nostrils
  const snoutY = pose === 'nibble' ? 19.6 : 19.0;
  p.ellipse(22.2, snoutY, 3.5, 2.4, '#bd644a');
  p.ellipse(22.2, snoutY - 0.5, 2.8, 1.6, '#de8868');
  p.px(21, Math.round(snoutY), '#38150d');
  p.px(23, Math.round(snoutY), '#38150d');

  // Curved gleaming ivory tusks jutting up from each side of the snout!
  p.line(18, 20, 17, 16, '#fff8e0');
  p.px(17, 15, '#ffffff');
  p.line(25, 20, 27, 16, '#fff8e0');
  p.px(27, 15, '#ffffff');

  // Expressive eyes by pose!
  if (pose === 'panic') {
    p.rect(18, 13, 3, 3, '#ffffff');
    p.rect(23, 13, 3, 3, '#ffffff');
    p.rect(19, 14, 2, 2, '#1f0d06');
    p.rect(23, 14, 2, 2, '#1f0d06');
    // Sweat drop on brow
    p.rect(15, 13, 2, 3, '#63dcff');
    p.px(15, 13, '#e3fbff');
  } else if (pose === 'nibble') {
    p.rect(18, 15, 3, 1, '#261007');
    p.rect(23, 15, 3, 1, '#261007');
  } else {
    // Fierce glowing amber eyes under dark brows
    p.rect(18, 13, 3, 1, '#2b1008');
    p.rect(23, 13, 3, 1, '#2b1008');
    p.rect(19, 14, 2, 2, '#ffae2b');
    p.px(19, 14, '#fff7bd');
    p.rect(23, 14, 2, 2, '#ffae2b');
    p.px(23, 14, '#fff7bd');
  }

  // Hoarded Pomme-Braise tucked beneath his chin / tusks!
  const appleX = pose === 'nibble' ? 23.5 : 26.5;
  const appleY = pose === 'nibble' ? 22.8 : 24.5;
  p.ellipse(appleX, appleY, 2.7, 2.5, '#c93026');
  p.ellipse(appleX - 0.5, appleY - 0.5, 1.8, 1.6, '#f25c4b');
  p.px(Math.round(appleX - 1), Math.round(appleY - 1), '#ffe4b8');
  p.px(Math.round(appleX), Math.round(appleY - 3), '#6dc742');

  // Four sturdy cloven hooves planted firmly
  p.rect(8, 24, 3, 4, '#36190f');
  p.rect(12, 25, 3, 3, '#261008');
  p.rect(17, 25, 3, 3, '#261008');
  p.rect(21, 24, 3, 4, '#36190f');
  p.px(9, 27, '#5c3424');
  p.px(22, 27, '#5c3424');

  p.outline('#240e07');
  return p;
}

function drawGoldenCrowPainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(32);

  // Tail feathers fanning down-left
  p.line(5, 25, 11, 20, '#22213b');
  p.line(7, 26, 12, 21, '#36365e');
  p.line(9, 26, 13, 22, '#22213b');

  // Expressive wings (spread high in panic!)
  if (pose === 'panic') {
    p.ellipse(8.5, 14.5, 5.2, 3.0, '#262542');
    p.ellipse(8.5, 13.8, 4.0, 1.8, '#464778');
    p.ellipse(24.0, 14.0, 5.0, 2.8, '#262542');
    p.ellipse(24.0, 13.3, 3.8, 1.7, '#464778');
  } else {
    p.ellipse(11.5, 19.2, 5.4, 4.2, '#262542');
    p.ellipse(11.2, 18.4, 4.0, 2.8, '#434473');
    p.ellipse(21.5, 19.2, 4.6, 3.6, '#262542');
  }

  // Sleek plump indigo-black crow body + shimmering gold breast feathers
  p.ellipse(16.2, 19.2, 6.2, 6.2, '#1d1c33');
  p.ellipse(16.5, 18.8, 5.0, 5.2, '#2f2f54');
  p.ellipse(17.2, 20.5, 3.2, 3.4, '#c99026');
  p.ellipse(17.2, 19.8, 2.2, 2.2, '#ffe066');

  // Crow head + mini golden merchant crown!
  const headY = pose === 'nibble' ? 12.6 : 11.4;
  p.ellipse(17.0, headY, 5.2, 4.6, '#1d1c33');
  p.ellipse(16.8, headY - 0.6, 4.2, 3.5, '#35355e');

  // Gleaming golden 3-point crown perched on top
  const crownY = Math.round(headY - 5.5);
  p.rect(14, crownY + 1, 7, 2, '#d98f18');
  p.px(14, crownY, '#ffe270');
  p.px(17, crownY - 1, '#fff5b8');
  p.px(20, crownY, '#ffe270');

  // Sharp curved golden beak (pecks downward when nibbling!)
  const beakY = pose === 'nibble' ? 14 : 12;
  p.rect(21, beakY, 5, 2, '#f2ad24');
  p.rect(22, beakY, 4, 1, '#ffe885');
  p.px(26, beakY + 1, '#c97b12');
  if (pose === 'panic') {
    p.rect(22, beakY + 2, 3, 1, '#b86810');
  }

  // Eyes by pose
  if (pose === 'panic') {
    p.rect(17, Math.round(headY - 1), 3, 3, '#ffffff');
    p.rect(18, Math.round(headY), 2, 2, '#170f1f');
    p.rect(12, Math.round(headY - 1), 2, 3, '#63dcff');
    p.px(12, Math.round(headY - 1), '#e3fbff');
  } else if (pose === 'nibble') {
    p.rect(18, Math.round(headY), 3, 1, '#ffd859');
  } else {
    p.rect(18, Math.round(headY - 1), 2, 2, '#ffbe2e');
    p.px(18, Math.round(headY - 1), '#fffbe0');
  }

  // Shiny gold coin clutched in crow's talon!
  const coinX = pose === 'nibble' ? 23.2 : 24.5;
  const coinY = pose === 'nibble' ? 19.5 : 22.8;
  p.ellipse(coinX, coinY, 2.8, 2.8, '#c77f12');
  p.ellipse(coinX - 0.3, coinY - 0.3, 2.0, 2.0, '#ffe066');
  p.px(Math.round(coinX - 1), Math.round(coinY - 1), '#ffffff');

  // Golden bird talons gripping the dirt
  p.rect(14, 25, 2, 3, '#d99626');
  p.rect(12, 27, 5, 1, '#f5c242');
  p.rect(19, 25, 2, 3, '#d99626');
  p.rect(18, 27, 5, 1, '#f5c242');

  p.outline('#141124');
  return p;
}

function drawCopperFoxPainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(32);

  // Fluffy russet-copper tail with bright cream tip curling up on the left
  const tailY = pose === 'panic' ? 17.5 : 20.5;
  p.ellipse(7.5, tailY, 5.2, 3.6, '#b84f1c');
  p.ellipse(7.2, tailY - 0.6, 4.0, 2.5, '#e06e2b');
  p.ellipse(4.8, tailY - 1.2, 2.4, 2.0, '#fff4de');

  // Lithe copper fox body + cream chest fur
  p.ellipse(16.5, 20.8, 6.8, 5.6, '#ba511e');
  p.ellipse(16.3, 20.2, 5.8, 4.7, '#e37430');
  p.ellipse(18.0, 22.0, 3.2, 3.4, '#fff2d6');

  // Stolen leather & brass tool Satchel slung diagonally across chest!
  p.line(12, 16, 21, 22, '#5c3114');
  p.rect(19, 19, 5, 5, '#6e3b19');
  p.rect(20, 20, 3, 3, '#a66230');
  p.px(21, 21, '#ffe066'); // gleaming brass clasp

  // Tall pointed copper ears with dark tips (perked high in panic!)
  const earLift = pose === 'panic' ? -1.4 : 0;
  p.rect(11, Math.round(6 + earLift), 3, 5, '#b84e1b');
  p.px(11, Math.round(6 + earLift), '#361a0e');
  p.px(12, Math.round(8 + earLift), '#ffcfab');
  p.rect(19, Math.round(6 + earLift), 3, 5, '#b84e1b');
  p.px(21, Math.round(6 + earLift), '#361a0e');
  p.px(20, Math.round(8 + earLift), '#ffcfab');

  // Sly fox head + fluffy cream cheeks
  const headY = pose === 'nibble' ? 13.5 : 12.6;
  p.ellipse(16.5, headY, 6.2, 4.8, '#c75a22');
  p.ellipse(16.5, headY - 0.6, 5.2, 3.8, '#eb7d34');
  p.ellipse(12.2, headY + 1.6, 2.5, 1.8, '#fff2d6');
  p.ellipse(20.8, headY + 1.6, 2.5, 1.8, '#fff2d6');

  // Pointed muzzle + shiny dark nose
  p.ellipse(16.8, headY + 2.2, 2.6, 1.7, '#fff2d6');
  p.rect(16, Math.round(headY + 1.8), 2, 2, '#24120a');

  // Expressive sly eyes by pose
  if (pose === 'panic') {
    p.rect(12, Math.round(headY - 1), 3, 3, '#ffffff');
    p.rect(18, Math.round(headY - 1), 3, 3, '#ffffff');
    p.rect(13, Math.round(headY), 2, 2, '#1f1008');
    p.rect(18, Math.round(headY), 2, 2, '#1f1008');
    p.rect(9, Math.round(headY - 1), 2, 3, '#63dcff');
    p.px(9, Math.round(headY - 1), '#e3fbff');
  } else if (pose === 'nibble') {
    p.rect(12, Math.round(headY), 3, 1, '#261208');
    p.rect(18, Math.round(headY), 3, 1, '#261208');
  } else {
    p.rect(12, Math.round(headY - 1), 3, 1, '#4a1f0b');
    p.rect(18, Math.round(headY - 1), 3, 1, '#4a1f0b');
    p.rect(13, Math.round(headY), 2, 2, '#4ee075');
    p.px(13, Math.round(headY), '#e3ffe8');
    p.rect(18, Math.round(headY), 2, 2, '#4ee075');
    p.px(18, Math.round(headY), '#e3ffe8');
  }

  // Dark fox socks / paws
  p.rect(12, 24, 3, 4, '#361a0e');
  p.rect(19, 24, 3, 4, '#361a0e');
  p.px(13, 27, '#6b3b24');
  p.px(20, 27, '#6b3b24');

  p.outline('#261108');
  return p;
}

function drawGranaryRatKingPainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(32);

  // Curled pink rat tail whipping behind
  const tailLift = pose === 'panic' ? -2 : 0;
  p.line(23, 24, 28, 20 + tailLift, '#c97b84');
  p.line(28, 20 + tailLift, 26, 15 + tailLift, '#e0969e');

  // Plump royal rat body in slate-brown fur + dusty flour belly
  p.ellipse(16, 21.2, 7.6, 6.4, '#59535c');
  p.ellipse(15.6, 20.6, 6.4, 5.4, '#756e7a');
  p.ellipse(15.5, 22.0, 4.2, 3.8, '#e3d9c8'); // flour-dusted belly

  // Royal crimson cape draped over shoulders
  p.ellipse(19.5, 19.5, 4.4, 5.0, '#9e212b');
  p.ellipse(20.0, 19.0, 2.8, 3.6, '#c7323c');

  // Large round rat ears
  const earY = pose === 'panic' ? 8.2 : 9.2;
  p.ellipse(10.2, earY, 2.8, 2.8, '#665f6b');
  p.ellipse(10.2, earY, 1.5, 1.5, '#e09ba3');
  p.ellipse(21.8, earY, 2.8, 2.8, '#665f6b');
  p.ellipse(21.8, earY, 1.5, 1.5, '#e09ba3');

  // Pointed rat head & snout
  const headY = pose === 'nibble' ? 13.6 : 12.6;
  p.ellipse(15.8, headY, 6.0, 4.8, '#6b6470');
  p.ellipse(15.2, headY - 0.5, 5.0, 3.8, '#877f8c');
  // Snout + pink twitching nose
  p.ellipse(11.6, headY + 1.4, 3.0, 2.0, '#9c93a1');
  p.rect(9, Math.round(headY + 1), 2, 2, '#eb8c97');
  p.px(9, Math.round(headY + 1), '#ffd1d7');

  // Golden Royal Crown on top of head!
  const crownY = pose === 'panic' ? 4 : 5;
  p.rect(12, crownY + 2, 8, 2, '#d99316');
  p.rect(12, crownY + 1, 8, 1, '#ffd242');
  p.rect(12, crownY, 2, 2, '#ffe878');
  p.rect(15, crownY - 1, 2, 3, '#fff2a6');
  p.rect(18, crownY, 2, 2, '#ffe878');
  p.px(16, crownY + 1, '#e83535'); // ruby gem

  // Eyes by expression
  if (pose === 'panic') {
    p.rect(12, Math.round(headY - 1), 3, 3, '#ffffff');
    p.rect(17, Math.round(headY - 1), 3, 3, '#ffffff');
    p.px(13, Math.round(headY), '#c91c2b');
    p.px(18, Math.round(headY), '#c91c2b');
    p.rect(21, Math.round(headY - 1), 2, 3, '#63dcff');
  } else if (pose === 'nibble') {
    p.rect(12, Math.round(headY), 3, 1, '#261419');
    p.rect(17, Math.round(headY), 3, 1, '#261419');
  } else {
    p.rect(12, Math.round(headY - 1), 2, 2, '#ff4d4d');
    p.px(12, Math.round(headY - 1), '#ffe680');
    p.rect(17, Math.round(headY - 1), 2, 2, '#ff4d4d');
    p.px(17, Math.round(headY - 1), '#ffe680');
  }

  // Buck teeth + stolen golden flour sack clutched in paws!
  p.px(10, Math.round(headY + 3), '#ffffff');
  p.px(11, Math.round(headY + 3), '#ffffff');
  p.ellipse(21.5, 22.8, 3.6, 4.0, '#d9b578');
  p.ellipse(21.2, 22.2, 2.5, 2.8, '#f5dfb0');
  p.rect(20, 18, 3, 1, '#9c5a22'); // sack tie
  p.px(21, 21, '#fff9e6'); // flour dust

  // Paws & feet
  p.ellipse(12.2, 26.8, 2.5, 1.5, '#c97b84');
  p.ellipse(18.5, 26.8, 2.5, 1.5, '#c97b84');

  p.outline('#241b26');
  return p;
}

const BOSS_PAINTERS: Record<BossId, (pose: BossPose) => PixelPainter> = {
  amber_marmot: drawAmberMarmotPainter,
  orchard_boar: drawOrchardBoarPainter,
  copper_fox: drawCopperFoxPainter,
  golden_crow: drawGoldenCrowPainter,
  granary_rat_king: drawGranaryRatKingPainter,
  bramble_hedgehog: drawBrambleHedgehogPainter,
  pond_toad: drawPondToadPainter,
  merchant_badger: drawMerchantBadgerPainter,
};

const canvasCache = new Map<string, HTMLCanvasElement>();

export function getBossSpriteCanvas(
  bossId: BossId,
  flash = false,
  pose: BossPose = 'normal',
): HTMLCanvasElement {
  const key = `${bossId}:${pose}:${flash ? 'flash' : 'norm'}`;
  const hit = canvasCache.get(key);
  if (hit) return hit;

  const p = BOSS_PAINTERS[bossId](pose);
  if (flash) {
    const out = document.createElement('canvas');
    out.width = p.canvas.width;
    out.height = p.canvas.height;
    const octx = out.getContext('2d')!;
    octx.imageSmoothingEnabled = false;
    octx.drawImage(p.canvas, 0, 0);
    octx.globalCompositeOperation = 'source-in';
    octx.fillStyle = '#fff9e6';
    octx.fillRect(0, 0, out.width, out.height);
    canvasCache.set(key, out);
    return out;
  }

  canvasCache.set(key, p.canvas);
  return p.canvas;
}
