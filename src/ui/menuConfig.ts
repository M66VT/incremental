import type { CSSProperties } from 'react';
import { HERBARIUM_UNLOCK_WAVE } from '../engine/config';
import type { MenuIconId, MenuThemeId } from '../engine/types';

export type HubSectionId = 'season' | 'permanent' | 'misc';

export interface MenuTileStyle {
  id: MenuIconId;
  label: string;
  section: HubSectionId;
  unlockHint?: string;
  cardBg: string;
  borderColor: string;
  headerBg: string;
  patternStyle: CSSProperties;
}

export const MENU_TILES: MenuTileStyle[] = [
  {
    id: 'bench',
    label: 'Établi',
    section: 'season',
    cardBg: 'from-[#6ea84c] via-[#548a36] to-[#3d6b24]',
    borderColor: 'border-[#1d380e]',
    headerBg: 'from-[#4d7d31] to-[#385e22]',
    patternStyle: {
      backgroundImage:
        'repeating-linear-gradient(135deg, rgba(255,255,255,0.08) 0 6px, transparent 6px 14px)',
    },
  },
  {
    id: 'obelisk',
    label: 'Obélisque',
    section: 'permanent',
    cardBg: 'from-[#757a8c] via-[#565a6b] to-[#393c4a]',
    borderColor: 'border-[#1c1d26]',
    headerBg: 'from-[#525669] to-[#363947]',
    patternStyle: {
      backgroundImage:
        'repeating-linear-gradient(45deg, rgba(255,224,102,0.12) 0 5px, transparent 5px 13px)',
    },
  },
  {
    id: 'mill',
    label: 'Moulin',
    section: 'permanent',
    unlockHint: 'Boss #1 — Menhir du Sillon',
    cardBg: 'from-[#eb9f3e] via-[#cc7b23] to-[#a35c12]',
    borderColor: 'border-[#542b06]',
    headerBg: 'from-[#ba6d1c] to-[#8f5010]',
    patternStyle: {
      backgroundImage: 'radial-gradient(rgba(255,244,210,0.18) 1.5px, transparent 1.5px)',
      backgroundSize: '11px 11px',
    },
  },
  {
    id: 'market',
    label: 'Marché',
    section: 'season',
    unlockHint: 'Boss #2 — Gardien des Halles',
    cardBg: 'from-[#de5f43] via-[#ba442b] to-[#912e1a]',
    borderColor: 'border-[#4a1409]',
    headerBg: 'from-[#ad3c24] to-[#822916]',
    patternStyle: {
      backgroundImage:
        'repeating-linear-gradient(90deg, rgba(255,245,222,0.11) 0 9px, transparent 9px 18px)',
    },
  },
  {
    id: 'milestones',
    label: 'Paliers',
    section: 'season',
    unlockHint: 'Boss #2 — Gardien des Halles',
    cardBg: 'from-[#3e92b5] via-[#2b708f] to-[#1c506b]',
    borderColor: 'border-[#0c2938]',
    headerBg: 'from-[#286885] to-[#1b4b63]',
    patternStyle: {
      backgroundImage:
        'linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)',
      backgroundSize: '12px 12px',
    },
  },
  {
    id: 'amber',
    label: 'Ambre',
    section: 'permanent',
    unlockHint: 'Boss #3 — Stèle d’Ambre',
    cardBg: 'from-[#f5b433] via-[#d98014] to-[#a65208]',
    borderColor: 'border-[#522403]',
    headerBg: 'from-[#c76e0e] to-[#8c4405]',
    patternStyle: {
      backgroundImage:
        'repeating-linear-gradient(60deg, rgba(255,245,196,0.15) 0 5px, transparent 5px 13px)',
    },
  },
  {
    id: 'fairs',
    label: 'Foires',
    section: 'permanent',
    unlockHint: 'Boss #4 — Totem des Gerbes',
    cardBg: 'from-[#f5c447] via-[#d99d21] to-[#b3780e]',
    borderColor: 'border-[#543604]',
    headerBg: 'from-[#c78c16] to-[#99680b]',
    patternStyle: {
      backgroundImage:
        'repeating-linear-gradient(-45deg, rgba(255,252,224,0.18) 0 5px, transparent 5px 12px)',
    },
  },
  {
    id: 'prestige',
    label: 'Ascension',
    section: 'permanent',
    unlockHint: 'Boss #5 — Obélisque d’Ascension',
    cardBg: 'from-[#625ac2] via-[#453d9c] to-[#2c2570]',
    borderColor: 'border-[#15103b]',
    headerBg: 'from-[#3e378c] to-[#2a2366]',
    patternStyle: {
      backgroundImage: 'radial-gradient(rgba(186,242,255,0.24) 1.5px, transparent 1.5px)',
      backgroundSize: '14px 14px',
    },
  },
  {
    id: 'seasons',
    label: 'Saisons',
    section: 'permanent',
    unlockHint: '1ère Ascension',
    cardBg: 'from-[#42a896] via-[#2b7d70] to-[#1b544b]',
    borderColor: 'border-[#0c2b26]',
    headerBg: 'from-[#2d7d70] to-[#1b544b]',
    patternStyle: {
      backgroundImage:
        'repeating-linear-gradient(135deg, rgba(255,255,255,0.08) 0 6px, transparent 6px 14px)',
    },
  },
  {
    id: 'almanac',
    label: 'Almanach',
    section: 'permanent',
    unlockHint: 'Boss #5 — Obélisque d’Ascension',
    cardBg: 'from-[#935ec7] via-[#703fa1] to-[#51277a]',
    borderColor: 'border-[#260e3d]',
    headerBg: 'from-[#693a96] to-[#4b2570]',
    patternStyle: {
      backgroundImage: 'radial-gradient(rgba(240,220,255,0.18) 1.5px, transparent 1.5px)',
      backgroundSize: '12px 12px',
    },
  },
  {
    id: 'herbarium',
    label: 'Herbier',
    section: 'permanent',
    unlockHint: `Boss #7 ou Vague ${HERBARIUM_UNLOCK_WAVE}`,
    cardBg: 'from-[#3fa891] via-[#2b8270] to-[#1c5e50]',
    borderColor: 'border-[#0b2b24]',
    headerBg: 'from-[#287867] to-[#1a574a]',
    patternStyle: {
      backgroundImage:
        'repeating-linear-gradient(45deg, rgba(255,255,255,0.08) 0 4px, transparent 4px 11px)',
    },
  },
  {
    id: 'settings',
    label: 'Options',
    section: 'misc',
    cardBg: 'from-[#7d5e43] via-[#614731] to-[#473322]',
    borderColor: 'border-[#21150b]',
    headerBg: 'from-[#5c422c] to-[#402d1d]',
    patternStyle: {
      backgroundImage:
        'repeating-linear-gradient(0deg, rgba(255,235,205,0.07) 0 2px, transparent 2px 8px)',
    },
  },
];

