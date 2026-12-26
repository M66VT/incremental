import {
  CARD_TIER_NAMES,
  CROPS,
  GOODS,
  GRID_SIZE,
  WAVE_MILESTONE_BY_ID,
} from '../engine/config';
import { formatDecimal, formatNumber } from '../engine/format';
import {
  canMillAnythingIdle,
  getActiveCalendarSeason,
  getButterflyCooldownMultiplier,
  getCurrentSeason,
  getWeather,
  isAbundantWave,
  isAmberShakeUnlocked,
  isCompanionUnlocked,
  isWaveMechanicUnlocked,
} from '../engine/simulation';
import type { CropId, GameState, GoodId, SeasonId, VisualEvent } from '../engine/types';
import { getSpriteCanvas, type SpriteId } from './sprites';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity?: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
  pillBg?: string;
}

interface SpellBanner {
  label: string;
  color: string;
  bg: string;
  border: string;
  life: number;
  maxLife: number;
}

interface ChainArc {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
}

interface SlashFx {
  x: number;
  y: number;
  radius: number;
  angle: number;
  color: string;
  life: number;
  maxLife: number;
}

interface RingFx {
  x: number;
  y: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FlyingOrb {
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  endX: number;
  endY: number;
  color: string;
  size: number;
  t: number;
  duration: number;
}

interface TrailPoint {
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

interface AmbientLeaf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  color: string;
  life: number;
  maxLife: number;
}

interface TileFeedback {
  bounce: number; // 0..1
  flash: number; // 0..1
  wetness: number; // 0..1 darkens freshly watered soil!
  spawnPop: number; // 0..1 cascade pop-in when a new wave spawns
}

interface BiomeVisualTheme {
  skyTop: string;
  skyBottom: string;
  mountain: string;
  hillFar: string;
  hillNear: string;
  mistColor: string;
  sunColor: string;
  sunGlow: string;
  lanternGlow: string;
  meadowA: string;
  meadowB: string;
  grassBlade: string;
  pathMain: string;
  pathEdge: string;
  flowerColors: [string, string, string];
  fallowDark: string;
  fallowMid: string;
  fallowTuft: string;
}

const BIOME_THEMES: Record<SeasonId, BiomeVisualTheme> = {
  spring: {
    skyTop: '#5ca3d1',
    skyBottom: '#f7e7c1',
    mountain: '#698d8a',
    hillFar: '#679964',
    hillNear: '#5c8f4b',
    mistColor: 'rgba(255, 244, 212, 0.26)',
    sunColor: '#fff3ba',
    sunGlow: 'rgba(255, 224, 130, 0.32)',
    lanternGlow: 'rgba(255, 206, 92, 0.32)',
    meadowA: '#78a34c',
    meadowB: '#6a9441',
    grassBlade: '#527a30',
    pathMain: '#dbbc86',
    pathEdge: '#ba955d',
    flowerColors: ['#fff4b8', '#ffccb8', '#ffe082'],
    fallowDark: '#517a36',
    fallowMid: '#649145',
    fallowTuft: '#45692c',
  },
  summer: {
    skyTop: '#4c8ec9',
    skyBottom: '#f7ddb0',
    mountain: '#5c8273',
    hillFar: '#6f9653',
    hillNear: '#628c3e',
    mistColor: 'rgba(255, 232, 184, 0.28)',
    sunColor: '#ffe794',
    sunGlow: 'rgba(255, 198, 92, 0.36)',
    lanternGlow: 'rgba(255, 184, 72, 0.36)',
    meadowA: '#82a343',
    meadowB: '#739438',
    grassBlade: '#577829',
    pathMain: '#deb97c',
    pathEdge: '#bd9253',
    flowerColors: ['#ffe46b', '#ff8566', '#fff5d6'],
    fallowDark: '#5a7a30',
    fallowMid: '#6e943e',
    fallowTuft: '#4a6625',
  },
  autumn: {
    skyTop: '#c47952',
    skyBottom: '#fce0b3',
    mountain: '#855b4e',
    hillFar: '#9e7045',
    hillNear: '#8a6839',
    mistColor: 'rgba(255, 219, 168, 0.3)',
    sunColor: '#ffd98a',
    sunGlow: 'rgba(255, 174, 84, 0.4)',
    lanternGlow: 'rgba(255, 196, 82, 0.48)',
    meadowA: '#9e8240',
    meadowB: '#8c7235',
    grassBlade: '#705826',
    pathMain: '#d1a36b',
    pathEdge: '#ad7f49',
    flowerColors: ['#ffd06b', '#e66e4c', '#fae8c8'],
    fallowDark: '#735e2d',
    fallowMid: '#877038',
    fallowTuft: '#5e4b22',
  },
  amber: {
    skyTop: '#a84b32',
    skyBottom: '#f7bd79',
    mountain: '#733e34',
    hillFar: '#8f5035',
    hillNear: '#7d502e',
    mistColor: 'rgba(255, 194, 122, 0.32)',
    sunColor: '#ffd06b',
    sunGlow: 'rgba(255, 158, 66, 0.45)',
    lanternGlow: 'rgba(255, 194, 74, 0.62)',
    meadowA: '#996d38',
    meadowB: '#875e2d',
    grassBlade: '#6b4820',
    pathMain: '#c99259',
    pathEdge: '#a16e3d',
    flowerColors: ['#ffbf52', '#f06243', '#ffe6b3'],
    fallowDark: '#6e4d26',
    fallowMid: '#825d30',
    fallowTuft: '#593d1c',
  },
  twilight: {
    skyTop: '#383461',
    skyBottom: '#a67aa8',
    mountain: '#46406b',
    hillFar: '#4c4b73',
    hillNear: '#47556b',
    mistColor: 'rgba(219, 178, 224, 0.24)',
    sunColor: '#ffe0b8',
    sunGlow: 'rgba(242, 170, 214, 0.32)',
    lanternGlow: 'rgba(255, 208, 102, 0.72)',
    meadowA: '#586275',
    meadowB: '#4b5566',
    grassBlade: '#3b4454',
    pathMain: '#9e8e9c',
    pathEdge: '#7d6f7d',
    flowerColors: ['#e3c9ff', '#c9f0ff', '#ffedb8'],
    fallowDark: '#414b59',
    fallowMid: '#4f5b6b',
    fallowTuft: '#353e4a',
  },
  starlight: {
    skyTop: '#121933',
    skyBottom: '#2d3f6b',
    mountain: '#1d294a',
    hillFar: '#243252',
    hillNear: '#293b57',
    mistColor: 'rgba(130, 186, 245, 0.18)',
    sunColor: '#fff5cc',
    sunGlow: 'rgba(176, 232, 255, 0.28)',
    lanternGlow: 'rgba(255, 212, 105, 0.82)',
    meadowA: '#32435e',
    meadowB: '#2a3a52',
    grassBlade: '#202e42',
    pathMain: '#7a7891',
    pathEdge: '#5e5c73',
    flowerColors: ['#baf2ff', '#dcbdff', '#fff0a6'],
    fallowDark: '#26344a',
    fallowMid: '#31425c',
    fallowTuft: '#1d283b',
  },
};

export class FarmRenderer {
  private particles: Particle[] = [];
  private texts: FloatingText[] = [];
  private arcs: ChainArc[] = [];
  private slashes: SlashFx[] = [];
  private rings: RingFx[] = [];
  private orbs: FlyingOrb[] = [];
  private trail: TrailPoint[] = [];
  private leaves: AmbientLeaf[] = [];
  private tileFx: TileFeedback[] = Array.from({ length: 16 }, () => ({
    bounce: 0,
    flash: 0,
    wetness: 0,
    spawnPop: 0,
  }));
  private rainOverlay = 0;
  private solarDewOverlay = 0;
  private slashOverlay = 0;
  private amberOverlay = 0;
  private spellBanner: SpellBanner | null = null;
  private shakeTime = 0;
  private treeShake = 0;
  private lastButterflyCooldownMult = 1;
  private windmillAngle = 0;
  private elapsed = 0;
  private leafSpawnTimer = 0.8;
  private millPuffTimer = 0.5;

  // Live Golden Butterfly event drifting across the meadow
  private butterfly: {
    active: boolean;
    x: number;
    y: number;
    vx: number;
    baseY: number;
    phase: number;
    cooldown: number;
  } = {
    active: false,
    x: -40,
    y: 120,
    vx: 36,
    baseY: 120,
    phase: 0,
    cooldown: 22,
  };

  // Layout metrics updated every render for accurate touch hit-testing
  private gridX = 0;
  private gridY = 0;
  private tileSize = 48;
  private tileGap = 6;
  private millRect = { x: 0, y: 0, w: 62, h: 62 };
  private treeRect = { x: 0, y: 0, w: 72, h: 72 };

  public addTrailPoint(localX: number, localY: number, reducedMotion: boolean): void {
    if (reducedMotion) return;
    const prev = this.trail[this.trail.length - 1];
    if (prev && Math.hypot(localX - prev.x, localY - prev.y) < 6) return;
    this.trail.push({ x: localX, y: localY, life: 0.17, maxLife: 0.17 });
    if (this.trail.length > 16) this.trail.shift();
  }

  private pushText(t: FloatingText): void {
    this.texts.push(t);
    if (this.texts.length > 36) {
      this.texts.shift();
    }
  }

