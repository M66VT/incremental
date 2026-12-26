// VFX pools, event-to-effect translation, and foreground/ground effect rendering.

import {
  CARD_TIER_NAMES,
  CROPS,
  FIELDS,
  GOODS,
  GRID_SIZE,
  WAVE_MILESTONE_BY_ID,
} from '../../engine/config';
import { formatDecimal, formatNumber } from '../../engine/format';
import type { CropId, GoodId, VisualEvent } from '../../engine/types';
import { drawTextPill } from './drawPrimitives';
import { getGridCenter, getTileCenter, TILE_COUNT } from './layout';
import type {
  AmbientLeaf,
  ChainArc,
  FarmLayout,
  FloatingText,
  FlyingOrb,
  Particle,
  RingFx,
  SlashFx,
  SpellBanner,
  TileFeedback,
  TrailPoint,
} from './types';

export const MAX_PARTICLES = 220;
export const MAX_RINGS = 28;
export const MAX_SLASHES = 24;
export const MAX_ORBS = 40;
export const MAX_ARCS = 16;
export const MAX_TEXTS = 36;
const MAX_TRAIL = 16;
export const MAX_LEAVES = 8;

const BIOME_START_BY_WAVE = new Map<number, string>(
  Object.values(FIELDS)
    .filter((f) => f.minWave > 1)
    .map((f) => [f.minWave, f.name]),
);

export interface BurstOptions {
  count: number;
  x: number;
  y: number;
  spreadX?: number;
  spreadY?: number;
  vxRange?: number;
  vyMin?: number;
  vyRange?: number;
  radialSpeedMin?: number;
  radialSpeedRange?: number;
  radialVyBias?: number;
  size: number | ((index: number) => number);
  color: string | ((index: number) => string);
  life: number;
  gravity?: number;
}

function pushCapped<T>(pool: T[], item: T, cap: number): void {
  pool.push(item);
  if (pool.length > cap) {
    pool.shift();
  }
}

