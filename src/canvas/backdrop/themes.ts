/** Colours and scenery of each zone. The landscape follows the crop that grows on the wave. */
import { CROP_ORDER, CROPS, getWaveCropShare } from '../../engine/config';
import type { CropId } from '../../engine/types';
import type { TreeKind } from '../sprites/landmarks';

const VAL_DORE = {
  skyTop: '#5aa2d4',
  skyMid: '#b8ddb8',
  skyLow: '#fae7be',
  orb: '#fff5c2',
  halo: '#ffe891',
  cloud: '#fff9eb',
  hillFar: '#698d8a',
  hillMid: '#679964',
  hillNear: '#5c8f4b',
  village: '#587875',
  window: '#ffe38f',
  ridgeDark: '#386330',
  ridgeLight: '#4d823f',
  mist: '#fff4d4',
  meadow: '#78a34c',
  meadowDark: '#6a9441',
  yard: '#6f9c45',
  yardDark: '#618c3a',
  yardLight: '#7eab50',
  pathEdge: '#ba955d',
  path: '#dbbc86',
  bank: '#ba955d',
  waterDark: '#2e7ba6',
  water: '#4fa9d4',
  fence: '#4a2e1a',
  fenceLight: '#c7925b',
  grass: '#527a30',
  flowerA: '#fff4b8',
  flowerB: '#ffccb8',
  /** Laid over the soil and wild plants, so that they belong to the hour of the day. */
  shade: '#78a34c',
};

export type Palette = Record<keyof typeof VAL_DORE, string>;

/** Small lights and leaves in the air around the field. */
interface Motes {
  color: string;
  count: number;
  motion: 'rise' | 'fall' | 'hover';
  glow: boolean;
}

interface ZoneScene {
  tree: TreeKind;
  sky: 'day' | 'dusk' | 'night' | 'storm';
  motes: Motes;
  /** How much `shade` covers the soil and wild plants, from 0 to 1. */
  shadeStrength: number;
}

export interface ZoneTheme extends ZoneScene {
  key: string;
  crop: CropId;
  colors: Palette;
}

const PALETTES: Record<CropId, Palette> = {
  wheat: VAL_DORE,
  apple: {
    ...VAL_DORE,
    skyTop: '#5287bf',
    skyMid: '#e6c79a',
    skyLow: '#ffc98a',
    orb: '#fff0b8',
    halo: '#ffca70',
    cloud: '#ffeed8',
    hillFar: '#8a8a7c',
    hillMid: '#8b9450',
    hillNear: '#7a8b3c',
    ridgeDark: '#5b6a28',
    ridgeLight: '#8a9a3a',
    meadow: '#8ea144',
    meadowDark: '#7d9038',
    yard: '#84983e',
    yardDark: '#748833',
    yardLight: '#95a94b',
    grass: '#66782b',
    flowerA: '#ffb199',
    flowerB: '#ffe3b0',
    shade: '#b08a3a',
  },
  berry: {
    ...VAL_DORE,
    skyTop: '#6f8fc8',
    skyMid: '#c9bfe0',
    skyLow: '#f6dbe2',
    orb: '#fffaf0',
    halo: '#f3dcff',
    cloud: '#f7f0ff',
    hillFar: '#7d8aa8',
    hillMid: '#5f8a80',
    hillNear: '#4a7c62',
    village: '#66738f',
    ridgeDark: '#2c5a48',
    ridgeLight: '#417a5c',
    mist: '#f0e6ff',
    meadow: '#5b9064',
    meadowDark: '#4d8058',
    yard: '#54885d',
    yardDark: '#477850',
    yardLight: '#65996c',
    pathEdge: '#9c8568',
    path: '#c4ab8c',
    grass: '#36684a',
    flowerA: '#d9b8ff',
    flowerB: '#bfeaff',
    shade: '#4f7a80',
  },
  pumpkin: {
    ...VAL_DORE,
    skyTop: '#3a2a5c',
    skyMid: '#a4506a',
    skyLow: '#f59650',
    orb: '#ffcf80',
    halo: '#ff9a4a',
    cloud: '#c87a7e',
    hillFar: '#5e4668',
    hillMid: '#54445a',
    hillNear: '#4a4a48',
    village: '#46365a',
    window: '#ffc04a',
    ridgeDark: '#2f2a3a',
    ridgeLight: '#4a3c4a',
    mist: '#ffb27a',
    meadow: '#5c6440',
    meadowDark: '#4f5738',
    yard: '#565f3d',
    yardDark: '#495135',
    yardLight: '#666e48',
    pathEdge: '#7a5a44',
    path: '#a37e5c',
    bank: '#6e5240',
    waterDark: '#3b4a78',
    water: '#6a6f9c',
    fence: '#35211a',
    fenceLight: '#a3714a',
    grass: '#3f4a2c',
    flowerA: '#ffb45e',
    flowerB: '#e8d0a0',
    shade: '#4a3350',
  },
  grape: {
    ...VAL_DORE,
    skyTop: '#101a44',
    skyMid: '#2b3f7c',
    skyLow: '#6a7cba',
    orb: '#f6f4e2',
    halo: '#a9c1ff',
    cloud: '#4a5c96',
    hillFar: '#34477e',
    hillMid: '#2c4470',
    hillNear: '#284660',
    village: '#223260',
    window: '#ffe28a',
    ridgeDark: '#1c2f4c',
    ridgeLight: '#2c4866',
    mist: '#8fa6e0',
    meadow: '#365e66',
    meadowDark: '#2f535c',
    yard: '#335a62',
    yardDark: '#2b4d56',
    yardLight: '#3f6a70',
    pathEdge: '#5c5a72',
    path: '#84809a',
    bank: '#51506a',
    waterDark: '#1f3f80',
    water: '#3e68b4',
    fence: '#251f34',
    fenceLight: '#84759a',
    grass: '#24464c',
    flowerA: '#b8ccff',
    flowerB: '#e6e0ff',
    shade: '#24386c',
  },
  mushroom: {
    ...VAL_DORE,
    skyTop: '#152c3c',
    skyMid: '#2c5a62',
    skyLow: '#6fa394',
    orb: '#d8f5e4',
    halo: '#8fe8d4',
    cloud: '#26444e',
    hillFar: '#2f5560',
    hillMid: '#28504f',
    hillNear: '#234840',
    village: '#234450',
    window: '#fff27a',
    ridgeDark: '#143530',
    ridgeLight: '#23524a',
    mist: '#9fd8c8',
    meadow: '#32604e',
    meadowDark: '#2a5344',
    yard: '#2f5b4a',
    yardDark: '#274d3f',
    yardLight: '#3a6b57',
    pathEdge: '#54544a',
    path: '#7c7a68',
    bank: '#474a40',
    waterDark: '#165a62',
    water: '#2f8a8c',
    fence: '#1f2622',
    fenceLight: '#7a7258',
    grass: '#1f4638',
    flowerA: '#b6fff2',
    flowerB: '#fff27a',
    shade: '#17444a',
  },
  lotus: {
    ...VAL_DORE,
    skyTop: '#1c1244',
    skyMid: '#4c2f7c',
    skyLow: '#c274a8',
    orb: '#fff2fa',
    halo: '#ff9bd6',
    cloud: '#6e4a96',
    hillFar: '#50408a',
    hillMid: '#3f3c7a',
    hillNear: '#33406c',
    village: '#3a2c6a',
    window: '#ffd977',
    ridgeDark: '#262858',
    ridgeLight: '#3c4478',
    mist: '#e09ac8',
    meadow: '#37606e',
    meadowDark: '#305462',
    yard: '#355c6a',
    yardDark: '#2d4f5e',
    yardLight: '#426d78',
    pathEdge: '#5e4a6a',
    path: '#927a98',
    bank: '#4c4468',
    waterDark: '#2a3a86',
    water: '#5560b8',
    fence: '#271a3a',
    fenceLight: '#9a7aa4',
    grass: '#234a58',
    flowerA: '#ff9bd6',
    flowerB: '#ffe37a',
    shade: '#2f2c70',
  },
};