  public pushEvents(events: VisualEvent[], reducedMotion: boolean): void {
    let waterPopupsThisBatch = 0;
    let normalHitPopupsThisBatch = 0;

    for (const ev of events) {
      if (ev.kind === 'water') {
        const { cx, cy } = this.getTileCenter(ev.tileIndex);
        this.tileFx[ev.tileIndex].bounce = reducedMotion ? 0 : 0.7;
        this.tileFx[ev.tileIndex].wetness = 1;
        if (!reducedMotion) {
          this.rings.push({
            x: cx,
            y: cy + 4,
            maxRadius: this.tileSize * 0.52,
            color: ev.tag === 'regrow' ? '#7cf266' : ev.tag === 'crit_ripen' ? '#ffe066' : '#80dcff',
            life: 0.34,
            maxLife: 0.34,
          });
        }
        if (ev.tag === 'regrow') {
          this.pushText({
            x: cx,
            y: cy - 10,
            vy: -36,
            text: '🌱 REPOUSSE !',
            color: '#b8ff9e',
            pillBg: 'rgba(20, 56, 16, 0.88)',
            life: 1.05,
            maxLife: 1.05,
            scale: 0.96,
          });
        } else if (ev.tag === 'crit_ripen') {
          this.pushText({
            x: cx,
            y: cy - 10,
            vy: -36,
            text: '☀ +MÛR !',
            color: '#ffe885',
            pillBg: 'rgba(74, 46, 8, 0.88)',
            life: 0.95,
            maxLife: 0.95,
            scale: 0.92,
          });
        } else if (waterPopupsThisBatch < 3) {
          waterPopupsThisBatch += 1;
          this.pushText({
            x: cx + (Math.random() - 0.5) * 14,
            y: cy - 8,
            vy: -34,
            text: `+${formatDecimal(ev.amount)}💧`,
            color: '#a8ebff',
            life: 0.65,
            maxLife: 0.65,
            scale: 0.84,
          });
        }
        const count = reducedMotion ? 2 : 7;
        for (let i = 0; i < count; i++) {
          this.particles.push({
            x: cx + (Math.random() - 0.5) * this.tileSize * 0.55,
            y: cy - this.tileSize * 0.15,
            vx: (Math.random() - 0.5) * 52,
            vy: -32 - Math.random() * 44,
            size: i % 3 === 0 ? 5 : 4,
            color: i % 2 === 0 ? '#5ec2f2' : '#c7f0ff',
            life: 0.48,
            maxLife: 0.48,
          });
        }
      } else if (ev.kind === 'level_up') {
        const cx = this.gridX + (this.tileSize * GRID_SIZE + this.tileGap * (GRID_SIZE - 1)) / 2;
        const cy = this.gridY + (this.tileSize * GRID_SIZE + this.tileGap * (GRID_SIZE - 1)) / 2;
        if (!reducedMotion) {
          this.rings.push({
            x: cx,
            y: cy,
            maxRadius: this.tileSize * 2.1,
            color: '#8ff578',
            life: 0.65,
            maxLife: 0.65,
          });
          for (let i = 0; i < 22; i++) {
            const ang = (Math.PI * 2 * i) / 22;
            const spd = 70 + Math.random() * 90;
            this.particles.push({
              x: cx,
              y: cy,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 35,
              size: i % 2 === 0 ? 6 : 5,
              color: i % 2 === 0 ? '#8ff578' : '#ffe066',
              life: 0.85,
              maxLife: 0.85,
            });
          }
        }
        this.spellBanner = {
          label: `★ NIVEAU ${ev.level} ATTEINT ! ★`,
          color: '#e8ffd9',
          bg: 'rgba(30, 74, 20, 0.94)',
          border: '#8ff578',
          life: 1.85,
          maxLife: 1.85,
        };
      } else if (ev.kind === 'unlock_tile') {
        const { cx, cy } = this.getTileCenter(ev.tileIndex);
        this.tileFx[ev.tileIndex].bounce = reducedMotion ? 0 : 1;
        this.tileFx[ev.tileIndex].flash = 0.85;
        const count = reducedMotion ? 4 : 14;
        for (let i = 0; i < count; i++) {
          this.particles.push({
            x: cx + (Math.random() - 0.5) * this.tileSize * 0.6,
            y: cy + (Math.random() - 0.5) * this.tileSize * 0.4,
            vx: (Math.random() - 0.5) * 105,
            vy: -42 - Math.random() * 64,
            size: 5,
            color: i % 2 === 0 ? '#7a4d2c' : '#85b85d',
            life: 0.62,
            maxLife: 0.62,
          });
        }
        this.pushText({
          x: cx,
          y: cy - 10,
          vy: -34,
          text: 'Défriché !',
          color: '#fff2b2',
          life: 1.0,
          maxLife: 1.0,
          scale: 0.95,
        });
      } else if (ev.kind === 'mature') {
        const { cx, cy } = this.getTileCenter(ev.tileIndex);
        this.tileFx[ev.tileIndex].bounce = reducedMotion ? 0 : 0.95;
        if (!reducedMotion) {
          this.rings.push({
            x: cx,
            y: cy,
            maxRadius: this.tileSize * 0.55,
            color: '#fff2a6',
            life: 0.38,
            maxLife: 0.38,
          });
        }
        for (let i = 0; i < (reducedMotion ? 1 : 4); i++) {
          this.particles.push({
            x: cx + (Math.random() - 0.5) * 16,
            y: cy - 8,
            vx: (Math.random() - 0.5) * 28,
            vy: -24 - Math.random() * 20,
            size: 4,
            color: '#fff5bf',
            life: 0.55,
            maxLife: 0.55,
            gravity: 30,
          });
        }
      } else if (ev.kind === 'chain_arc') {
        const from = this.getTileCenter(ev.fromTile);
        const to = this.getTileCenter(ev.toTile);
        if (!reducedMotion) {
          this.arcs.push({
            x1: from.cx,
            y1: from.cy,
            x2: to.cx,
            y2: to.cy,
            life: 0.44,
            maxLife: 0.44,
          });
        }
        this.pushText({
          x: (from.cx + to.cx) / 2,
          y: (from.cy + to.cy) / 2 - 8,
          vy: -32,
          text: '⚡ CHAÎNE',
          color: '#9ef5ff',
          pillBg: 'rgba(14, 52, 74, 0.88)',
          life: 0.75,
          maxLife: 0.75,
          scale: 0.86,
        });
      } else if (ev.kind === 'solar_dew') {
        this.solarDewOverlay = 0.85;
        for (const fx of this.tileFx) {
          fx.wetness = Math.max(fx.wetness, 0.75);
        }
        this.spellBanner = {
          label: '☀ ROSÉE SOLAIRE (+25% POUSSE)',
          color: '#fff6cc',
          bg: 'rgba(92, 58, 12, 0.92)',
          border: '#ffd866',
          life: 1.3,
          maxLife: 1.3,
        };
      } else if (ev.kind === 'amber_drop') {
        const pt =
          ev.tileIndex !== undefined
            ? this.getTileCenter(ev.tileIndex)
            : {
                cx: this.treeRect.x + this.treeRect.w * 0.5,
                cy: this.treeRect.y + this.treeRect.h * 0.45,
              };
        if (ev.tileIndex === undefined && !reducedMotion) {
          this.treeShake = 0.42;
        }
        if (!reducedMotion) {
          this.rings.push({
            x: pt.cx,
            y: pt.cy,
            maxRadius: 46,
            color: '#ffd24d',
            life: 0.45,
            maxLife: 0.45,
          });
          this.orbs.push({
            startX: pt.cx,
            startY: pt.cy,
            ctrlX: pt.cx + (Math.random() - 0.5) * 60,
            ctrlY: Math.max(10, pt.cy - 65),
            endX: 145,
            endY: 4,
            color: '#ffc633',
            size: 7,
            t: 0,
            duration: 0.58,
          });
        }
        const count = reducedMotion ? 4 : 16;
        for (let i = 0; i < count; i++) {
          this.particles.push({
            x: pt.cx + (Math.random() - 0.5) * 18,
            y: pt.cy,
            vx: (Math.random() - 0.5) * 130,
            vy: -45 - Math.random() * 80,
            size: 5,
            color: i % 2 === 0 ? '#ffb72b' : '#fff0a6',
            life: 0.72,
            maxLife: 0.72,
          });
        }
        this.pushText({
          x: pt.cx,
          y: pt.cy - 18,
          vy: -36,
          text: `+${ev.amount} Ambre ✦`,
          color: '#ffd659',
          life: 1.5,
          maxLife: 1.5,
          scale: 1.15,
        });
      } else if (ev.kind === 'hit') {
        const { cx, cy } = this.getTileCenter(ev.tileIndex);
        this.tileFx[ev.tileIndex].bounce = reducedMotion
          ? 0
          : ev.astral
            ? 1.3
            : ev.crit
              ? 1.15
              : 0.9;
        this.tileFx[ev.tileIndex].flash = ev.astral ? 1 : ev.crit ? 0.95 : 0.7;

        // Tactile scythe slash arc on the struck plant!
        if (!reducedMotion) {
          this.slashes.push({
            x: cx,
            y: cy,
            radius: this.tileSize * (ev.astral ? 0.56 : ev.crit ? 0.48 : 0.4),
            angle: -0.9 + (Math.random() - 0.5) * 0.6,
            color: ev.astral ? '#9cf5ff' : ev.crit ? '#ffe066' : '#fff8e0',
            life: 0.22,
            maxLife: 0.22,
          });
        }

        const count = reducedMotion ? 2 : ev.astral ? 16 : ev.crit ? 10 : 5;
        for (let i = 0; i < count; i++) {
          this.particles.push({
            x: cx + (Math.random() - 0.5) * 14,
            y: cy,
            vx: (Math.random() - 0.5) * (ev.astral ? 175 : ev.crit ? 135 : 75),
            vy: -35 - Math.random() * (ev.astral ? 95 : ev.crit ? 70 : 45),
            size: ev.astral ? 6 : ev.crit ? 5 : 4,
            color: ev.astral
              ? i % 2 === 0
                ? '#7ef0ff'
                : '#d9b8ff'
              : ev.crit
                ? '#ffe066'
                : '#fff2b2',
            life: ev.astral ? 0.65 : ev.crit ? 0.5 : 0.35,
            maxLife: ev.astral ? 0.65 : ev.crit ? 0.5 : 0.35,
          });
        }
        if (ev.astral) {
          if (!reducedMotion) {
            this.shakeTime = Math.max(this.shakeTime, 0.18);
            this.rings.push({
              x: cx,
              y: cy,
              maxRadius: this.tileSize * 0.85,
              color: '#7ef5ff',
              life: 0.42,
              maxLife: 0.42,
            });
          }
          this.pushText({
            x: cx,
            y: cy - 18,
            vy: -56,
            text: `★ ASTRAL ! -${formatDecimal(ev.damage)}`,
            color: '#9cf5ff',
            pillBg: 'rgba(20, 44, 78, 0.92)',
            life: 1.15,
            maxLife: 1.15,
            scale: 1.24,
          });
        } else if (ev.crit) {
          if (!reducedMotion) {
            this.shakeTime = Math.max(this.shakeTime, 0.11);
            this.rings.push({
              x: cx,
              y: cy,
              maxRadius: this.tileSize * 0.65,
              color: '#ffe047',
              life: 0.34,
              maxLife: 0.34,
            });
          }
          this.pushText({
            x: cx + (Math.random() - 0.5) * 10,
            y: cy - 16,
            vy: -52,
            text: `CRIT ! -${formatDecimal(ev.damage)}`,
            color: '#ffe44d',
            pillBg: 'rgba(84, 44, 6, 0.9)',
            life: 0.98,
            maxLife: 0.98,
            scale: 1.14,
          });
        } else if (normalHitPopupsThisBatch < 5) {
          normalHitPopupsThisBatch += 1;
          this.pushText({
            x: cx + (Math.random() - 0.5) * 18,
            y: cy - 10,
            vy: -42,
            text: `-${formatDecimal(ev.damage)}`,
            color: '#fff8e8',
            life: 0.68,
            maxLife: 0.68,
            scale: 0.95,
          });
        }
      } else if (ev.kind === 'wave_unlock') {
        const cx = this.gridX + (this.tileSize * GRID_SIZE + this.tileGap * (GRID_SIZE - 1)) / 2;
        const cy = this.gridY - 14;
        const milestone = ev.milestoneId ? WAVE_MILESTONE_BY_ID[ev.milestoneId] : undefined;
        let label = ev.skipped ? `⚡ SAUT → Vague ${ev.wave} !` : `Palier ${ev.wave} débloqué !`;
        if (milestone) {
          label = `★ V${milestone.wave} : ${milestone.shortLabel} !`;
        } else if (ev.wave === 13) {
          label = '★ Palier 13 : Verger de Braise !';
        } else if (ev.wave === 27) {
          label = '★ Palier 27 : Sous-Bois de Rosée !';
        } else if (ev.wave === 45) {
          label = '★ Palier 45 : Terres aux Lanternes !';
        } else if (ev.wave === 65) {
          label = '★ Palier 65 : Coteaux de Brume !';
        } else if (ev.wave === 85) {
          label = '★ Palier 85 : Jardin des Constellations !';
        }
        this.pushText({
          x: cx,
          y: cy,
          vy: -22,
          text: label,
          color: ev.skipped ? '#9cf5ff' : milestone ? '#fff2b2' : '#ffe066',
          life: milestone || ev.skipped ? 2.4 : 1.8,
          maxLife: milestone || ev.skipped ? 2.4 : 1.8,
          scale: milestone || ev.skipped ? 1.18 : 1.1,
        });
      } else if (ev.kind === 'card_tier_up') {
        const name =
          ev.resourceId in CROPS
            ? CROPS[ev.resourceId as CropId].name
            : GOODS[ev.resourceId as GoodId].name;
        const cx = this.gridX + (this.tileSize * GRID_SIZE + this.tileGap * (GRID_SIZE - 1)) / 2;
        this.pushText({
          x: cx,
          y: this.gridY + 12,
          vy: -22,
          text: `★ Carte ${name} (${CARD_TIER_NAMES[ev.tier]}) !`,
          color: '#d9b8ff',
          life: 2.0,
          maxLife: 2.0,
          scale: 1.1,
        });
      } else if (ev.kind === 'butterfly_catch') {
        const bx = this.butterfly.x;
        const by = this.butterfly.y;
        this.butterfly.active = false;
        this.butterfly.cooldown = (42 + Math.random() * 25) * this.lastButterflyCooldownMult;
        const count = reducedMotion ? 4 : 20;
        for (let i = 0; i < count; i++) {
          this.particles.push({
            x: bx,
            y: by,
            vx: (Math.random() - 0.5) * 155,
            vy: -45 - Math.random() * 90,
            size: 5,
            color: i % 2 === 0 ? '#ffe066' : '#fff6d6',
            life: 0.78,
            maxLife: 0.78,
          });
        }
        this.pushText({
          x: bx,
          y: by - 12,
          vy: -36,
          text:
            ev.amber > 0
              ? `Papillon ! +${ev.amber} Ambre ✦ & +${ev.coins} or`
              : `Papillon ! +${ev.coins} or & +${ev.cropAmount}`,
          color: '#ffe066',
          life: 1.6,
          maxLife: 1.6,
          scale: 1.12,
        });
      } else if (ev.kind === 'harvest') {
        const { cx, cy } = this.getTileCenter(ev.tileIndex);
        if (!reducedMotion) {
          this.shakeTime = Math.max(this.shakeTime, ev.giant || ev.golden ? 0.14 : 0.08);
          this.rings.push({
            x: cx,
            y: cy,
            maxRadius: this.tileSize * (ev.giant || ev.golden ? 0.72 : 0.52),
            color: ev.golden ? '#ffe066' : ev.giant ? '#b0f578' : '#fff5cf',
            life: 0.36,
            maxLife: 0.36,
          });
          // Launch luminous harvest orb arcing up toward the TopHud crop counter!
          const orbCount = ev.golden || ev.giant ? 2 : 1;
          for (let o = 0; o < orbCount; o++) {
            this.orbs.push({
              startX: cx + (o - 0.5) * 8,
              startY: cy,
              ctrlX: cx + (Math.random() - 0.5) * 70,
              ctrlY: Math.max(12, cy - 60 - Math.random() * 35),
              endX: ev.golden ? 38 : 96,
              endY: 4,
              color: ev.golden ? '#ffe066' : CROPS[ev.cropId].color,
              size: ev.golden || ev.giant ? 7 : 5,
              t: 0,
              duration: 0.48 + o * 0.09,
            });
          }
        }
        const cropColor = CROPS[ev.cropId].color;
        const count = reducedMotion ? 3 : ev.giant || ev.golden ? 16 : 10;
        for (let i = 0; i < count; i++) {
          this.particles.push({
            x: cx,
            y: cy,
            vx: (Math.random() - 0.5) * (ev.giant ? 150 : 115),
            vy: -48 - Math.random() * 68,
            size: ev.golden || ev.giant ? 6 : 5,
            color: ev.golden ? '#ffe066' : i % 2 === 0 ? cropColor : '#fff6d6',
            life: 0.58,
            maxLife: 0.58,
          });
        }
        const badges = [
          ev.golden && ev.giant
            ? '★×12'
            : ev.golden
              ? '★ DORÉE ×4'
              : ev.giant
                ? 'GROSSE ×3'
                : '',
          ev.doubled ? '×2' : '',
        ]
          .filter(Boolean)
          .join(' ');
        this.pushText({
          x: cx,
          y: cy - 14,
          vy: -46,
          text: badges ? `+${formatNumber(ev.amount)} ${badges}` : `+${formatNumber(ev.amount)}`,
          color: ev.golden ? '#ffe459' : ev.giant ? '#b9ff80' : '#ffffff',
          pillBg: ev.golden
            ? 'rgba(84, 52, 6, 0.88)'
            : ev.giant
              ? 'rgba(26, 64, 18, 0.88)'
              : ev.doubled
                ? 'rgba(46, 30, 14, 0.82)'
                : undefined,
          life: 1.05,
          maxLife: 1.05,
          scale: ev.golden || ev.giant ? 1.22 : ev.doubled ? 1.08 : 1,
        });
        if (ev.bonusGoodId) {
          this.pushText({
            x: cx,
            y: cy - 28,
            vy: -36,
            text: `+1 ${GOODS[ev.bonusGoodId].name} !`,
            color: '#e0b8ff',
            life: 1.35,
            maxLife: 1.35,
            scale: 1.05,
          });
        }
      } else if (ev.kind === 'wave_clear') {
        if (!reducedMotion) {
          for (let i = 0; i < 16; i++) {
            const col = i % GRID_SIZE;
            const row = Math.floor(i / GRID_SIZE);
            this.tileFx[i].spawnPop = 1 + (col + row) * 0.12;
          }
        }
        const cx = this.gridX + (this.tileSize * GRID_SIZE + this.tileGap * (GRID_SIZE - 1)) / 2;
        const cy = this.gridY + (this.tileSize * GRID_SIZE + this.tileGap * (GRID_SIZE - 1)) / 2;
        const msg = ev.sanctuaryCleared
          ? '★ SANCTUAIRE 100 VAINCU ! ★'
          : ev.nextIsAbundant
            ? '★ VAGUE ABONDANTE ×2 ! ★'
            : `Moisson +${ev.bonusAmount} !`;
        this.pushText({
          x: cx,
          y: cy,
          vy: -30,
          text: msg,
          color: '#ffe066',
          life: ev.sanctuaryCleared ? 2.8 : ev.unlockedNewWave || ev.nextIsAbundant ? 1.8 : 1.35,
          maxLife: ev.sanctuaryCleared ? 2.8 : ev.unlockedNewWave || ev.nextIsAbundant ? 1.8 : 1.35,
          scale: ev.sanctuaryCleared ? 1.3 : ev.unlockedNewWave || ev.nextIsAbundant ? 1.18 : 1.08,
        });
      } else if (ev.kind === 'tool') {
        if (ev.toolId === 'rain_shower') {
          this.rainOverlay = 1.25;
          for (const fx of this.tileFx) fx.wetness = 1;
          this.spellBanner = {
            label: '☁ AVERSE SUR LE CHAMP !',
            color: '#d8f6ff',
            bg: 'rgba(18, 62, 88, 0.94)',
            border: '#76dbff',
            life: 1.35,
            maxLife: 1.35,
          };
        }
        if (ev.toolId === 'scythe_sweep') {
          this.slashOverlay = 0.85;
          if (!reducedMotion) this.shakeTime = Math.max(this.shakeTime, 0.22);
          this.spellBanner = {
            label: '⚡ MOISSON ÉCLAIR (×2 DMG) !',
            color: '#fff4c2',
            bg: 'rgba(102, 42, 12, 0.94)',
            border: '#ffbe47',
            life: 1.35,
            maxLife: 1.35,
          };
        }
        if (ev.toolId === 'amber_shake') {
          this.amberOverlay = 1.0;
          if (!reducedMotion) {
            this.treeShake = 0.55;
            this.shakeTime = Math.max(this.shakeTime, 0.16);
          }
          this.spellBanner = {
            label: '✦ SECOUSSE D’AMBRE !',
            color: '#fff2b2',
            bg: 'rgba(92, 46, 6, 0.94)',
            border: '#ffd24d',
            life: 1.45,
            maxLife: 1.45,
          };
        }
      }
    }
  }

