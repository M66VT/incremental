import type { BossId } from '../engine/types';
import { drawAmberDragonPainter } from './boss/dragonSprites';
import {
  drawEmberSalamanderPainter,
  drawHourglassOwlPainter,
  drawSilkSpiderPainter,
} from './boss/lanternSprites';
import {
  drawGildedStagPainter,
  drawHornetQueenPainter,
  drawMistWolfPainter,
  drawStoneTortoisePainter,
} from './boss/moonVineSprites';
import {
  drawBrambleHedgehogPainter,
  drawMerchantBadgerPainter,
  drawPondToadPainter,
} from './boss/orchardSprites';
import type { BossPose } from './boss/sharedSprites';
import { drawFrostBearPainter, drawStormHeronPainter } from './boss/starPondSprites';
import { drawCursedScarecrowPainter, drawIronMolePainter } from './boss/stormWoodSprites';
import { drawBarnRamPainter } from './boss/ramSprite';
import {
  drawAmberMarmotPainter,
  drawCopperFoxPainter,
  drawGoldenCrowPainter,
  drawGranaryRatKingPainter,
  drawOrchardBoarPainter,
} from './boss/valleySprites';
import type { PixelPainter } from './pixelPainter';

export type { BossPose };

const BOSS_PAINTERS: Record<BossId, (pose: BossPose) => PixelPainter> = {
  amber_marmot: drawAmberMarmotPainter,
  barn_ram: drawBarnRamPainter,
  orchard_boar: drawOrchardBoarPainter,
  copper_fox: drawCopperFoxPainter,
  golden_crow: drawGoldenCrowPainter,
  granary_rat_king: drawGranaryRatKingPainter,
  bramble_hedgehog: drawBrambleHedgehogPainter,
  pond_toad: drawPondToadPainter,
  merchant_badger: drawMerchantBadgerPainter,
  ember_salamander: drawEmberSalamanderPainter,
  silk_spider: drawSilkSpiderPainter,
  hourglass_owl: drawHourglassOwlPainter,
  gilded_stag: drawGildedStagPainter,
  stone_tortoise: drawStoneTortoisePainter,
  mist_wolf: drawMistWolfPainter,
  hornet_queen: drawHornetQueenPainter,
  iron_mole: drawIronMolePainter,
  cursed_scarecrow: drawCursedScarecrowPainter,
  storm_heron: drawStormHeronPainter,
  frost_bear: drawFrostBearPainter,
  amber_dragon: drawAmberDragonPainter,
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
