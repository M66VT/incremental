import { STUN_SECONDS, WEAK_POINT_MULTIPLIER } from '../../engine/config/bossFights';
import type { BossId, BossOutlook } from '../../engine/types';

/** Shared by the arena loop and its panels. */
export type FightPhase = 'idle' | 'fighting' | 'victory' | 'defeat';

export interface FightResult {
  stars: number;
  previousStars: number;
  firstWin: boolean;
  /** Share of the boss HP still standing. */
  hpLeft: number;
  zoneHits: number;
}

/** Colour code for the odds: green within reach, amber tight, red out of reach. */
export const OUTLOOK_STYLES: Record<BossOutlook, { button: string; text: string; label: string }> = {
  ready: { button: 'ui-btn-buy', text: 'text-[var(--ui-text-gain)]', label: 'à ta portée' },
  tight: { button: 'ui-btn-amber', text: 'text-[#8a5209]', label: 'serré' },
  outmatched: { button: 'ui-btn-danger', text: 'text-[var(--ui-text-short)]', label: 'trop fort' },
};

/** One tip per boss: what is new, or what makes it special. */
export const BOSS_TIPS: Record<BossId, string> = {
  amber_marmot: `Glisse le pouce sur les points dorés : dégâts ×${WEAK_POINT_MULTIPLIER}.`,
  barn_ram: 'Vise le point doré. À mi-combat, il se balance : suis-le.',
  orchard_boar: `Sors des zones rouges avant le choc, ou ton pouce est étourdi ${String(STUN_SECONDS).replace('.', ',')} s.`,
  copper_fox: 'Les points violets sont des leurres : ils vident la jauge.',
  golden_crow: 'Attrape les cœurs verts avant qu’il les avale.',
  granary_rat_king: 'Brise sa garde : les points dorés l’usent trois fois plus vite.',
  bramble_hedgehog: 'Quand les épines jaillissent, reste dans le cercle vert.',
  pond_toad: 'Il saute : suis-le, et intercepte ses repas.',
  merchant_badger: 'Retiens la vraie marchandise avant qu’il mélange tout.',
  ember_salamander: 'Le feu suit ton pouce : ne reste jamais au même endroit.',
  silk_spider: 'Coupe les fils dans l’ordre : 1, 2, 3.',
  hourglass_owl: 'Les heures tournent : frappe-les dans l’ordre.',
  gilded_stag: 'Vise les bois, et écarte-toi de la charge.',
  stone_tortoise: 'Brise la carapace, et garde un œil sur le sol.',
  mist_wolf: 'Suis le vrai point des yeux quand la brume se lève.',
  hornet_queen: 'Bouge sans cesse, et prive-la de son miel.',
  iron_mole: 'Elle change de trou : frappe vite à chaque sortie.',
  cursed_scarecrow: 'Un seul point est vrai. Regarde bien au début.',
  storm_heron: 'La foudre tombe trois fois de suite.',
  frost_bear: 'Une patte, puis l’autre : change de côté au bon moment.',
  amber_dragon: 'Les écailles, le souffle, puis le cœur.',
};