  public hitTestButterfly(localX: number, localY: number): boolean {
    if (!this.butterfly.active) return false;
    return Math.hypot(localX - this.butterfly.x, localY - this.butterfly.y) <= 42;
  }

  public hitTestWindmill(localX: number, localY: number): boolean {
    const r = this.millRect;
    return (
      localX >= r.x - 6 &&
      localX <= r.x + r.w + 6 &&
      localY >= r.y - 18 &&
      localY <= r.y + r.h + 4
    );
  }

  public hitTestMotherTree(localX: number, localY: number): boolean {
    const r = this.treeRect;
    return (
      localX >= r.x - 4 &&
      localX <= r.x + r.w + 4 &&
      localY >= r.y - 12 &&
      localY <= r.y + r.h + 4
    );
  }

  public hitTestTile(localX: number, localY: number): number | null {
    const stride = this.tileSize + this.tileGap;
    const rx = localX - this.gridX;
    const ry = localY - this.gridY;
    if (rx < 0 || ry < 0) return null;

    const col = Math.floor(rx / stride);
    const row = Math.floor(ry / stride);
    if (col < 0 || col >= GRID_SIZE || row < 0 || row >= GRID_SIZE) return null;

    const withinX = rx - col * stride;
    const withinY = ry - row * stride;
    if (withinX > this.tileSize || withinY > this.tileSize) return null;

    return row * GRID_SIZE + col;
  }

