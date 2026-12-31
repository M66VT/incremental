/** Effects for scythe hits and harvests. */
import { CROPS } from '../../engine/config';
import { formatDecimal, formatNumber } from '../../engine/format';
import { getRipeSpriteSize } from '../field/cropCut';
import { getGoldenSprite, getSprite } from '../sprites';
import {
  MAX_CUTS,
  MAX_ORBS,
  MAX_PARTICLES,
  MAX_RINGS,
  MAX_SLASHES,
  addImpact,
  getComboHeat,
  pushCapped,
  pushFloatingText,
  type EffectPools,
} from './pools';
import type { EventOf, SpawnView } from './spawnTypes';

/** Characters a damage number may hold at full size. */
const LONG_DAMAGE = 7;

export function spawnHit(fx: EffectPools, ev: EventOf<'hit'>, view: SpawnView): void {
  const { getCenter, tileSize, reduced, pointerPos } = view;
  const { cx, cy } = getCenter(ev.tileIndex);
  const sp = fx.springs[ev.tileIndex];
  // Directional recoil & spring squash
  sp.scaleX = ev.crit ? 1.32 : 1.18;
  sp.scaleY = ev.crit ? 0.72 : 0.84;
  sp.tilt = ev.dx * (ev.crit ? 0.42 : 0.25);
  sp.tiltVel = ev.dx * (ev.crit ? 4.5 : 2.5);
  sp.flash = ev.crit ? 1.0 : 0.72;

  const byBee = ev.source === 'bee';
  if (!reduced && !byBee) addImpact(fx, ev.crit ? 3.6 : 1.6, ev.crit ? 0.028 : 0);

  if (!reduced) {
    const angle = Math.atan2(ev.dy, ev.dx);
    pushCapped(
      fx.slashes,
      {
        x: cx,
        y: cy,
        angle,
        radius: tileSize * (ev.crit ? 0.66 : 0.52),
        crit: ev.crit,
        golden: ev.combo >= 4,
        life: ev.crit ? 0.22 : 0.16,
        maxLife: ev.crit ? 0.22 : 0.16,
      },
      MAX_SLASHES,
    );

    // Sliced bits colored by crop
    const cropCfg = CROPS[ev.crop];
    const strawCount = byBee ? 3 : ev.crit ? 11 : 6;
    for (let i = 0; i < strawCount; i++) {
      const spread = (Math.random() - 0.5) * 1.1;
      const ang = angle + spread;
      const spd = (ev.crit ? 105 : 68) + Math.random() * 80;
      pushCapped(
        fx.particles,
        {
          x: cx + (Math.random() - 0.5) * tileSize * 0.25,
          y: cy + (Math.random() - 0.5) * tileSize * 0.25,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 16,
          w: ev.crit ? 6 : 5,
          h: 2.5,
          color: cropCfg.particleColors[i % cropCfg.particleColors.length],
          life: 0.42 + Math.random() * 0.2,
          maxLife: 0.62,
          gravity: 310,
        },
        MAX_PARTICLES,
      );
    }
  }

  // Anchor damage numbers directly at the click/finger impact point (clamped inside the tile)
  // so they sit naturally under the blade while Harvest gains rise from the top edge!
  const half = tileSize * 0.42;
  const clickX = pointerPos
    ? Math.max(cx - half, Math.min(cx + half, pointerPos.x))
    : cx + (ev.dx >= 0 ? 1 : -1) * (tileSize * 0.16);
  const clickY = pointerPos
    ? Math.max(cy - half * 0.4, Math.min(cy + half, pointerPos.y))
    : cy + tileSize * 0.14;

  // Show normal damage only on non-lethal hits; ALWAYS show big crimson Crit right at click!
  if (ev.hpRatio > 0 || ev.crit) {
    const sideSign = ev.dx >= 0 ? 1 : -1;
    const dmgText = formatDecimal(ev.damage, 1);
    // A wide sweep lands several critical hits at once: each new one is smaller, so all stay readable
    const crits = ev.crit ? fx.texts.filter((text) => text.kind === 'crit').length : 0;
    const crowding = Math.max(0.6, 1 - crits * 0.12);
    pushFloatingText(fx, {
      kind: ev.crit ? 'crit' : 'damage',
      x: clickX,
      y: clickY,
      vx: ev.dx * (ev.crit ? 26 : 22) + sideSign * (ev.crit ? 10 : 8),
      vy: ev.crit ? -28 : -16,
      drag: 3.8,
      text: ev.crit ? `-${dmgText}!` : `-${dmgText}`,
      color: ev.crit ? '#ff332b' : '#ff9c8a',
      glowColor: ev.crit ? 'rgba(255, 36, 28, 0.72)' : undefined,
      // Long numbers shrink, so that a critical hit never covers half the field
      scale: (ev.crit ? 1.32 : 0.86) * crowding * Math.min(1, LONG_DAMAGE / dmgText.length),
      life: ev.crit ? 0.62 : 0.38,
      maxLife: ev.crit ? 0.62 : 0.38,
    });
  }
}