const SCENES: Record<CropId, ZoneScene> = {
  wheat: { tree: 'terroir', sky: 'day', shadeStrength: 0, motes: { color: '#fff4b8', count: 6, motion: 'rise', glow: false } },
  apple: { tree: 'terroir', sky: 'day', shadeStrength: 0.14, motes: { color: '#ffa05e', count: 8, motion: 'fall', glow: false } },
  berry: { tree: 'terroir', sky: 'day', shadeStrength: 0.2, motes: { color: '#e4f6ff', count: 8, motion: 'hover', glow: false } },
  pumpkin: { tree: 'golden', sky: 'dusk', shadeStrength: 0.36, motes: { color: '#ffb040', count: 9, motion: 'hover', glow: true } },
  grape: { tree: 'celestial', sky: 'night', shadeStrength: 0.46, motes: { color: '#e9f0a0', count: 10, motion: 'hover', glow: true } },
  mushroom: { tree: 'storm', sky: 'storm', shadeStrength: 0.42, motes: { color: '#8ffbe6', count: 11, motion: 'rise', glow: true } },
  lotus: { tree: 'celestial', sky: 'night', shadeStrength: 0.42, motes: { color: '#ffd9f0', count: 10, motion: 'rise', glow: true } },
};

function parseHex(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** `r, g, b` of a colour, for halos and translucent layers. */
export function toRgb(hex: string): string {
  return parseHex(hex).join(', ');
}

export function mixHex(from: string, to: string, t: number): string {
  if (t <= 0) return from;
  const a = parseHex(from);
  const b = parseHex(to);
  const mixed = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `#${mixed.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function mixPalettes(from: Palette, to: Palette, t: number): Palette {
  const out = { ...from };
  let key: keyof Palette;
  for (key in from) out[key] = mixHex(from[key], to[key], t);
  return out;
}

/** How far the light of the next zone reaches on the waves that announce it. */
const ANNOUNCE_BLEND = 0.35;
const themes = new Map<string, ZoneTheme>();

/** The zone of a wave keeps the scenery of its crop, and takes the light of the next one near its end. */
export function getZoneTheme(wave: number): ZoneTheme {
  let index = 0;
  while (index + 1 < CROP_ORDER.length && wave >= CROPS[CROP_ORDER[index + 1]].startWave) index += 1;
  const crop = CROP_ORDER[index];
  const next = CROP_ORDER[index + 1];
  const announced = next !== undefined && getWaveCropShare(wave, next) > 0;
  const key = announced ? `${crop}>${next}` : crop;

  let theme = themes.get(key);
  if (!theme) {
    const colors = announced ? mixPalettes(PALETTES[crop], PALETTES[next], ANNOUNCE_BLEND) : PALETTES[crop];
    theme = { ...SCENES[crop], key, crop, colors };
    themes.set(key, theme);
  }
  return theme;
}

const tones = new Map<string, string>();

/** A daylight colour as it looks in this zone. */
export function toneIn(theme: ZoneTheme, hex: string, share = 1): string {
  const strength = theme.shadeStrength * share;
  if (strength <= 0) return hex;
  const key = `${theme.key}:${share}:${hex}`;
  let tone = tones.get(key);
  if (!tone) {
    tone = mixHex(hex, theme.colors.shade, strength);
    tones.set(key, tone);
  }
  return tone;
}