  private getTileCenter(index: number): { cx: number; cy: number } {
    const col = index % GRID_SIZE;
    const row = Math.floor(index / GRID_SIZE);
    const stride = this.tileSize + this.tileGap;
    return {
      cx: this.gridX + col * stride + this.tileSize / 2,
      cy: this.gridY + row * stride + this.tileSize / 2,
    };
  }

  public render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    state: GameState,
    dt: number,
  ): void {
    if (width < 20 || height < 20) return;
    this.elapsed += dt;
    const reduced = state.settings.reducedMotion;

    const millActive = state.currentRun.millSlots.some((s) => s.queued > 0);
    const millSpinSpeed = millActive ? 2.2 : 0.45;
    if (!reduced) {
      this.windmillAngle += dt * millSpinSpeed;
    }

    for (const fx of this.tileFx) {
      fx.bounce = Math.max(0, fx.bounce - dt * 4.5);
      fx.flash = Math.max(0, fx.flash - dt * 6);
      fx.wetness = Math.max(0, fx.wetness - dt * 0.25);
      fx.spawnPop = Math.max(0, fx.spawnPop - dt * 3.4);
    }
    this.rainOverlay = Math.max(0, this.rainOverlay - dt);
    this.solarDewOverlay = Math.max(0, this.solarDewOverlay - dt);
    this.slashOverlay = Math.max(0, this.slashOverlay - dt);
    this.amberOverlay = Math.max(0, this.amberOverlay - dt);
    if (this.spellBanner) {
      this.spellBanner.life -= dt;
      if (this.spellBanner.life <= 0) this.spellBanner = null;
    }
    this.shakeTime = Math.max(0, this.shakeTime - dt);
    this.treeShake = Math.max(0, this.treeShake - dt);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.gravity ?? 170) * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      t.y += t.vy * dt;
      if (t.life <= 0) this.texts.splice(i, 1);
    }
    for (let i = this.arcs.length - 1; i >= 0; i--) {
      this.arcs[i].life -= dt;
      if (this.arcs[i].life <= 0) this.arcs.splice(i, 1);
    }
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life -= dt;
      if (this.rings[i].life <= 0) this.rings.splice(i, 1);
    }
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      this.orbs[i].t += dt / this.orbs[i].duration;
      if (this.orbs[i].t >= 1) this.orbs.splice(i, 1);
    }
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].life -= dt;
      if (this.trail[i].life <= 0) this.trail.splice(i, 1);
    }
    for (let i = this.leaves.length - 1; i >= 0; i--) {
      const lf = this.leaves[i];
      lf.life -= dt;
      lf.phase += dt * 3.2;
      lf.x += (lf.vx + Math.sin(lf.phase) * 14) * dt;
      lf.y += lf.vy * dt;
      if (lf.life <= 0) this.leaves.splice(i, 1);
    }

    // Compute responsive 4x4 grid geometry optimized for mobile portrait (including compact 667px phones)
    const rightRailReserve = 56;
    const leftMargin = 10;
    const horizonH = Math.max(58, Math.min(108, Math.floor(height * 0.19)));
    const paddingTop = horizonH + 10;
    const paddingBottom = 40;
    const availW = width - leftMargin - rightRailReserve;
    const availH = height - paddingTop - paddingBottom;
    this.tileGap = 6;
    const maxTile = Math.floor(
      (Math.min(availW, availH) - this.tileGap * (GRID_SIZE - 1)) / GRID_SIZE,
    );
    this.tileSize = Math.max(40, Math.min(82, maxTile));
    const gridTotal = this.tileSize * GRID_SIZE + this.tileGap * (GRID_SIZE - 1);
    this.gridX = Math.floor(leftMargin + (availW - gridTotal) / 2);
    this.gridY = Math.floor(paddingTop + (availH - gridTotal) / 2);

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    if (this.shakeTime > 0 && !reduced) {
      const mag = 3.2 * Math.min(1, this.shakeTime / 0.16);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    const weather = getWeather(state);
    const seasonId = getCurrentSeason(state.currentRun);
    const theme = BIOME_THEMES[seasonId];
    const eternalSap = isWaveMechanicUnlocked(state, 'eternal_sap');
    const abundant = isAbundantWave(state.currentRun, eternalSap);

    // 1. Scenic Sky + Warm Sun / Crescent Moon + Distant Mountains & Village Silhouette
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonH);
    skyGrad.addColorStop(0, theme.skyTop);
    skyGrad.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, horizonH + 8);

    if (seasonId === 'starlight' || seasonId === 'twilight') {
      // Twinkling stars in sky + luminous crescent moon
      for (let i = 0; i < 24; i++) {
        const sx = (i * 67 + 19) % Math.max(1, Math.floor(width - 12)) + 6;
        const sy = (i * 23 + 7) % Math.max(1, Math.floor(horizonH * 0.65)) + 4;
        const tw = reduced ? 0.8 : 0.35 + 0.65 * Math.abs(Math.sin(this.elapsed * 2.2 + i * 1.5));
        ctx.fillStyle =
          i % 5 === 0 ? `rgba(255, 232, 168, ${tw})` : `rgba(226, 245, 255, ${tw})`;
        ctx.fillRect(sx, sy, i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2);
      }
      const mx = Math.floor(width * 0.52);
      const my = 20;
      const moonHalo = ctx.createRadialGradient(mx, my, 4, mx, my, 26);
      moonHalo.addColorStop(0, theme.sunGlow);
      moonHalo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = moonHalo;
      ctx.beginPath();
      ctx.arc(mx, my, 26, 0, Math.PI * 2);
      ctx.fill();
      if (seasonId === 'starlight') {
        ctx.fillStyle = theme.sunColor;
        ctx.beginPath();
        ctx.arc(mx, my, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = theme.skyTop;
        ctx.beginPath();
        ctx.arc(mx + 4, my - 2, 8.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Warm amber-gold horizon sun with gentle breathing halo
      const sunX = Math.floor(width * 0.54);
      const sunY = Math.max(16, Math.floor(horizonH * 0.36));
      const pulse = reduced ? 0 : Math.sin(this.elapsed * 1.4) * 2.5;
      const sunHalo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 34 + pulse);
      sunHalo.addColorStop(0, theme.sunGlow);
      sunHalo.addColorStop(1, 'rgba(255, 230, 160, 0)');
      ctx.fillStyle = sunHalo;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 34 + pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = theme.sunColor;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 9, 0, Math.PI * 2);
      ctx.fill();

      // Soft pixel-art clouds + tiny distant birds gliding lazily across the sky
      const cloudSpeed = reduced ? 0 : 7;
      for (let c = 0; c < 3; c++) {
        const cw = 36 + (c % 2) * 14;
        const cx = ((c * 145 + this.elapsed * (cloudSpeed + c * 1.5)) % (width + 90)) - 45;
        const cy = 12 + (c % 3) * 12;
        ctx.fillStyle =
          weather === 'drizzle' ? 'rgba(215, 228, 235, 0.7)' : 'rgba(255, 248, 232, 0.72)';
        ctx.fillRect(Math.floor(cx), cy + 4, cw, 7);
        ctx.fillRect(Math.floor(cx) + 6, cy, cw - 14, 6);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.fillRect(Math.floor(cx) + 8, cy + 1, cw - 20, 3);
      }
      if (!reduced) {
        const birdX = ((this.elapsed * 22) % (width + 140)) - 70;
        const birdY = 20 + Math.sin(this.elapsed * 1.4) * 5;
        const flap = Math.sin(this.elapsed * 9) > 0 ? -1 : 1;
        ctx.fillStyle = 'rgba(58, 38, 24, 0.55)';
        ctx.fillRect(Math.floor(birdX), Math.floor(birdY), 2, 2);
        ctx.fillRect(Math.floor(birdX - 3), Math.floor(birdY + flap), 3, 1);
        ctx.fillRect(Math.floor(birdX + 2), Math.floor(birdY + flap), 3, 1);
      }
    }

    // Distant misty mountain range
    ctx.fillStyle = theme.mountain;
    ctx.beginPath();
    ctx.moveTo(0, horizonH);
    for (let x = 0; x <= width + 18; x += 18) {
      const peak =
        horizonH -
        26 -
        Math.abs(Math.sin(x * 0.013 + 0.4)) * 14 -
        Math.cos(x * 0.007) * 4;
      ctx.lineTo(x, Math.floor(peak));
    }
    ctx.lineTo(width, horizonH + 10);
    ctx.lineTo(0, horizonH + 10);
    ctx.closePath();
    ctx.fill();

    // Layered rolling hills along the horizon
    ctx.fillStyle = theme.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, horizonH);
    for (let x = 0; x <= width + 16; x += 16) {
      const hy = horizonH - 18 - Math.sin(x * 0.018 + 0.6) * 9 - Math.cos(x * 0.008) * 5;
      ctx.lineTo(x, Math.floor(hy));
    }
    ctx.lineTo(width, horizonH + 10);
    ctx.lineTo(0, horizonH + 10);
    ctx.closePath();
    ctx.fill();

    // Silhouetted distant village hamlet & tiny warm amber belfry tucked on the far ridge
    const vX = Math.floor(width * 0.44);
    const vY = horizonH - 22;
    ctx.fillStyle = theme.mountain;
    ctx.fillRect(vX - 10, vY + 3, 7, 7);
    ctx.fillRect(vX - 11, vY + 1, 9, 2);
    ctx.fillRect(vX, vY - 2, 5, 12); // belfry tower
    ctx.fillRect(vX + 1, vY - 5, 3, 3);
    ctx.fillRect(vX + 8, vY + 4, 8, 6);
    ctx.fillRect(vX + 7, vY + 2, 10, 2);
    // Tiny warm glowing hamlet windows
    ctx.fillStyle = '#ffe38f';
    ctx.fillRect(vX - 7, vY + 5, 2, 2);
    ctx.fillRect(vX + 2, vY + 1, 1, 2);
    ctx.fillRect(vX + 11, vY + 6, 2, 2);

    ctx.fillStyle = theme.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, horizonH);
    for (let x = 0; x <= width + 16; x += 16) {
      const hy = horizonH - 9 - Math.sin(x * 0.024 + 2.4) * 6;
      ctx.lineTo(x, Math.floor(hy));
    }
    ctx.lineTo(width, horizonH + 16);
    ctx.lineTo(0, horizonH + 16);
    ctx.closePath();
    ctx.fill();

    // Soft golden atmospheric mist separating hills from meadow
    ctx.fillStyle = theme.mistColor;
    ctx.fillRect(0, horizonH - 5, width, 9);

    // 2. Lush Organic Meadow Base
    ctx.fillStyle = theme.meadowA;
    ctx.fillRect(0, horizonH, width, height - horizonH);

    // Organic soft grass patches (far warmer & more natural than a harsh checkerboard!)
    ctx.fillStyle = theme.meadowB;
    for (let i = 0; i < 18; i++) {
      const px = ((i * 83 + 17) % Math.max(1, Math.floor(width - 24)));
      const py = horizonH + 8 + ((i * 59 + 11) % Math.max(1, Math.floor(height - horizonH - 20)));
      const pw = 24 + (i % 3) * 14;
      const ph = 10 + (i % 2) * 8;
      ctx.fillRect(px, py, pw, ph);
    }

    // Gentle swaying grass blades & wildflowers outside the plot
    const swayAmt = reduced ? 0 : Math.sin(this.elapsed * 2.4) * 1.4;
    for (let i = 0; i < 24; i++) {
      const gx = ((i * 71 + 13) % Math.max(1, Math.floor(width - 14))) + 6;
      const gy = horizonH + 6 + ((i * 43 + 19) % Math.max(1, Math.floor(height - horizonH - 20)));
      if (
        gx > this.gridX - 18 &&
        gx < this.gridX + gridTotal + 18 &&
        gy > this.gridY - 18 &&
        gy < this.gridY + gridTotal + 18
      ) {
        continue;
      }
      ctx.fillStyle = theme.grassBlade;
      ctx.fillRect(Math.floor(gx + swayAmt * 0.5), gy, 2, 5);
      ctx.fillRect(Math.floor(gx + 3 + swayAmt * 0.4), gy + 1, 2, 4);

      if (i % 3 === 0) {
        const col = theme.flowerColors[i % theme.flowerColors.length];
        ctx.fillStyle = col;
        ctx.fillRect(Math.floor(gx + 1 + swayAmt * 0.5), gy - 2, 3, 3);
        ctx.fillStyle = '#f5c23b';
        ctx.fillRect(Math.floor(gx + 2 + swayAmt * 0.5), gy - 1, 1, 1);
      }
    }

    // Warm dirt footpath leading from the hills down to the wooden gate
    const pathCx = Math.floor(this.gridX + gridTotal / 2);
    ctx.fillStyle = theme.pathEdge;
    ctx.fillRect(pathCx - 20, horizonH - 4, 40, this.gridY - horizonH + 2);
    ctx.fillStyle = theme.pathMain;
    ctx.fillRect(pathCx - 16, horizonH - 4, 32, this.gridY - horizonH + 2);
    // Stepping stones along the path
    ctx.fillStyle = 'rgba(255,248,230,0.35)';
    ctx.fillRect(pathCx - 10, horizonH + 6, 8, 5);
    ctx.fillRect(pathCx + 4, horizonH + 16, 9, 5);
    ctx.fillRect(pathCx - 6, horizonH + 28, 10, 5);

    // 3. Mother Tree (top-left landmark, 32x32 sprite with contact shadow)
    const treeSprite: SpriteId =
      state.allRun.year >= 3 || state.allRun.sanctuary100Cleared || seasonId === 'starlight'
        ? 'tree_celestial'
        : state.allRun.year >= 2 || state.allRun.completedFairs.includes('fair_grand_harvest')
          ? 'tree_golden'
          : 'tree_terroir';
    const treeSize = 72;
    const treeShakeOff =
      this.treeShake > 0 && !reduced
        ? Math.sin(this.elapsed * 52) * 3.5 * Math.min(1, this.treeShake / 0.42)
        : 0;
    const treeX = Math.max(4, this.gridX - 18) + Math.round(treeShakeOff);
    const treeY = Math.max(4, this.gridY - 68);
    this.treeRect = { x: treeX, y: treeY, w: treeSize, h: treeSize };
    // Subtle warm amber / celestial aura behind the Mother Tree canopy
    const treeAura = ctx.createRadialGradient(
      treeX + treeSize * 0.5,
      treeY + treeSize * 0.36,
      6,
      treeX + treeSize * 0.5,
      treeY + treeSize * 0.36,
      36,
    );
    treeAura.addColorStop(
      0,
      treeSprite === 'tree_celestial'
        ? 'rgba(130, 232, 255, 0.32)'
        : treeSprite === 'tree_golden'
          ? 'rgba(255, 206, 82, 0.36)'
          : 'rgba(255, 224, 130, 0.22)',
    );
    treeAura.addColorStop(1, 'rgba(255, 224, 130, 0)');
    ctx.fillStyle = treeAura;
    ctx.beginPath();
    ctx.arc(treeX + treeSize * 0.5, treeY + treeSize * 0.36, 36, 0, Math.PI * 2);
    ctx.fill();
    this.drawContactShadow(ctx, treeX + treeSize * 0.5, treeY + treeSize - 6, 26, 7);
    ctx.drawImage(getSpriteCanvas(treeSprite), treeX, treeY, treeSize, treeSize);

    // Gentle falling leaves drifting down from the Mother Tree
    if (!reduced) {
      this.leafSpawnTimer -= dt;
      if (this.leafSpawnTimer <= 0 && this.leaves.length < 8) {
        this.leafSpawnTimer = 1.4 + Math.random() * 1.6;
        const leafCol =
          treeSprite === 'tree_celestial'
            ? '#9cf5ff'
            : treeSprite === 'tree_golden'
              ? '#ffd24d'
              : '#8cd45b';
        this.leaves.push({
          x: treeX + 16 + Math.random() * 40,
          y: treeY + 26 + Math.random() * 16,
          vx: 8 + Math.random() * 10,
          vy: 14 + Math.random() * 10,
          phase: Math.random() * Math.PI * 2,
          color: leafCol,
          life: 2.8,
          maxLife: 2.8,
        });
      }
    }

    // Glowing Solar Amber Shake ready badge above the Mother Tree!
    if (isAmberShakeUnlocked(state.allRun) && state.allRun.tools.amber_shake.charges > 0) {
      const bob = reduced ? 0 : Math.sin(this.elapsed * 4.2) * 2.5;
      const ax = treeX + 12;
      const ay = treeY + 8 + bob;
      ctx.fillStyle = '#4f2405';
      ctx.fillRect(ax - 11, ay - 10, 22, 18);
      ctx.fillStyle = '#ffd047';
      ctx.fillRect(ax - 9, ay - 8, 18, 14);
      ctx.fillStyle = '#4f2405';
      ctx.font = '900 11px ui-rounded, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✦', ax, ay - 0.5);
    }

    // Night Owl Companion perched on the Mother Tree when unlocked!
    if (isCompanionUnlocked(state.allRun, 'night_owl')) {
      const owlBob = reduced ? 0 : Math.sin(this.elapsed * 2.2) * 1.2;
      ctx.drawImage(getSpriteCanvas('night_owl'), treeX + 42, Math.floor(treeY + 8 + owlBob), 24, 24);
    }

    // 4. Animated Windmill (top-right landmark, 32x32 sprite + glowing window + sails)
    const millSize = 70;
    const millX = Math.min(width - rightRailReserve - millSize + 4, this.gridX + gridTotal - millSize + 14);
    const millY = Math.max(2, this.gridY - 68);
    this.millRect = { x: millX, y: millY, w: millSize, h: millSize };
    this.drawContactShadow(ctx, millX + millSize * 0.5, millY + millSize - 5, 24, 7);
    ctx.drawImage(
      getSpriteCanvas(millActive ? 'windmill_active' : 'windmill'),
      millX,
      millY,
      millSize,
      millSize,
    );
    if (millActive) {
      // Soft cozy lantern glow around active windmill window + gentle flour puffs
      const glow = 0.22 + (reduced ? 0 : 0.08 * Math.sin(this.elapsed * 4));
      ctx.fillStyle = `rgba(255, 232, 120, ${glow})`;
      ctx.beginPath();
      ctx.arc(millX + millSize * 0.5, millY + millSize * 0.53, 14, 0, Math.PI * 2);
      ctx.fill();

      if (!reduced) {
        this.millPuffTimer -= dt;
        if (this.millPuffTimer <= 0) {
          this.millPuffTimer = 0.55;
          this.particles.push({
            x: millX + millSize * 0.5 + (Math.random() - 0.5) * 8,
            y: millY + 12,
            vx: 8 + Math.random() * 10,
            vy: -16 - Math.random() * 10,
            size: 4,
            color: '#fff6e0',
            life: 0.9,
            maxLife: 0.9,
            gravity: -6,
          });
        }
      }
    }
    this.drawWindmillSails(ctx, millX + millSize * 0.5, millY + millSize * 0.36, 25);

    // Artisanal flour barrel & tied grain sack resting beside the mill plinth
    const bxProp = millX + millSize - 10;
    const byProp = millY + millSize - 15;
    ctx.fillStyle = '#2a170f';
    ctx.fillRect(bxProp - 1, byProp - 1, 10, 12);
    ctx.fillStyle = '#8c5228';
    ctx.fillRect(bxProp, byProp, 8, 10);
    ctx.fillStyle = '#b8723d';
    ctx.fillRect(bxProp + 1, byProp + 1, 3, 8);
    ctx.fillStyle = '#52341c';
    ctx.fillRect(bxProp, byProp + 2, 8, 1);
    ctx.fillRect(bxProp, byProp + 7, 8, 1);
    // Warm burlap grain sack
    ctx.fillStyle = '#2a170f';
    ctx.fillRect(bxProp - 9, byProp + 2, 8, 9);
    ctx.fillStyle = '#d4b47c';
    ctx.fillRect(bxProp - 8, byProp + 3, 6, 7);
    ctx.fillStyle = '#f0d8a8';
    ctx.fillRect(bxProp - 7, byProp + 3, 3, 5);
    ctx.fillStyle = '#a34c2a';
    ctx.fillRect(bxProp - 7, byProp + 4, 4, 1);

    // Mill Fox Companion curled near the windmill when unlocked!
    if (isCompanionUnlocked(state.allRun, 'mill_fox')) {
      const foxBob = reduced ? 0 : Math.sin(this.elapsed * 3.1) * 1.1;
      const fxPos = millX - 18;
      const fyPos = millY + millSize - 24;
      this.drawContactShadow(ctx, fxPos + 12, fyPos + 22, 9, 3);
      ctx.drawImage(getSpriteCanvas('mill_fox'), fxPos, Math.floor(fyPos + foxBob), 24, 24);
    }

    if (canMillAnythingIdle(state)) {
      const bob = reduced ? 0 : Math.sin(this.elapsed * 4.5) * 2.5;
      const bx = millX + millSize - 8;
      const by = millY + 6 + bob;
      ctx.fillStyle = '#3a2618';
      ctx.fillRect(bx - 10, by - 10, 20, 18);
      ctx.fillStyle = '#fff5d6';
      ctx.fillRect(bx - 8, by - 8, 16, 14);
      ctx.fillStyle = '#d97724';
      ctx.font = '900 12px ui-rounded, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', bx, by - 0.5);
    }

    // 5. 2.5D Wooden Fence Enclosure & Courtyard
    const pad = 11;
    const fx = this.gridX - pad;
    const fy = this.gridY - pad;
    const fw = gridTotal + pad * 2;
    const fh = gridTotal + pad * 2;

    // Soft ambient shadow beneath the entire fenced courtyard
    ctx.fillStyle = 'rgba(28, 18, 10, 0.28)';
    ctx.fillRect(fx + 3, fy + 6, fw, fh);

    // Warm dark timber frame + rich earthen courtyard floor
    ctx.fillStyle = '#4d2e19';
    ctx.fillRect(fx, fy, fw, fh);
    ctx.fillStyle = '#704426';
    ctx.fillRect(fx + 3, fy + 3, fw - 6, fh - 6);
    ctx.fillStyle = '#825130';
    ctx.fillRect(fx + 5, fy + 5, fw - 10, fh - 10);

    // Fence rails (glowing cyan on Wave 100 Sanctuary, gold on Abundant Waves, warm cedar normally)
    const isSanctuary = state.currentRun.currentWave === 100;
    const railOuter = isSanctuary ? '#2a6f97' : abundant ? '#a66b14' : '#3a2618';
    const railInner = isSanctuary ? '#9cf5ff' : abundant ? '#ffe680' : '#c7925b';
    ctx.strokeStyle = railOuter;
    ctx.lineWidth = isSanctuary || abundant ? 5 : 4;
    ctx.strokeRect(fx, fy, fw, fh);
    ctx.strokeStyle = railInner;
    ctx.lineWidth = 2;
    ctx.strokeRect(fx + 1, fy + 1, fw - 2, fh - 2);

    // Wooden fence posts along edges & glowing copper-amber lanterns at the 4 corners!
    const drawPost = (px: number, py: number, isCorner: boolean) => {
      ctx.fillStyle = '#2a170f';
      ctx.fillRect(px - 4, py - 5, 9, 10);
      ctx.fillStyle = '#9c6638';
      ctx.fillRect(px - 3, py - 4, 7, 8);
      ctx.fillStyle = '#d9a468';
      ctx.fillRect(px - 3, py - 4, 7, 2);

      if (isCorner) {
        const lanternPulse = reduced ? 1 : 0.85 + 0.15 * Math.sin(this.elapsed * 3.4 + px * 0.1);
        const lanternBoost =
          isSanctuary || abundant || state.allRun.isRadiantSeason ? 1.35 : 1;
        const glowR = 13 * lanternPulse * lanternBoost;
        const lGrad = ctx.createRadialGradient(px, py - 5, 1, px, py - 5, glowR);
        lGrad.addColorStop(
          0,
          isSanctuary ? 'rgba(130, 240, 255, 0.85)' : theme.lanternGlow,
        );
        lGrad.addColorStop(1, 'rgba(255, 200, 80, 0)');
        ctx.fillStyle = lGrad;
        ctx.beginPath();
        ctx.arc(px, py - 5, glowR, 0, Math.PI * 2);
        ctx.fill();
        // Tiny copper-capped pixel lantern sitting atop the corner post
        ctx.fillStyle = '#2a170f';
        ctx.fillRect(px - 3, py - 9, 7, 6);
        ctx.fillStyle = isSanctuary ? '#9cf5ff' : '#ffd866';
        ctx.fillRect(px - 2, py - 8, 5, 4);
        ctx.fillStyle = '#fff9d6';
        ctx.fillRect(px - 1, py - 7, 2, 2);
        ctx.fillStyle = '#b85c28'; // hammered copper cap
        ctx.fillRect(px - 3, py - 10, 7, 2);
      }
    };
    const cornerPosts: [number, number][] = [
      [fx, fy],
      [fx + fw, fy],
      [fx, fy + fh],
      [fx + fw, fy + fh],
    ];
    const midPosts: [number, number][] = [
      [fx + Math.floor(fw * 0.34), fy],
      [fx + Math.floor(fw * 0.66), fy],
      [fx + Math.floor(fw * 0.5), fy + fh],
      [fx, fy + Math.floor(fh * 0.5)],
      [fx + fw, fy + Math.floor(fh * 0.5)],
    ];
    for (const [px, py] of midPosts) drawPost(px, py, false);
    for (const [px, py] of cornerPosts) drawPost(px, py, true);

    // Open wooden garden gate threshold with warm mosaic flagstones at top center
    ctx.fillStyle = theme.pathMain;
    ctx.fillRect(pathCx - 13, fy - 3, 26, 7);
    ctx.fillStyle = '#f2dec0';
    ctx.fillRect(pathCx - 9, fy - 1, 7, 3);
    ctx.fillRect(pathCx + 2, fy - 1, 7, 3);
    ctx.fillStyle = '#5c381f';
    ctx.fillRect(pathCx - 15, fy - 4, 3, 8);
    ctx.fillRect(pathCx + 12, fy - 4, 3, 8);

    // Sheepdog Companion guarding near the bottom-left fence when unlocked!
    if (isCompanionUnlocked(state.allRun, 'sheepdog')) {
      const dogBounce = reduced ? 0 : Math.abs(Math.sin(this.elapsed * 3.6)) * 2;
      const dx = Math.max(4, fx - 4);
      const dy = Math.min(height - 54, fy + fh + 2);
      this.drawContactShadow(ctx, dx + 13, dy + 22, 9, 3);
      ctx.drawImage(getSpriteCanvas('sheepdog'), dx, Math.floor(dy - dogBounce), 26, 26);
    }

    // 6. Render each of the 16 plot tiles
    const stride = this.tileSize + this.tileGap;
    for (const tile of state.currentRun.tiles) {
      const col = tile.index % GRID_SIZE;
      const row = Math.floor(tile.index / GRID_SIZE);
      const tx = this.gridX + col * stride;
      const ty = this.gridY + row * stride;
      const fxState = this.tileFx[tile.index];

      if (tile.locked) {
        // Lush wild fallow patch waiting to be cleared
        ctx.fillStyle = theme.fallowDark;
        ctx.fillRect(tx, ty, this.tileSize, this.tileSize);
        ctx.fillStyle = theme.fallowMid;
        ctx.fillRect(tx + 2, ty + 2, this.tileSize - 4, this.tileSize - 5);
        // Subtle sunlit top lip
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(tx + 2, ty + 2, this.tileSize - 4, 2);
        // Grass tufts, clovers & pebbles
        ctx.fillStyle = theme.fallowTuft;
        const tuftOff = (tile.index * 7) % 10;
        ctx.fillRect(tx + 8 + tuftOff, ty + 12, 3, 6);
        ctx.fillRect(tx + 12 + tuftOff, ty + 14, 3, 4);
        ctx.fillRect(tx + this.tileSize - 16 - (tuftOff >> 1), ty + this.tileSize - 14, 3, 5);
        if (tile.index % 3 === 0) {
          ctx.fillStyle = '#aba08e';
          ctx.fillRect(tx + this.tileSize - 15, ty + 10, 6, 4);
          ctx.fillStyle = '#ccc2b0';
          ctx.fillRect(tx + this.tileSize - 14, ty + 10, 3, 2);
        } else if (tile.index % 4 === 1) {
          ctx.fillStyle = theme.flowerColors[tile.index % 3];
          ctx.fillRect(tx + 10, ty + this.tileSize - 14, 3, 3);
        }
        continue;
      }

      // Unlocked 2.5D beveled tilled soil bed (darkens dynamically when watered!)
      const wet = fxState.wetness;
      const bedBorder = '#402514';
      const bedSoil =
        tile.stage === 'harvested'
          ? '#633d23'
          : wet > 0.15
            ? '#59331a'
            : '#7c4e2c';
      const bedFurrow = wet > 0.15 ? '#472712' : '#663d20';
      const bedHighlight = wet > 0.15 ? 'rgba(130, 210, 245, 0.22)' : 'rgba(255, 224, 178, 0.14)';

      ctx.fillStyle = bedBorder;
      ctx.fillRect(tx, ty, this.tileSize, this.tileSize);
      ctx.fillStyle = bedSoil;
      ctx.fillRect(tx + 2, ty + 2, this.tileSize - 4, this.tileSize - 4);
      // Bevel top highlight & bottom shade
      ctx.fillStyle = bedHighlight;
      ctx.fillRect(tx + 2, ty + 2, this.tileSize - 4, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(tx + 2, ty + this.tileSize - 4, this.tileSize - 4, 2);

      // Textured horizontal furrows
      ctx.fillStyle = bedFurrow;
      const furrowStep = Math.floor((this.tileSize - 8) / 3);
      for (let f = 1; f <= 2; f++) {
        ctx.fillRect(tx + 5, ty + 4 + f * furrowStep, this.tileSize - 10, 2);
      }

      if (tile.stage !== 'harvested') {
        const ratio = tile.growth / tile.maxGrowth;
        const spriteId: SpriteId =
          tile.stage === 'mature'
            ? tile.cropId
            : ratio < 0.3
              ? 'seed'
              : ratio < 0.65
                ? 'sprout'
                : (`bud_${tile.cropId}` as SpriteId);

        // Special glowing aura behind mature golden or giant crops
        if (tile.stage === 'mature' && (tile.golden || tile.giant)) {
          const pulse = reduced ? 0.38 : 0.26 + 0.16 * Math.sin(this.elapsed * 5 + tile.index);
          ctx.fillStyle =
            tile.golden && tile.giant
              ? `rgba(255, 215, 95, ${pulse + 0.14})`
              : tile.golden
                ? `rgba(255, 224, 102, ${pulse})`
                : `rgba(145, 235, 110, ${pulse})`;
          ctx.fillRect(tx + 3, ty + 3, this.tileSize - 6, this.tileSize - 6);
        }

        // Ground contact shadow beneath the plant
        this.drawContactShadow(
          ctx,
          tx + this.tileSize / 2,
          ty + this.tileSize - 11,
          this.tileSize * (tile.stage === 'mature' ? 0.34 : 0.24),
          4,
        );

        const sway =
          !reduced && tile.stage === 'mature'
            ? Math.sin(this.elapsed * 3.1 + tile.index * 0.75) * 1.5
            : 0;
        const giantScale = tile.giant && tile.stage === 'mature' ? 1.18 : 1;
        // Elastic squash & stretch on hit/water + cascade pop-in on new wave!
        const popScale =
          fxState.spawnPop > 0 && fxState.spawnPop <= 1
            ? Math.max(0.25, 1 - fxState.spawnPop * 0.65)
            : 1;
        const squashX = 1 + fxState.bounce * 0.16;
        const stretchY = 1 - fxState.bounce * 0.08 + Math.sin(fxState.bounce * Math.PI) * 0.22;
        const baseDraw = (this.tileSize - 4) * giantScale * popScale;
        const drawW = Math.floor(baseDraw * squashX);
        const drawH = Math.floor(baseDraw * stretchY);
        const dx = Math.floor(tx + (this.tileSize - drawW) / 2 + sway);
        const dy = Math.floor(ty + this.tileSize - 9 - drawH - fxState.bounce * 4);

        ctx.drawImage(getSpriteCanvas(spriteId), dx, dy, drawW, drawH);

        // Subtle animated sparkle on ready-to-harvest mature crops!
        if (tile.stage === 'mature' && !reduced) {
          const sparkPhase = (this.elapsed * 2.2 + tile.index * 0.9) % 3.2;
          if (sparkPhase < 0.8) {
            const alpha = Math.sin((sparkPhase / 0.8) * Math.PI);
            const sx = tx + 8 + ((tile.index * 13) % Math.max(8, this.tileSize - 18));
            const sy = ty + 8;
            ctx.fillStyle = `rgba(255, 250, 210, ${alpha * 0.9})`;
            ctx.fillRect(sx, sy - 2, 2, 6);
            ctx.fillRect(sx - 2, sy, 6, 2);
          }
        }

        // Crisp mini badge on mature Giant / Golden crops
        if (tile.stage === 'mature' && (tile.giant || tile.golden)) {
          const badgeText = tile.golden && tile.giant ? '★12' : tile.golden ? '★×4' : '×3';
          const badgeW = badgeText.length > 2 ? 23 : 18;
          ctx.fillStyle = tile.golden ? '#7a4b12' : '#2f541d';
          ctx.fillRect(tx + this.tileSize - badgeW - 3, ty + 3, badgeW, 12);
          ctx.strokeStyle = tile.golden ? '#ffe066' : '#a8e878';
          ctx.lineWidth = 1;
          ctx.strokeRect(tx + this.tileSize - badgeW - 3, ty + 3, badgeW, 12);
          ctx.font = '800 9px ui-rounded, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = tile.golden ? '#fff2b2' : '#e0ffbd';
          ctx.fillText(badgeText, tx + this.tileSize - badgeW / 2 - 3, ty + 9.5);
        }

        // Hit flash
        if (fxState.flash > 0) {
          ctx.fillStyle = `rgba(255, 255, 255, ${fxState.flash * 0.55})`;
          ctx.fillRect(tx + 3, ty + 3, this.tileSize - 6, this.tileSize - 6);
        }

        // Clean mini progress bar (blue-cyan growth / golden HP)
        const barW = this.tileSize - 10;
        const barX = tx + 5;
        const barY = ty + this.tileSize - 8;
        if (tile.stage === 'growing') {
          ctx.fillStyle = '#2e1c10';
          ctx.fillRect(barX, barY, barW, 5);
          ctx.fillStyle = '#57c4e5';
          const fillW = Math.floor((barW - 2) * Math.min(1, ratio));
          ctx.fillRect(barX + 1, barY + 1, fillW, 3);
          if (fillW > 2) {
            ctx.fillStyle = '#b8f0ff';
            ctx.fillRect(barX + 1, barY + 1, fillW, 1);
          }
        } else if (tile.hp < tile.maxHp) {
          ctx.fillStyle = '#2e1c10';
          ctx.fillRect(barX, barY, barW, 5);
          ctx.fillStyle = '#f4c84b';
          const fillW =
            tile.hp > 0 ? Math.max(2, Math.floor((barW - 2) * (tile.hp / tile.maxHp))) : 0;
          ctx.fillRect(barX + 1, barY + 1, fillW, 3);
          if (fillW > 2) {
            ctx.fillStyle = '#fff5bf';
            ctx.fillRect(barX + 1, barY + 1, fillW, 1);
          }
        }
      }
    }

    // 6b. Gentle onboarding hint for brand-new players (< 3 harvests)
    if (state.allRun.totalLifetimeHarvests < 3) {
      const firstUnlocked = state.currentRun.tiles.find((t) => !t.locked);
      if (firstUnlocked) {
        const { cx, cy } = this.getTileCenter(firstUnlocked.index);
        const bob = reduced ? 0 : Math.sin(this.elapsed * 5) * 3;
        const hint =
          firstUnlocked.stage === 'mature' ? 'Maintiens pour faucher !' : 'Maintiens pour arroser';
        const pillY = cy - this.tileSize * 0.72 + bob;
        ctx.font = '800 11px ui-rounded, system-ui, sans-serif';
        const tw = ctx.measureText(hint).width + 18;
        ctx.fillStyle = 'rgba(58, 38, 24, 0.92)';
        ctx.fillRect(Math.floor(cx - tw / 2), Math.floor(pillY - 11), Math.ceil(tw), 22);
        ctx.strokeStyle = '#f4c84b';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(Math.floor(cx - tw / 2), Math.floor(pillY - 11), Math.ceil(tw), 22);
        ctx.fillStyle = '#fff6d6';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(hint, cx, pillY);
      }
    }

    // 7. Expanding Tactile Ripple Rings (water, mature bloom, harvest, amber)
    for (const r of this.rings) {
      const progress = 1 - r.life / r.maxLife;
      const alpha = Math.max(0, r.life / r.maxLife);
      const radius = 6 + r.maxRadius * progress;
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = Math.max(1.5, 3 * (1 - progress));
      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 7b. Scythe Slash Arcs on hit tiles
    for (const s of this.slashes) {
      const progress = 1 - s.life / s.maxLife;
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 3.5 * (1 - progress * 0.5);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, s.angle, s.angle + 1.9);
      ctx.stroke();
      ctx.restore();
    }

    // 8. Chain Scythe energy arcs (vivid double-layered lightning!)
    for (const arc of this.arcs) {
      const alpha = Math.max(0, arc.life / arc.maxLife);
      const midX = (arc.x1 + arc.x2) / 2 + (Math.random() - 0.5) * 12;
      const midY = (arc.y1 + arc.y2) / 2 + (Math.random() - 0.5) * 12;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(92, 232, 255, ${alpha * 0.75})`;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(arc.x1, arc.y1);
      ctx.lineTo(midX, midY);
      ctx.lineTo(arc.x2, arc.y2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(245, 253, 255, ${alpha})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(arc.x1, arc.y1);
      ctx.lineTo(midX, midY);
      ctx.lineTo(arc.x2, arc.y2);
      ctx.stroke();
      ctx.restore();
    }

    // 9. Bee Helpers hovering over tiles (with tiny ground shadows!)
    for (const helper of state.currentRun.helpers) {
      const hx = this.gridX + helper.x * stride - this.tileGap / 2;
      const baseHy = this.gridY + helper.y * stride - this.tileGap / 2;
      const bob = reduced ? 0 : Math.sin(this.elapsed * 8 + helper.x) * 3;
      const beeSize = Math.floor(this.tileSize * 0.64);
      this.drawContactShadow(ctx, hx, baseHy + beeSize * 0.45, 7, 2.5);
      if (eternalSap && !reduced) {
        ctx.fillStyle = 'rgba(186, 242, 255, 0.35)';
        ctx.beginPath();
        ctx.arc(hx, baseHy + bob, beeSize * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.drawImage(
        getSpriteCanvas('bee'),
        Math.floor(hx - beeSize / 2),
        Math.floor(baseHy + bob - beeSize / 2),
        beeSize,
        beeSize,
      );
    }

    // 10. Living Ambient Weather & Seasonal Atmosphere
    if (!reduced) {
      if (weather === 'sunny' && seasonId !== 'starlight' && seasonId !== 'twilight') {
        // Warm diagonal sunbeams streaming from top-left
        ctx.save();
        ctx.fillStyle = 'rgba(255, 244, 196, 0.075)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(width * 0.45, 0);
        ctx.lineTo(width * 0.85, height);
        ctx.lineTo(width * 0.25, height);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (weather === 'drizzle') {
        // Gentle ambient drizzle streaks
        ctx.fillStyle = 'rgba(195, 232, 255, 0.35)';
        for (let i = 0; i < 16; i++) {
          const rx = (i * 47 + this.elapsed * 90) % width;
          const ry = (i * 61 + this.elapsed * 260) % height;
          ctx.fillRect(Math.floor(rx), Math.floor(ry), 1.5, 8);
        }
      } else if (weather === 'golden_breeze') {
        // Drifting golden pollen motes
        ctx.fillStyle = 'rgba(255, 232, 130, 0.65)';
        for (let i = 0; i < 12; i++) {
          const px = (i * 63 + this.elapsed * 22) % width;
          const py = ((i * 53 + Math.sin(this.elapsed * 1.5 + i) * 18) % height + height) % height;
          ctx.fillRect(Math.floor(px), Math.floor(py), 3, 3);
        }
      }

      // Active 4-Season Calendar atmospheric particles (once Ascension 1+ unlocked!)
      const calSeason = getActiveCalendarSeason(state.allRun);
      if (calSeason === 'spring') {
        for (let i = 0; i < 12; i++) {
          const px = (i * 59 + this.elapsed * 18 + Math.sin(this.elapsed * 1.8 + i) * 14) % width;
          const py = (i * 47 + this.elapsed * 22) % height;
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 206, 224, 0.8)' : 'rgba(255, 250, 240, 0.8)';
          ctx.fillRect(Math.floor((px + width) % width), Math.floor(py), 3, 2);
        }
      } else if (calSeason === 'summer') {
        ctx.fillStyle = 'rgba(255, 232, 120, 0.55)';
        for (let i = 0; i < 10; i++) {
          const px = (i * 71 + this.elapsed * 14) % width;
          const py = ((i * 53 + Math.sin(this.elapsed * 2 + i) * 16) % height + height) % height;
          ctx.fillRect(Math.floor(px), Math.floor(py), 3, 3);
        }
      } else if (calSeason === 'autumn') {
        for (let i = 0; i < 14; i++) {
          const px = (i * 61 + this.elapsed * 26 + Math.sin(this.elapsed * 2.2 + i) * 18) % width;
          const py = (i * 43 + this.elapsed * 28) % height;
          ctx.fillStyle = i % 2 === 0 ? 'rgba(232, 118, 46, 0.85)' : 'rgba(245, 184, 62, 0.85)';
          ctx.fillRect(Math.floor((px + width) % width), Math.floor(py), 4, 3);
        }
      } else if (calSeason === 'winter') {
        ctx.fillStyle = 'rgba(205, 242, 255, 0.08)';
        ctx.fillRect(0, 0, width, height);
        for (let i = 0; i < 22; i++) {
          const px = (i * 53 + Math.sin(this.elapsed * 1.4 + i) * 16) % width;
          const py = (i * 41 + this.elapsed * (24 + (i % 3) * 8)) % height;
          ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 255, 255, 0.9)' : 'rgba(194, 240, 255, 0.75)';
          ctx.fillRect(Math.floor((px + width) % width), Math.floor(py), i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2);
        }
      }

      // Drifting autumn leaves or celestial fireflies
      if (state.allRun.year >= 2 || eternalSap || seasonId === 'starlight' || seasonId === 'twilight') {
        ctx.fillStyle = seasonId === 'starlight' || eternalSap ? '#baf2ff' : '#fff2b2';
        for (let i = 0; i < 7; i++) {
          const fxP = width * 0.12 + (Math.sin(this.elapsed * 0.7 + i * 2.1) + 1) * 0.38 * width;
          const fyP = height * 0.15 + (Math.cos(this.elapsed * 0.55 + i * 1.7) + 1) * 0.38 * height;
          ctx.fillRect(Math.floor(fxP), Math.floor(fyP), 3, 3);
        }
      }
    }

    // 10b. Golden Butterfly roaming across the farm (unlocked at Obelisk #3 — Stèle d'Ambre!)
    this.lastButterflyCooldownMult = getButterflyCooldownMultiplier(state.allRun);
    if (state.allRun.obeliskLevel < 3) {
      this.butterfly.active = false;
    } else if (this.butterfly.active) {
      this.butterfly.x += this.butterfly.vx * dt;
      this.butterfly.phase += dt * 4.2;
      this.butterfly.y = this.butterfly.baseY + Math.sin(this.butterfly.phase) * 18;
      if (!reduced && Math.random() < Math.min(1, dt * 15)) {
        this.particles.push({
          x: this.butterfly.x,
          y: this.butterfly.y + 4,
          vx: (Math.random() - 0.5) * 12,
          vy: 10,
          size: 3,
          color: '#fff2b2',
          life: 0.4,
          maxLife: 0.4,
          gravity: 25,
        });
      }
      if (this.butterfly.x > width + 36 || this.butterfly.x < -36) {
        this.butterfly.active = false;
        const mult = getButterflyCooldownMultiplier(state.allRun);
        this.butterfly.cooldown = (40 + Math.random() * 28) * mult;
      } else {
        const flap = reduced ? 1 : 0.78 + 0.22 * Math.abs(Math.sin(this.elapsed * 14));
        const bw = Math.floor(34 * flap);
        const bh = 34;
        this.drawContactShadow(ctx, this.butterfly.x, this.butterfly.y + 18, 8, 3);
        ctx.drawImage(
          getSpriteCanvas('butterfly'),
          Math.floor(this.butterfly.x - bw / 2),
          Math.floor(this.butterfly.y - bh / 2),
          bw,
          bh,
        );
      }
    } else {
      this.butterfly.cooldown -= dt;
      if (this.butterfly.cooldown <= 0 && width > 100) {
        const fromLeft = Math.random() < 0.5;
        this.butterfly.active = true;
        this.butterfly.x = fromLeft ? -18 : width + 18;
        this.butterfly.vx = fromLeft ? 34 : -34;
        this.butterfly.baseY = this.gridY + Math.random() * Math.max(40, this.tileSize * 2.6);
        this.butterfly.y = this.butterfly.baseY;
        this.butterfly.phase = 0;
      }
    }

    // 11. Active Spell & Solar Dew overlays (bold, unmistakable visual feedback!)
    if (this.rainOverlay > 0) {
      const a = Math.min(1, this.rainOverlay);
      ctx.fillStyle = `rgba(68, 178, 235, ${a * 0.24})`;
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = `rgba(196, 240, 255, ${a * 0.9})`;
      ctx.lineWidth = 2;
      for (let i = 0; i < 48; i++) {
        const rx = (i * 41 + this.elapsed * 290) % (width + 20) - 10;
        const ry = (i * 31 + this.elapsed * 480) % height;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4, ry + 14);
        ctx.stroke();
      }
    }

    if (this.solarDewOverlay > 0) {
      const a = Math.min(1, this.solarDewOverlay);
      ctx.fillStyle = `rgba(255, 230, 120, ${a * 0.3})`;
      ctx.fillRect(fx, fy, fw, fh);
    }

    if (this.amberOverlay > 0) {
      const a = Math.min(1, this.amberOverlay);
      const g = ctx.createRadialGradient(
        this.treeRect.x + this.treeRect.w * 0.5,
        this.treeRect.y + this.treeRect.h * 0.5,
        8,
        this.gridX + gridTotal * 0.5,
        this.gridY + gridTotal * 0.5,
        gridTotal * 0.85,
      );
      g.addColorStop(0, `rgba(255, 214, 77, ${a * 0.45})`);
      g.addColorStop(1, 'rgba(255, 180, 40, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
    }

    if (this.slashOverlay > 0) {
      const a = Math.min(1, this.slashOverlay / 0.85);
      const gcx = this.gridX + gridTotal / 2;
      const gcy = this.gridY + gridTotal / 2;
      ctx.save();
      ctx.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        const r = gridTotal * (0.32 + k * 0.14);
        ctx.strokeStyle = `rgba(255, 194, 58, ${a * 0.85})`;
        ctx.lineWidth = 10 - k * 2;
        ctx.beginPath();
        ctx.arc(gcx, gcy, r, -0.7 + k * 0.3, 2.3 + k * 0.25);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255, 252, 232, ${a})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(gcx, gcy, r, -0.6 + k * 0.3, 2.2 + k * 0.25);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 12. Ambient Mother Tree falling leaves, Swipe Trail, Flying Harvest Orbs & Pixel Particles
    for (const lf of this.leaves) {
      ctx.globalAlpha = Math.min(1, (lf.life / lf.maxLife) * 1.4);
      ctx.fillStyle = lf.color;
      ctx.fillRect(Math.floor(lf.x), Math.floor(lf.y), 4, 3);
    }
    ctx.globalAlpha = 1;

    if (this.trail.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < this.trail.length; i++) {
        const a = this.trail[i - 1];
        const b = this.trail[i];
        const alpha = Math.max(0, b.life / b.maxLife);
        ctx.strokeStyle = `rgba(255, 245, 196, ${alpha * 0.55})`;
        ctx.lineWidth = Math.max(2, 7 * alpha);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const orb of this.orbs) {
      const u = Math.min(1, orb.t);
      // Smooth ease-in-out quadratic Bezier toward TopHud
      const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      const inv = 1 - ease;
      const ox = inv * inv * orb.startX + 2 * inv * ease * orb.ctrlX + ease * ease * orb.endX;
      const oy = inv * inv * orb.startY + 2 * inv * ease * orb.ctrlY + ease * ease * orb.endY;
      ctx.globalAlpha = u > 0.85 ? (1 - u) / 0.15 : 1;
      ctx.fillStyle = '#332014';
      ctx.fillRect(Math.floor(ox - orb.size / 2 - 1), Math.floor(oy - orb.size / 2 - 1), orb.size + 2, orb.size + 2);
      ctx.fillStyle = orb.color;
      ctx.fillRect(Math.floor(ox - orb.size / 2), Math.floor(oy - orb.size / 2), orb.size, orb.size);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.floor(ox - orb.size / 2 + 1), Math.floor(oy - orb.size / 2 + 1), 2, 2);
    }
    ctx.globalAlpha = 1;

    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // 13. High-contrast floating damage & proc popups (with pill backdrop for key procs!)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of this.texts) {
      const progress = 1 - t.life / t.maxLife;
      const pop = !reduced && progress < 0.16 ? 1 + (1 - progress / 0.16) * 0.24 : 1;
      const alpha = Math.min(1, (t.life / t.maxLife) * 1.6);
      ctx.globalAlpha = alpha;
      const fontSize = Math.round(14 * t.scale * pop);
      ctx.font = `900 ${fontSize}px ui-rounded, system-ui, sans-serif`;
      if (t.pillBg) {
        const tw = ctx.measureText(t.text).width + 12;
        const th = fontSize + 6;
        ctx.fillStyle = t.pillBg;
        ctx.fillRect(Math.floor(t.x - tw / 2), Math.floor(t.y - th / 2), Math.ceil(tw), th);
        ctx.strokeStyle = t.color;
        ctx.lineWidth = 1.25;
        ctx.strokeRect(Math.floor(t.x - tw / 2), Math.floor(t.y - th / 2), Math.ceil(tw), th);
      } else {
        ctx.strokeStyle = '#1f1108';
        ctx.lineWidth = 4;
        ctx.strokeText(t.text, t.x, t.y);
      }
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;

    // 14. Cinematic Spell / Level-Up Banner above the plot
    if (this.spellBanner) {
      const b = this.spellBanner;
      const alpha = Math.min(1, (b.life / b.maxLife) * 2.5);
      const bx = this.gridX + gridTotal / 2;
      const by = Math.max(26, this.gridY - 22);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '900 13px ui-rounded, system-ui, sans-serif';
      const tw = ctx.measureText(b.label).width + 22;
      const th = 24;
      ctx.fillStyle = b.bg;
      ctx.fillRect(Math.floor(bx - tw / 2), Math.floor(by - th / 2), Math.ceil(tw), th);
      ctx.strokeStyle = b.border;
      ctx.lineWidth = 2;
      ctx.strokeRect(Math.floor(bx - tw / 2), Math.floor(by - th / 2), Math.ceil(tw), th);
      ctx.fillStyle = b.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.label, bx, by);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawContactShadow(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
  ): void {
    ctx.fillStyle = 'rgba(26, 17, 10, 0.26)';
    ctx.beginPath();
    ctx.ellipse(Math.floor(cx), Math.floor(cy), Math.max(3, rx), Math.max(2, ry), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawWindmillSails(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
  ): void {
    ctx.save();
    ctx.translate(Math.floor(cx), Math.floor(cy));
    ctx.rotate(this.windmillAngle);

    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      // Dark outline & wooden arm
      ctx.fillStyle = '#332014';
      ctx.fillRect(-2, 0, 5, radius + 1);
      // Cream canvas sail with warm shadow lattice
      ctx.fillStyle = '#f7ebd4';
      ctx.fillRect(2, 5, 6, radius - 6);
      ctx.fillStyle = '#dec9a4';
      ctx.fillRect(6, 5, 2, radius - 6);
      // Crossbars on sail
      ctx.fillStyle = '#8f5b34';
      ctx.fillRect(2, 10, 6, 1);
      ctx.fillRect(2, 16, 6, 1);
      ctx.fillRect(-1, 1, 3, radius - 1);
    }

    // Center brass/wood hub
    ctx.fillStyle = '#332014';
    ctx.fillRect(-4, -4, 8, 8);
    ctx.fillStyle = '#e8b14a';
    ctx.fillRect(-3, -3, 6, 6);
    ctx.fillStyle = '#fff2b2';
    ctx.fillRect(-2, -2, 2, 2);
    ctx.restore();
  }
}