/** How much each kind of harvest celebrates. */
interface ReapStyle {
  shake: number;
  hitstop: number;
  ringRadius: number; // In tiles
  ringColor: string;
  ringWidth: number;
  particles: number;
  speed: number;
  chipSize: number;
  orbs: number;
  textScale: number;
  textLife: number;
}

const GOLD_CHIPS: readonly string[] = ['#fff7c4', '#ffd84a', '#ffb51f', '#ffffff'];

function getReapStyle(ev: EventOf<'reap'>): ReapStyle {
  if (ev.golden) {
    return {
      shake: 5,
      hitstop: 0.05,
      ringRadius: 1.35,
      ringColor: '#ffe14d',
      ringWidth: 5,
      particles: 34,
      speed: 130,
      chipSize: 6,
      orbs: 5,
      textScale: 1.5,
      textLife: 1.35,
    };
  }
  if (ev.giant) {
    return {
      shake: 3.6,
      hitstop: 0.03,
      ringRadius: 1.05,
      ringColor: '#9af788',
      ringWidth: 3.8,
      particles: 20,
      speed: 95,
      chipSize: 7.5,
      orbs: 3,
      textScale: 1.28,
      textLife: 1.05,
    };
  }
  const heat = getComboHeat(ev.combo);
  return {
    shake: ev.source === 'bee' ? 0 : 1.4 + heat * 1.4,
    hitstop: ev.source === 'bee' ? 0 : 0.035,
    ringRadius: 0.72 + heat * 0.3,
    ringColor: CROPS[ev.crop].particleColors[0],
    ringWidth: 2.6 + heat,
    particles: ev.source === 'bee' ? 6 : 10 + Math.round(heat * 7),
    speed: 66 + heat * 34,
    chipSize: 5 + heat * 1.5,
    orbs: ev.source === 'bee' || heat < 0.25 ? 1 : 2,
    textScale: 1 + heat * 0.28,
    textLife: 0.9,
  };
}