export const TILE_BY_ID: Record<MenuIconId, MenuTileStyle> = MENU_TILES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<MenuIconId, MenuTileStyle>,
);

export const HUB_SECTIONS: { id: HubSectionId; label: string }[] = [
  { id: 'season', label: 'Cette Saison' },
  { id: 'permanent', label: 'Permanent' },
  { id: 'misc', label: 'Autres' },
];

// Translucent Obelisk-style dark scrims so the live farm stays subtly visible behind!
export const HUB_THEMES: Record<
  MenuThemeId,
  {
    name: string;
    swatch: string;
    scrimBg: string;
    ribbonBg: string;
    labelColor: string;
    hintBg: string;
  }
> = {
  parchment: {
    name: 'Ambre',
    swatch: '#d98a36',
    scrimBg: 'bg-[#1c130d]/84 backdrop-blur-[1.5px]',
    ribbonBg: 'bg-[#6b4226]/90 border-[#c9843e]/75 text-[#fff4dc]',
    labelColor: 'text-[#faf1e1]',
    hintBg: 'bg-[#291a10]/88 border-[#7a4f2d] text-[#ebcfa4]',
  },
  oak: {
    name: 'Chêne',
    swatch: '#4a3220',
    scrimBg: 'bg-[#140e0a]/85 backdrop-blur-[1.5px]',
    ribbonBg: 'bg-[#573d2c]/85 border-[#7a5842]/60 text-[#f7ebda]',
    labelColor: 'text-[#f5e7cf]',
    hintBg: 'bg-[#241912]/85 border-[#5c4432] text-[#dbc29e]',
  },
  starlight: {
    name: 'Étoilé',
    swatch: '#273859',
    scrimBg: 'bg-[#0e1526]/86 backdrop-blur-[1.5px]',
    ribbonBg: 'bg-[#2c3f63]/85 border-[#4c699c]/60 text-[#e6f2ff]',
    labelColor: 'text-[#e3f1ff]',
    hintBg: 'bg-[#19243b]/85 border-[#3d537d] text-[#bfd9f5]',
  },
};

export const THEME_CYCLE: MenuThemeId[] = ['parchment', 'oak', 'starlight'];

// Upgrade screens rendered with sleek dark-inset slim rows over the live translucent farm
export const DARK_SCRIM_SCREENS = new Set<MenuIconId>([
  'bench',
  'obelisk',
  'mill',
  'market',
  'seasons',
  'almanac',
  'amber',
]);
