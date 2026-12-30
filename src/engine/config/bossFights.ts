/** What each Boss does during its fight. See `bossFightRules.ts` for the units and the rules. */
import type { BossId } from '../types';
import type { BossFightConfig } from './bossFightRules';
import { BODY_SPOTS, CLOCK_SPOTS } from './bossSpots';

export * from './bossFightRules';

export const BOSS_FIGHTS: Record<BossId, BossFightConfig> = {
  // --- Lessons: one new idea each, met alone once the fight is under way ---
  amber_marmot: {
    region: 'orchard',
    rupture: { hits: 12, multiplier: 3 },
    phases: [
      { below: 1, weak: { count: 1, hits: 5, gap: 0.3, life: 6, spots: BODY_SPOTS.amber_marmot, radius: 0.19 } },
      { below: 0.5, weak: { count: 2, hits: 4, gap: 0.3, life: 6, spots: BODY_SPOTS.amber_marmot, radius: 0.19 } },
    ],
  },
  // Lowers its head behind the gate: strike the weak points as they move
  barn_ram: {
    region: 'orchard',
    rupture: { hits: 12, multiplier: 3 },
    phases: [
      { below: 1, weak: { count: 1, hits: 5, gap: 0.3, life: 5, spots: BODY_SPOTS.barn_ram, radius: 0.17 } },
      {
        below: 0.5,
        weak: { count: 1, hits: 5, gap: 0.25, life: 5, spots: BODY_SPOTS.barn_ram, radius: 0.17 },
        roam: { kind: 'sway', range: 0.12, every: 5 },
      },
    ],
  },
  // Charges straight through the thumb
  orchard_boar: {
    region: 'orchard',
    rupture: { hits: 12, multiplier: 3 },
    phases: [
      { below: 1, weak: { count: 1, hits: 5, gap: 0.3, life: 5, spots: BODY_SPOTS.orchard_boar, radius: 0.19 } },
      {
        below: 0.85,
        weak: { count: 1, hits: 5, gap: 0.3, life: 5, spots: BODY_SPOTS.orchard_boar, radius: 0.19 },
        zones: [{ shape: { kind: 'band', half: 0.2, direction: 'row' }, every: 7, aim: 'mix', telegraph: 1.2 }],
      },
      {
        below: 0.5,
        weak: { count: 1, hits: 5, gap: 0.25, life: 5, spots: BODY_SPOTS.orchard_boar, radius: 0.19 },
        zones: [{ shape: { kind: 'band', half: 0.2, direction: 'row' }, every: 6, aim: 'mix', telegraph: 1.1 }],
      },
    ],
  },
  // False gleams
  copper_fox: {
    region: 'orchard',
    rupture: { hits: 12, multiplier: 3 },
    phases: [
      { below: 1, weak: { count: 1, hits: 5, gap: 0.3, life: 5, spots: BODY_SPOTS.copper_fox } },
      { below: 0.85, weak: { count: 1, hits: 5, gap: 0.3, life: 5, spots: BODY_SPOTS.copper_fox, decoys: 1 } },
      {
        below: 0.5,
        weak: { count: 1, hits: 5, gap: 0.25, life: 5, spots: BODY_SPOTS.copper_fox, decoys: 2 },
        roam: { kind: 'sway', range: 0.14, every: 5 },
      },
    ],
  },
  // Steals grain back
  golden_crow: {
    region: 'orchard',
    rupture: { hits: 12, multiplier: 3 },
    phases: [
      { below: 1, weak: { count: 1, hits: 5, gap: 0.3, life: 5, spots: BODY_SPOTS.golden_crow, radius: 0.15 } },
      {
        below: 0.85,
        weak: { count: 1, hits: 5, gap: 0.3, life: 5, spots: BODY_SPOTS.golden_crow, radius: 0.15 },
        morsels: { every: 6, count: 2, heal: 0.01 },
      },
      {
        below: 0.5,
        weak: { count: 2, hits: 4, gap: 0.3, life: 6, spots: BODY_SPOTS.golden_crow, radius: 0.15 },
        morsels: { every: 5, count: 3, heal: 0.01 },
      },
    ],
  },
  // Hides behind flour sacks
  granary_rat_king: {
    region: 'orchard',
    rupture: { hits: 13, multiplier: 3 },
    phases: [
      { below: 1, weak: { count: 1, hits: 5, gap: 0.3, life: 5, spots: BODY_SPOTS.granary_rat_king } },
      {
        below: 0.85,
        weak: { count: 1, hits: 5, gap: 0.3, life: 5, spots: BODY_SPOTS.granary_rat_king },
        guard: { hits: 9, every: 6 },
      },
      {
        below: 0.5,
        weak: { count: 2, hits: 4, gap: 0.3, life: 6, spots: BODY_SPOTS.granary_rat_king },
        guard: { hits: 10, every: 5 },
      },
    ],
  },

  // --- Two ideas at once ---
  // Rolls up, then shoots spikes all around: come close
  bramble_hedgehog: {
    region: 'orchard',
    rupture: { hits: 13, multiplier: 3 },
    phases: [
      {
        below: 1,
        weak: { count: 1, hits: 4, gap: 0.25, life: 5, spots: BODY_SPOTS.bramble_hedgehog },
        guard: { hits: 10, every: 6 },
        zones: [{ shape: { kind: 'ring', radius: 0.3 }, every: 7, aim: 'body' }],
      },
      {
        below: 0.5,
        weak: { count: 2, hits: 4, gap: 0.25, life: 6, spots: BODY_SPOTS.bramble_hedgehog },
        guard: { hits: 11, every: 5 },
        zones: [
          { shape: { kind: 'ring', radius: 0.28 }, every: 6, aim: 'body' },
          { shape: { kind: 'circle', radius: 0.26 }, every: 8, aim: 'thumb' },
        ],
      },
    ],
  },
  // Jumps around, gulps flies
  pond_toad: {
    region: 'orchard',
    rupture: { hits: 13, multiplier: 3 },
    phases: [
      {
        below: 1,
        weak: { count: 1, hits: 5, gap: 0.25, life: 5, spots: BODY_SPOTS.pond_toad },
        roam: { kind: 'hop', range: 0.3, every: 4 },
        morsels: { every: 6, count: 2, heal: 0.01 },
      },
      {
        below: 0.5,
        weak: { count: 2, hits: 3, gap: 0.25, life: 5, spots: BODY_SPOTS.pond_toad },
        roam: { kind: 'hop', range: 0.34, every: 3.2 },
        morsels: { every: 5.5, count: 2, heal: 0.01 },
        zones: [{ shape: { kind: 'circle', radius: 0.3 }, every: 6, aim: 'mix' }],
      },
    ],
  },
  // Counterfeit goods, and a stall to break
  merchant_badger: {
    region: 'orchard',
    rupture: { hits: 11, multiplier: 3 },
    phases: [
      {
        below: 1,
        weak: { count: 1, hits: 5, gap: 0.25, life: 5, spots: BODY_SPOTS.merchant_badger, decoys: 2 },
        guard: { hits: 11, every: 6 },
      },
      {
        below: 0.5,
        weak: { count: 1, hits: 4, gap: 0.2, life: 5, spots: BODY_SPOTS.merchant_badger, decoys: 2, disguiseAfter: 1 },
        guard: { hits: 11, every: 5.5 },
      },
    ],
  },
  // Fire follows the thumb
  ember_salamander: {
    region: 'orchard',
    rupture: { hits: 13, multiplier: 3 },
    phases: [
      {
        below: 1,
        weak: { count: 1, hits: 5, gap: 0.25, life: 6, spots: CLOCK_SPOTS, radius: 0.15, motion: { kind: 'orbit', speed: 0.5 } },
        zones: [{ shape: { kind: 'circle', radius: 0.27 }, every: 7, aim: 'mix', count: 2, stagger: 0.7 }],
      },
      {
        below: 0.5,
        weak: { count: 2, hits: 4, gap: 0.25, life: 6, spots: CLOCK_SPOTS, radius: 0.15, motion: { kind: 'orbit', speed: 0.7 } },
        zones: [{ shape: { kind: 'circle', radius: 0.28 }, every: 6.5, aim: 'mix', count: 3, stagger: 0.6 }],
      },
    ],
  },
  // Cut the threads in order
  silk_spider: {
    region: 'garden',
    rupture: { hits: 12, multiplier: 3 },
    phases: [
      { below: 1, weak: { count: 3, hits: 2, gap: 0.2, life: 7, spots: BODY_SPOTS.silk_spider, ordered: true } },
      {
        below: 0.6,
        weak: { count: 4, hits: 2, gap: 0.2, life: 8, spots: BODY_SPOTS.silk_spider, ordered: true },
        zones: [{ shape: { kind: 'band', half: 0.14, direction: 'diagonal' }, every: 5, aim: 'mix', count: 2, stagger: 0.5 }],
      },
    ],
  },
  // The hours turn, then the hand falls
  hourglass_owl: {
    region: 'garden',
    rupture: { hits: 14, multiplier: 3 },
    phases: [
      {
        below: 1,
        weak: { count: 3, hits: 2, gap: 0.3, life: 8, spots: CLOCK_SPOTS, ordered: true, motion: { kind: 'orbit', speed: 0.45 } },
        zones: [{ shape: { kind: 'band', half: 0.16, direction: 'column' }, every: 7, aim: 'mix' }],
      },
      {
        below: 0.5,
        weak: { count: 3, hits: 2, gap: 0.2, life: 8, spots: CLOCK_SPOTS, ordered: true, motion: { kind: 'orbit', speed: -0.8 } },
        zones: [
          { shape: { kind: 'band', half: 0.16, direction: 'column' }, every: 7, aim: 'mix' },
          { shape: { kind: 'band', half: 0.16, direction: 'row' }, every: 7, aim: 'random' },
        ],
      },
    ],
  },
  // Antlers to follow while it paces, and its charge
  gilded_stag: {
    region: 'garden',
    rupture: { hits: 14, multiplier: 3 },
    phases: [
      {
        below: 1,
        weak: { count: 2, hits: 4, gap: 0.25, life: 6, spots: BODY_SPOTS.gilded_stag },
        roam: { kind: 'sway', range: 0.26, every: 5 },
        zones: [{ shape: { kind: 'band', half: 0.24, direction: 'column' }, every: 6, aim: 'mix' }],
      },
      {
        below: 0.5,
        weak: { count: 3, hits: 2, gap: 0.25, life: 7, spots: BODY_SPOTS.gilded_stag, ordered: true },
        roam: { kind: 'sway', range: 0.3, every: 4 },
        zones: [{ shape: { kind: 'band', half: 0.24, direction: 'column' }, every: 5, aim: 'mix', count: 2, stagger: 0.7 }],
      },
    ],
  },

  // --- Three ideas and more ---
  // A shell, and the ground that shakes
  stone_tortoise: {
    region: 'vineyard',
    rupture: { hits: 14, multiplier: 3 },
    phases: [
      {
        below: 1,
        weak: { count: 1, hits: 5, gap: 0.25, life: 6, spots: BODY_SPOTS.stone_tortoise },
        guard: { hits: 11, every: 5 },
        zones: [{ shape: { kind: 'ring', radius: 0.34 }, every: 8, aim: 'random' }],
      },
      {
        below: 0.5,
        weak: { count: 2, hits: 4, gap: 0.25, life: 6, spots: BODY_SPOTS.stone_tortoise },
        guard: { hits: 12, every: 4.5 },
        zones: [
          { shape: { kind: 'ring', radius: 0.32 }, every: 8, aim: 'random' },
          { shape: { kind: 'circle', radius: 0.3 }, every: 5.5, aim: 'random', count: 2 },
        ],
      },
    ],
  },
  // Which one is real?
  mist_wolf: {
    region: 'vineyard',
    rupture: { hits: 13, multiplier: 3 },
    phases: [
      {
        below: 1,
        weak: { count: 1, hits: 5, gap: 0.2, life: 6, spots: BODY_SPOTS.mist_wolf, decoys: 2, disguiseAfter: 0.9 },
        roam: { kind: 'hop', range: 0.3, every: 5 },
      },
      {
        below: 0.55,
        weak: { count: 2, hits: 4, gap: 0.2, life: 6, spots: BODY_SPOTS.mist_wolf, decoys: 2, disguiseAfter: 0.8 },
        roam: { kind: 'hop', range: 0.34, every: 4 },
        zones: [{ shape: { kind: 'band', half: 0.15, direction: 'diagonal' }, every: 4.5, aim: 'mix', count: 2, stagger: 0.35 }],
      },
    ],
  },
  // Stings, and workers bringing honey
  hornet_queen: {
    region: 'vineyard',
    rupture: { hits: 14, multiplier: 3 },
    phases: [
      {
        below: 1,
        weak: { count: 2, hits: 3, gap: 0.2, life: 5, spots: BODY_SPOTS.hornet_queen, motion: { kind: 'sway', speed: 2.4 } },
        zones: [{ shape: { kind: 'circle', radius: 0.2 }, every: 8, aim: 'mix', count: 3, stagger: 0.4 }],
        morsels: { every: 7, count: 2, heal: 0.01 },
      },
      {
        below: 0.5,
        weak: { count: 2, hits: 3, gap: 0.15, life: 5, spots: BODY_SPOTS.hornet_queen, motion: { kind: 'sway', speed: 3.2 } },
        zones: [{ shape: { kind: 'circle', radius: 0.2 }, every: 7.5, aim: 'mix', count: 4, stagger: 0.35 }],
        morsels: { every: 6, count: 3, heal: 0.01 },
      },
    ],
  },
  // From one hole to the next, under falling rocks
  iron_mole: {
    region: 'storm',
    size: 1.15,
    rupture: { hits: 13, multiplier: 3 },
    phases: [
      {
        below: 1,
        weak: { count: 1, hits: 5, gap: 0.2, life: 6, spots: BODY_SPOTS.iron_mole },
        roam: { kind: 'hop', range: 0.3, every: 3.6 },
        guard: { hits: 11, every: 6 },
      },
      {
        below: 0.55,
        weak: { count: 2, hits: 4, gap: 0.2, life: 6, spots: BODY_SPOTS.iron_mole },
        roam: { kind: 'hop', range: 0.3, every: 3 },
        guard: { hits: 12, every: 5.5 },
        zones: [{ shape: { kind: 'circle', radius: 0.24 }, every: 5, aim: 'mix', count: 3, stagger: 0.25 }],
      },
    ],
  },
  // Straw look-alikes, crows and its scythe
  cursed_scarecrow: {
    region: 'storm',
    size: 1.15,
    rupture: { hits: 13, multiplier: 3 },
    phases: [
      {
        below: 1,
        weak: { count: 1, hits: 5, gap: 0.2, life: 6, spots: BODY_SPOTS.cursed_scarecrow, decoys: 3, disguiseAfter: 0.9 },
        zones: [{ shape: { kind: 'band', half: 0.22, direction: 'row' }, every: 6, aim: 'mix' }],
      },
      {
        below: 0.55,
        weak: { count: 2, hits: 4, gap: 0.2, life: 6, spots: BODY_SPOTS.cursed_scarecrow, decoys: 2, disguiseAfter: 0.8 },
        zones: [{ shape: { kind: 'band', half: 0.2, direction: 'row' }, every: 6, aim: 'mix' }],
        morsels: { every: 5.5, count: 2, heal: 0.01 },
      },
    ],
  },
  // Lightning in bursts
  storm_heron: {
    region: 'pond',
    size: 1.15,
    rupture: { hits: 13, multiplier: 3 },
    phases: [
      {
        below: 1,
        weak: { count: 3, hits: 2, gap: 0.2, life: 7, spots: BODY_SPOTS.storm_heron, ordered: true },
        zones: [{ shape: { kind: 'band', half: 0.13, direction: 'column' }, every: 7, aim: 'mix', count: 3, stagger: 0.35 }],
      },
      {
        below: 0.5,
        weak: { count: 4, hits: 2, gap: 0.2, life: 7, spots: BODY_SPOTS.storm_heron, ordered: true },
        zones: [
          { shape: { kind: 'band', half: 0.13, direction: 'column' }, every: 6.5, aim: 'mix', count: 3, stagger: 0.3 },
          { shape: { kind: 'circle', radius: 0.26 }, every: 8, aim: 'random', count: 2 },
        ],
        roam: { kind: 'sway', range: 0.2, every: 4 },
      },
    ],
  },
  // Ice armour and huge paws
  frost_bear: {
    region: 'pond',
    size: 1.15,
    rupture: { hits: 13, multiplier: 3 },
    phases: [
      {
        below: 1,
        weak: { count: 2, hits: 4, gap: 0.2, life: 6, spots: BODY_SPOTS.frost_bear },
        guard: { hits: 9, every: 5 },
        zones: [{ shape: { kind: 'band', half: 0.5, direction: 'column' }, every: 10, aim: 'sides', telegraph: 1 }],
      },
      {
        below: 0.5,
        weak: { count: 3, hits: 3, gap: 0.2, life: 7, spots: BODY_SPOTS.frost_bear, ordered: true },
        guard: { hits: 10, every: 4.5 },
        zones: [
          { shape: { kind: 'band', half: 0.5, direction: 'column' }, every: 8.5, aim: 'sides', count: 2, stagger: 1.1 },
          { shape: { kind: 'ring', radius: 0.32 }, every: 14, aim: 'random' },
        ],
      },
    ],
  },
  // Finale: scales, then breath, then heart
  amber_dragon: {
    region: 'pond',
    size: 1.3,
    rupture: { hits: 14, multiplier: 3 },
    phases: [
      {
        below: 1,
        weak: { count: 2, hits: 4, gap: 0.2, life: 6, spots: BODY_SPOTS.amber_dragon },
        guard: { hits: 11, every: 5 },
        zones: [{ shape: { kind: 'circle', radius: 0.26 }, every: 7, aim: 'mix', count: 2, stagger: 0.4 }],
      },
      {
        below: 0.67,
        weak: { count: 1, hits: 5, gap: 0.15, life: 6, spots: BODY_SPOTS.amber_dragon, decoys: 2, disguiseAfter: 0.8 },
        roam: { kind: 'sway', range: 0.12, every: 5 },
        zones: [{ shape: { kind: 'band', half: 0.5, direction: 'column' }, every: 8, aim: 'sides' }],
        morsels: { every: 5.5, count: 3, heal: 0.01 },
      },
      {
        below: 0.34,
        weak: { count: 4, hits: 2, gap: 0.15, life: 7, spots: CLOCK_SPOTS, ordered: true, motion: { kind: 'orbit', speed: 0.6 } },
        zones: [
          { shape: { kind: 'ring', radius: 0.32 }, every: 9, aim: 'random' },
          { shape: { kind: 'circle', radius: 0.26 }, every: 7, aim: 'mix', count: 3, stagger: 0.35 },
        ],
      },
    ],
  },
};