export function spawnReap(fx: EffectPools, ev: EventOf<'reap'>, view: SpawnView): void {
  const { getCenter, tileSize, reduced } = view;
  const { cx, cy } = getCenter(ev.tileIndex);
  const sp = fx.springs[ev.tileIndex];
  sp.scaleX = 1.25;
  sp.scaleY = 0.65;
  sp.flash = 0.9;
  sp.delayedHpRatio = 0;

  const style = getReapStyle(ev);
  const cropCfg = CROPS[ev.crop];
  if (reduced) {
    fx.onOrbArrive?.();
  } else {
    addImpact(fx, style.shake, style.hitstop);
    for (let i = 0; i < (ev.golden ? 2 : 1); i++) {
      const life = 0.42 + i * 0.2;
      pushCapped(
        fx.rings,
        {
          x: cx,
          y: cy,
          maxRadius: tileSize * (style.ringRadius + i * 0.5),
          color: i === 0 ? style.ringColor : '#fff7c4',
          lineWidth: style.ringWidth - i * 2,
          life,
          maxLife: life,
        },
        MAX_RINGS,
      );
    }
    spawnCutCrop(fx, ev, cx, cy, tileSize);
    spawnChips(fx, ev, style, cx, cy);
    spawnOrbs(fx, ev, style, cx, cy, view);
  }

  // The amount rises from the top edge of the plot
  pushFloatingText(fx, {
    kind: 'gain',
    icon: ev.golden ? getGoldenSprite(ev.crop) : getSprite(ev.crop),
    x: cx,
    y: cy - tileSize * (ev.giant || ev.golden ? 0.72 : 0.6),
    vx: 0,
    vy: ev.golden ? -74 : -60,
    drag: 2.7,
    text: `+${formatNumber(ev.amount)}`,
    color: ev.golden ? '#ffe45e' : cropCfg.textColor,
    glowColor: ev.golden ? 'rgba(255, 176, 20, 0.95)' : cropCfg.glowColor,
    scale: style.textScale,
    life: style.textLife,
    maxLife: style.textLife,
  });
}

/** The crop comes apart at its stem and its top is thrown the way of the blade. */
function spawnCutCrop(
  fx: EffectPools,
  ev: EventOf<'reap'>,
  cx: number,
  cy: number,
  tileSize: number,
): void {
  const side = ev.dx >= 0 ? 1 : -1;
  const size = getRipeSpriteSize(ev.crop, ev.giant, tileSize);
  pushCapped(
    fx.cuts,
    {
      sprite: ev.golden ? getGoldenSprite(ev.crop) : getSprite(ev.crop),
      x: cx,
      y: cy + tileSize / 2 - size * 0.7,
      vx: side * (60 + Math.random() * 30),
      vy: -150,
      rot: 0,
      vrot: side * (5 + Math.random() * 2),
      size,
      life: 0.45,
      maxLife: 0.45,
    },
    MAX_CUTS,
  );
}

function spawnChips(fx: EffectPools, ev: EventOf<'reap'>, style: ReapStyle, cx: number, cy: number): void {
  const colors = ev.golden ? GOLD_CHIPS : CROPS[ev.crop].particleColors;
  for (let i = 0; i < style.particles; i++) {
    const angle = (Math.PI * 2 * i) / style.particles + Math.random() * 0.3;
    const speed = style.speed * (1 + Math.random());
    pushCapped(
      fx.particles,
      {
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed + ev.dx * 40,
        vy: Math.sin(angle) * speed - 60,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 18,
        w: style.chipSize,
        h: ev.golden ? style.chipSize : style.chipSize * 0.5,
        color: ev.giant && !ev.golden && i % 4 === 0 ? '#7be35b' : colors[i % colors.length],
        life: (ev.golden ? 0.8 : 0.5) + Math.random() * 0.25,
        maxLife: ev.golden ? 1.05 : 0.75,
        gravity: ev.golden ? 220 : 290,
      },
      MAX_PARTICLES,
    );
  }
}

function spawnOrbs(
  fx: EffectPools,
  ev: EventOf<'reap'>,
  style: ReapStyle,
  cx: number,
  cy: number,
  { getCounter }: SpawnView,
): void {
  const counter = getCounter(ev.crop);
  for (let i = 0; i < style.orbs; i++) {
    pushCapped(
      fx.orbs,
      {
        crop: ev.crop,
        golden: ev.golden,
        x0: cx + (Math.random() - 0.5) * 16,
        y0: cy + (Math.random() - 0.5) * 10,
        cx: cx + (Math.random() - 0.5) * 120,
        cy: Math.max(24, cy - 80 - Math.random() * 60),
        tx: counter.x,
        ty: counter.y,
        t: 0,
        duration: 0.5 + i * 0.07,
        size: ev.golden ? 24 : ev.giant ? 23 : 19,
      },
      MAX_ORBS,
    );
  }
}