export class FarmEffects {
  private particles: Particle[] = [];
  private texts: FloatingText[] = [];
  private arcs: ChainArc[] = [];
  private slashes: SlashFx[] = [];
  private rings: RingFx[] = [];
  private orbs: FlyingOrb[] = [];
  private trail: TrailPoint[] = [];
  private leaves: AmbientLeaf[] = [];
  private tileFx: TileFeedback[] = Array.from({ length: TILE_COUNT }, () => ({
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
  private _shakeTime = 0;
  private _treeShake = 0;

  public get shakeTime(): number {
    return this._shakeTime;
  }

  public get treeShake(): number {
    return this._treeShake;
  }

  public get leafCount(): number {
    return this.leaves.length;
  }

  public getTileFx(index: number): TileFeedback {
    return this.tileFx[index];
  }

  public addTrailPoint(localX: number, localY: number, reducedMotion: boolean): void {
    if (reducedMotion) return;
    const prev = this.trail[this.trail.length - 1];
    if (prev && Math.hypot(localX - prev.x, localY - prev.y) < 6) return;
    pushCapped(this.trail, { x: localX, y: localY, life: 0.17, maxLife: 0.17 }, MAX_TRAIL);
  }

  public pushParticle(p: Particle): void {
    pushCapped(this.particles, p, MAX_PARTICLES);
  }

  public pushLeaf(leaf: AmbientLeaf): void {
    if (this.leaves.length >= MAX_LEAVES) return;
    this.leaves.push(leaf);
  }

  private pushRing(r: RingFx): void {
    pushCapped(this.rings, r, MAX_RINGS);
  }

  private pushSlash(s: SlashFx): void {
    pushCapped(this.slashes, s, MAX_SLASHES);
  }

  private pushOrb(o: FlyingOrb): void {
    pushCapped(this.orbs, o, MAX_ORBS);
  }

  private pushArc(a: ChainArc): void {
    pushCapped(this.arcs, a, MAX_ARCS);
  }

  private pushText(t: FloatingText): void {
    pushCapped(this.texts, t, MAX_TEXTS);
  }

  public spawnBurst(opts: BurstOptions): void {
    const spreadX = opts.spreadX ?? 0;
    const spreadY = opts.spreadY ?? 0;
    const isRadial = opts.radialSpeedMin !== undefined;

    for (let i = 0; i < opts.count; i++) {
      let vx: number;
      let vy: number;
      if (isRadial) {
        const ang = (Math.PI * 2 * i) / opts.count;
        const spd = opts.radialSpeedMin! + Math.random() * (opts.radialSpeedRange ?? 0);
        vx = Math.cos(ang) * spd;
        vy = Math.sin(ang) * spd + (opts.radialVyBias ?? 0);
      } else {
        vx = (Math.random() - 0.5) * (opts.vxRange ?? 0);
        vy = -(opts.vyMin ?? 0) - Math.random() * (opts.vyRange ?? 0);
      }

      this.pushParticle({
        x: opts.x + (spreadX > 0 ? (Math.random() - 0.5) * spreadX : 0),
        y: opts.y + (spreadY > 0 ? (Math.random() - 0.5) * spreadY : 0),
        vx,
        vy,
        size: typeof opts.size === 'function' ? opts.size(i) : opts.size,
        color: typeof opts.color === 'function' ? opts.color(i) : opts.color,
        life: opts.life,
        maxLife: opts.life,
        gravity: opts.gravity,
      });
    }
  }

  public pushEvents(
    events: VisualEvent[],
    reducedMotion: boolean,
    layout: FarmLayout,
    onButterflyCatch?: () => { x: number; y: number },
  ): void {
    let waterPopupsThisBatch = 0;
    let normalHitPopupsThisBatch = 0;

    for (const ev of events) {
      if (ev.kind === 'water') {
        const { cx, cy } = getTileCenter(layout, ev.tileIndex);
        this.tileFx[ev.tileIndex].bounce = reducedMotion ? 0 : 0.7;
        this.tileFx[ev.tileIndex].wetness = 1;
        if (!reducedMotion) {
          this.pushRing({
            x: cx,
            y: cy + 4,
            maxRadius: layout.tileSize * 0.52,
            color:
              ev.tag === 'regrow'
                ? '#7cf266'
                : ev.tag === 'crit_ripen'
                  ? '#ffe066'
                  : '#80dcff',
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
        this.spawnBurst({
          count: reducedMotion ? 2 : 7,
          x: cx,
          y: cy - layout.tileSize * 0.15,
          spreadX: layout.tileSize * 0.55,
          vxRange: 52,
          vyMin: 32,
          vyRange: 44,
          size: (i) => (i % 3 === 0 ? 5 : 4),
          color: (i) => (i % 2 === 0 ? '#5ec2f2' : '#c7f0ff'),
          life: 0.48,
        });
      } else if (ev.kind === 'level_up') {
        const { cx, cy } = getGridCenter(layout);
        if (!reducedMotion) {
          this.pushRing({
            x: cx,
            y: cy,
            maxRadius: layout.tileSize * 2.1,
            color: '#8ff578',
            life: 0.65,
            maxLife: 0.65,
          });
          this.spawnBurst({
            count: 22,
            x: cx,
            y: cy,
            radialSpeedMin: 70,
            radialSpeedRange: 90,
            radialVyBias: -35,
            size: (i) => (i % 2 === 0 ? 6 : 5),
            color: (i) => (i % 2 === 0 ? '#8ff578' : '#ffe066'),
            life: 0.85,
          });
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
        const { cx, cy } = getTileCenter(layout, ev.tileIndex);
        this.tileFx[ev.tileIndex].bounce = reducedMotion ? 0 : 1;
        this.tileFx[ev.tileIndex].flash = 0.85;
        this.spawnBurst({
          count: reducedMotion ? 4 : 14,
          x: cx,
          y: cy,
          spreadX: layout.tileSize * 0.6,
          spreadY: layout.tileSize * 0.4,
          vxRange: 105,
          vyMin: 42,
          vyRange: 64,
          size: 5,
          color: (i) => (i % 2 === 0 ? '#7a4d2c' : '#85b85d'),
          life: 0.62,
        });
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
        const { cx, cy } = getTileCenter(layout, ev.tileIndex);
        this.tileFx[ev.tileIndex].bounce = reducedMotion ? 0 : 0.95;
        if (!reducedMotion) {
          this.pushRing({
            x: cx,
            y: cy,
            maxRadius: layout.tileSize * 0.55,
            color: '#fff2a6',
            life: 0.38,
            maxLife: 0.38,
          });
        }
        this.spawnBurst({
          count: reducedMotion ? 1 : 4,
          x: cx,
          y: cy - 8,
          spreadX: 16,
          vxRange: 28,
          vyMin: 24,
          vyRange: 20,
          size: 4,
          color: '#fff5bf',
          life: 0.55,
          gravity: 30,
        });
      } else if (ev.kind === 'chain_arc') {
        const from = getTileCenter(layout, ev.fromTile);
        const to = getTileCenter(layout, ev.toTile);
        if (!reducedMotion) {
          this.pushArc({
            x1: from.cx,
            y1: from.cy,
            x2: to.cx,
            y2: to.cy,
            jitterX: (Math.random() - 0.5) * 12,
            jitterY: (Math.random() - 0.5) * 12,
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
            ? getTileCenter(layout, ev.tileIndex)
            : {
                cx: layout.treeRect.x + layout.treeRect.w * 0.5,
                cy: layout.treeRect.y + layout.treeRect.h * 0.45,
              };
        if (ev.tileIndex === undefined && !reducedMotion) {
          this._treeShake = 0.42;
        }
        if (!reducedMotion) {
          this.pushRing({
            x: pt.cx,
            y: pt.cy,
            maxRadius: 46,
            color: '#ffd24d',
            life: 0.45,
            maxLife: 0.45,
          });
          this.pushOrb({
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
        this.spawnBurst({
          count: reducedMotion ? 4 : 16,
          x: pt.cx,
          y: pt.cy,
          spreadX: 18,
          vxRange: 130,
          vyMin: 45,
          vyRange: 80,
          size: 5,
          color: (i) => (i % 2 === 0 ? '#ffb72b' : '#fff0a6'),
          life: 0.72,
        });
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
        const { cx, cy } = getTileCenter(layout, ev.tileIndex);
        this.tileFx[ev.tileIndex].bounce = reducedMotion
          ? 0
          : ev.astral
            ? 1.3
            : ev.crit
              ? 1.15
              : 0.9;
        this.tileFx[ev.tileIndex].flash = ev.astral ? 1 : ev.crit ? 0.95 : 0.7;

        if (!reducedMotion) {
          this.pushSlash({
            x: cx,
            y: cy,
            radius: layout.tileSize * (ev.astral ? 0.56 : ev.crit ? 0.48 : 0.4),
            angle: -0.9 + (Math.random() - 0.5) * 0.6,
            color: ev.astral ? '#9cf5ff' : ev.crit ? '#ffe066' : '#fff8e0',
            life: 0.22,
            maxLife: 0.22,
          });
        }

        this.spawnBurst({
          count: reducedMotion ? 2 : ev.astral ? 16 : ev.crit ? 10 : 5,
          x: cx,
          y: cy,
          spreadX: 14,
          vxRange: ev.astral ? 175 : ev.crit ? 135 : 75,
          vyMin: 35,
          vyRange: ev.astral ? 95 : ev.crit ? 70 : 45,
          size: ev.astral ? 6 : ev.crit ? 5 : 4,
          color: (i) =>
            ev.astral
              ? i % 2 === 0
                ? '#7ef0ff'
                : '#d9b8ff'
              : ev.crit
                ? '#ffe066'
                : '#fff2b2',
          life: ev.astral ? 0.65 : ev.crit ? 0.5 : 0.35,
        });

        if (ev.astral) {
          if (!reducedMotion) {
            this._shakeTime = Math.max(this._shakeTime, 0.18);
            this.pushRing({
              x: cx,
              y: cy,
              maxRadius: layout.tileSize * 0.85,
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
            this._shakeTime = Math.max(this._shakeTime, 0.11);
            this.pushRing({
              x: cx,
              y: cy,
              maxRadius: layout.tileSize * 0.65,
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
        const { cx } = getGridCenter(layout);
        const cy = layout.gridY - 14;
        const milestone = ev.milestoneId ? WAVE_MILESTONE_BY_ID[ev.milestoneId] : undefined;
        const biomeName = BIOME_START_BY_WAVE.get(ev.wave);
        let label = ev.skipped ? `⚡ SAUT → Vague ${ev.wave} !` : `Palier ${ev.wave} débloqué !`;
        if (milestone) {
          label = `★ V${milestone.wave} : ${milestone.shortLabel} !`;
        } else if (biomeName) {
          label = `★ Palier ${ev.wave} : ${biomeName} !`;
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
        const { cx } = getGridCenter(layout);
        this.pushText({
          x: cx,
          y: layout.gridY + 12,
          vy: -22,
          text: `★ Carte ${name} (${CARD_TIER_NAMES[ev.tier]}) !`,
          color: '#d9b8ff',
          life: 2.0,
          maxLife: 2.0,
          scale: 1.1,
        });
      } else if (ev.kind === 'butterfly_catch') {
        const pos = onButterflyCatch ? onButterflyCatch() : getGridCenter(layout);
        const bx = 'x' in pos ? pos.x : pos.cx;
        const by = 'y' in pos ? pos.y : pos.cy;
        this.spawnBurst({
          count: reducedMotion ? 4 : 20,
          x: bx,
          y: by,
          vxRange: 155,
          vyMin: 45,
          vyRange: 90,
          size: 5,
          color: (i) => (i % 2 === 0 ? '#ffe066' : '#fff6d6'),
          life: 0.78,
        });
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
        const { cx, cy } = getTileCenter(layout, ev.tileIndex);
        if (!reducedMotion) {
          this._shakeTime = Math.max(this._shakeTime, ev.giant || ev.golden ? 0.14 : 0.08);
          this.pushRing({
            x: cx,
            y: cy,
            maxRadius: layout.tileSize * (ev.giant || ev.golden ? 0.72 : 0.52),
            color: ev.golden ? '#ffe066' : ev.giant ? '#b0f578' : '#fff5cf',
            life: 0.36,
            maxLife: 0.36,
          });
          // Launch luminous harvest orb arcing up toward the TopHud crop counter
          const orbCount = ev.golden || ev.giant ? 2 : 1;
          for (let o = 0; o < orbCount; o++) {
            this.pushOrb({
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
        this.spawnBurst({
          count: reducedMotion ? 3 : ev.giant || ev.golden ? 16 : 10,
          x: cx,
          y: cy,
          vxRange: ev.giant ? 150 : 115,
          vyMin: 48,
          vyRange: 68,
          size: ev.golden || ev.giant ? 6 : 5,
          color: (i) => (ev.golden ? '#ffe066' : i % 2 === 0 ? cropColor : '#fff6d6'),
          life: 0.58,
        });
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
          for (let i = 0; i < TILE_COUNT; i++) {
            const col = i % GRID_SIZE;
            const row = Math.floor(i / GRID_SIZE);
            this.tileFx[i].spawnPop = 1 + (col + row) * 0.12;
          }
        }
        const { cx, cy } = getGridCenter(layout);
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
          if (!reducedMotion) this._shakeTime = Math.max(this._shakeTime, 0.22);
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
            this._treeShake = 0.55;
            this._shakeTime = Math.max(this._shakeTime, 0.16);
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

  public update(dt: number): void {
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
    this._shakeTime = Math.max(0, this._shakeTime - dt);
    this._treeShake = Math.max(0, this._treeShake - dt);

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
  }

  /** Renders ground-level effects between plot tiles and bee helpers (rings, slashes, chain arcs). */
  public renderGroundFx(ctx: CanvasRenderingContext2D): void {
    // Expanding tactile ripple rings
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

    // Scythe slash arcs on hit tiles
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

    // Chain Scythe energy arcs (stable jitter stored at creation time)
    for (const arc of this.arcs) {
      const alpha = Math.max(0, arc.life / arc.maxLife);
      const midX = (arc.x1 + arc.x2) / 2 + arc.jitterX;
      const midY = (arc.y1 + arc.y2) / 2 + arc.jitterY;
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
  }

  /** Renders spell overlays, leaves, swipe trail, orbs, particles, floating texts, and spell banner. */
  public renderOverlayAndForeground(
    ctx: CanvasRenderingContext2D,
    layout: FarmLayout,
    elapsed: number,
    reduced: boolean,
  ): void {
    const { width, height, fenceRect, treeRect, gridX, gridY, gridTotal } = layout;

    // Active spell & solar dew overlays
    if (this.rainOverlay > 0) {
      const a = Math.min(1, this.rainOverlay);
      ctx.fillStyle = `rgba(68, 178, 235, ${a * 0.24})`;
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = `rgba(196, 240, 255, ${a * 0.9})`;
      ctx.lineWidth = 2;
      for (let i = 0; i < 48; i++) {
        const rx = ((i * 41 + elapsed * 290) % (width + 20)) - 10;
        const ry = (i * 31 + elapsed * 480) % height;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4, ry + 14);
        ctx.stroke();
      }
    }

    if (this.solarDewOverlay > 0) {
      const a = Math.min(1, this.solarDewOverlay);
      ctx.fillStyle = `rgba(255, 230, 120, ${a * 0.3})`;
      ctx.fillRect(fenceRect.x, fenceRect.y, fenceRect.w, fenceRect.h);
    }

    if (this.amberOverlay > 0) {
      const a = Math.min(1, this.amberOverlay);
      const g = ctx.createRadialGradient(
        treeRect.x + treeRect.w * 0.5,
        treeRect.y + treeRect.h * 0.5,
        8,
        gridX + gridTotal * 0.5,
        gridY + gridTotal * 0.5,
        gridTotal * 0.85,
      );
      g.addColorStop(0, `rgba(255, 214, 77, ${a * 0.45})`);
      g.addColorStop(1, 'rgba(255, 180, 40, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
    }

    if (this.slashOverlay > 0) {
      const a = Math.min(1, this.slashOverlay / 0.85);
      const { cx: gcx, cy: gcy } = getGridCenter(layout);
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

    // Ambient Mother Tree falling leaves
    for (const lf of this.leaves) {
      ctx.globalAlpha = Math.min(1, (lf.life / lf.maxLife) * 1.4);
      ctx.fillStyle = lf.color;
      ctx.fillRect(Math.floor(lf.x), Math.floor(lf.y), 4, 3);
    }
    ctx.globalAlpha = 1;

    // Swipe trail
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

    // Flying harvest orbs
    for (const orb of this.orbs) {
      const u = Math.min(1, orb.t);
      const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      const inv = 1 - ease;
      const ox = inv * inv * orb.startX + 2 * inv * ease * orb.ctrlX + ease * ease * orb.endX;
      const oy = inv * inv * orb.startY + 2 * inv * ease * orb.ctrlY + ease * ease * orb.endY;
      ctx.globalAlpha = u > 0.85 ? (1 - u) / 0.15 : 1;
      ctx.fillStyle = '#332014';
      ctx.fillRect(
        Math.floor(ox - orb.size / 2 - 1),
        Math.floor(oy - orb.size / 2 - 1),
        orb.size + 2,
        orb.size + 2,
      );
      ctx.fillStyle = orb.color;
      ctx.fillRect(Math.floor(ox - orb.size / 2), Math.floor(oy - orb.size / 2), orb.size, orb.size);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.floor(ox - orb.size / 2 + 1), Math.floor(oy - orb.size / 2 + 1), 2, 2);
    }
    ctx.globalAlpha = 1;

    // Pixel particles
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // High-contrast floating damage & proc popups
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of this.texts) {
      const progress = 1 - t.life / t.maxLife;
      const pop = !reduced && progress < 0.16 ? 1 + (1 - progress / 0.16) * 0.24 : 1;
      const alpha = Math.min(1, (t.life / t.maxLife) * 1.6);
      ctx.globalAlpha = alpha;
      const fontSize = Math.round(14 * t.scale * pop);
      const font = `900 ${fontSize}px ui-rounded, system-ui, sans-serif`;
      if (t.pillBg) {
        drawTextPill(ctx, {
          x: t.x,
          y: t.y,
          text: t.text,
          font,
          textColor: t.color,
          bg: t.pillBg,
          borderColor: t.color,
          borderWidth: 1.25,
          padX: 12,
          height: fontSize + 6,
        });
      } else {
        ctx.font = font;
        ctx.strokeStyle = '#1f1108';
        ctx.lineWidth = 4;
        ctx.strokeText(t.text, t.x, t.y);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
      }
    }
    ctx.globalAlpha = 1;

    // Cinematic Spell / Level-Up Banner above the plot
    if (this.spellBanner) {
      const b = this.spellBanner;
      const alpha = Math.min(1, (b.life / b.maxLife) * 2.5);
      const bx = gridX + gridTotal / 2;
      const by = Math.max(26, gridY - 22);
      ctx.save();
      ctx.globalAlpha = alpha;
      drawTextPill(ctx, {
        x: bx,
        y: by,
        text: b.label,
        font: '900 13px ui-rounded, system-ui, sans-serif',
        textColor: b.color,
        bg: b.bg,
        borderColor: b.border,
        borderWidth: 2,
        padX: 22,
        height: 24,
      });
      ctx.restore();
    }
  }
}
