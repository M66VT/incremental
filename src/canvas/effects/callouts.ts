/** Announcements: waves, levels, Prestige, combo steps, Frenzy and butterflies. */
import { CROPS, getWaveConfig, getWaveCrops } from '../../engine/config';
import { formatNumber } from '../../engine/format';
import { getActiveItemIconUrl, getCloverPieceIconUrl, getPearlIconUrl, getTalentPointIconUrl } from '../menuIcons';
import { getIconImage } from '../sprites/iconImage';
import {
  MAX_PARTICLES,
  MAX_RINGS,
  addImpact,
  getComboHeat,
  pushCapped,
  pushFloatingText,
  type EffectPools,
} from './pools';
import type { EventOf, SpawnView } from './spawnTypes';

export function spawnWaveUnlock(fx: EffectPools, ev: EventOf<'wave_unlock'>, view: SpawnView): void {
  const { getCenter, tileSize, reduced } = view;
  const { cx, cy } = getCenter(12); // Center of the 5x5 courtyard
  const { zoneName } = getWaveConfig(ev.wave);
  const isNewZone = zoneName !== getWaveConfig(ev.wave - 1).zoneName;
  const crops = getWaveCrops(ev.wave);
  const crop = CROPS[crops[crops.length - 1]]; // The announcement wears the colours of the newest crop
  if (!reduced) {
    pushCapped(
      fx.rings,
      {
        x: cx,
        y: cy,
        maxRadius: tileSize * 2.6,
        color: crop.orbColor,
        lineWidth: 4,
        life: 0.72,
        maxLife: 0.72,
      },
      MAX_RINGS,
    );
  }
  pushFloatingText(fx, {
    kind: 'callout',
    x: cx,
    y: cy - tileSize * 0.4,
    vx: 0,
    vy: -26,
    drag: 2.2,
    text: isNewZone ? `${zoneName} — Vague ${ev.wave} !` : `Vague ${ev.wave} débloquée !`,
    color: crop.textColor,
    glowColor: crop.glowColor,
    scale: 1.12,
    life: 1.45,
    maxLife: 1.45,
  });
}

export function spawnLevelUp(fx: EffectPools, ev: EventOf<'level_up'>, view: SpawnView): void {
  const { getCenter, tileSize, reduced } = view;
  const { cx, cy } = getCenter(12);
  const isMilestone = ev.opensUpgrade;
  if (!reduced && isMilestone) {
    pushCapped(
      fx.rings,
      {
        x: cx,
        y: cy,
        maxRadius: tileSize * 2.1,
        color: '#c99cff',
        lineWidth: 3.5,
        life: 0.62,
        maxLife: 0.62,
      },
      MAX_RINGS,
    );
  }
  pushFloatingText(fx, {
    kind: 'callout',
    x: cx,
    y: cy - tileSize * 0.8,
    vx: 0,
    vy: -30,
    drag: 2.4,
    text: isMilestone ? `Niveau ${ev.level} — Nouveau à l’Établi !` : `Niveau ${ev.level} !`,
    color: isMilestone ? '#f0d6ff' : '#fff3b8',
    glowColor: isMilestone ? 'rgba(176, 112, 255, 0.65)' : 'rgba(255, 212, 84, 0.5)',
    scale: isMilestone ? 1.12 : 0.98,
    life: isMilestone ? 1.35 : 0.95,
    maxLife: isMilestone ? 1.35 : 0.95,
  });
}

/** Prestige ceremony: amber shock waves and a shower of shards over the reborn field. */
export function spawnPrestige(fx: EffectPools, ev: EventOf<'prestige'>, view: SpawnView): void {
  const { getCenter, tileSize, reduced } = view;
  const { cx, cy } = getCenter(12);
  if (!reduced) {
    addImpact(fx, 5);
    for (let i = 0; i < 3; i++) {
      const life = 0.7 + i * 0.35;
      pushCapped(
        fx.rings,
        {
          x: cx,
          y: cy,
          maxRadius: tileSize * (2.2 + i * 1.3),
          color: i === 1 ? '#fff0b0' : '#ffab2e',
          lineWidth: 6 - i,
          life,
          maxLife: life,
        },
        MAX_RINGS,
      );
    }
    const colors = ['#ffe88a', '#f5a623', '#d67413', '#fff8dc'];
    for (let i = 0; i < 90; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 70 + Math.random() * 230;
      const life = 0.9 + Math.random() * 0.9;
      const size = 3 + Math.random() * 5;
      pushCapped(
        fx.particles,
        {
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 120,
          rot: angle,
          vrot: (Math.random() - 0.5) * 8,
          w: size,
          h: size * 1.4,
          color: colors[i % colors.length],
          life,
          maxLife: life,
          gravity: 260,
        },
        MAX_PARTICLES,
      );
    }
  }
  pushFloatingText(fx, {
    kind: 'callout',
    x: cx,
    y: cy - tileSize * 1.2,
    vx: 0,
    vy: -18,
    drag: 1.8,
    text: `+${formatNumber(ev.amberEarned)} Ambre`,
    color: '#ffe9a8',
    glowColor: 'rgba(255, 160, 40, 0.8)',
    scale: 1.5,
    life: 2.4,
    maxLife: 2.4,
  });
}

const COMBO_CALLOUT_EVERY = 10;

/** A word for every tenth step of the combo, over the plot that reached it. */
export function spawnComboStep(fx: EffectPools, ev: EventOf<'reap'>, view: SpawnView): void {
  if (ev.combo < COMBO_CALLOUT_EVERY || ev.combo % COMBO_CALLOUT_EVERY !== 0) return;
  const { cx, cy } = view.getCenter(ev.tileIndex);
  const heat = getComboHeat(ev.combo);
  if (!view.reduced) {
    pushCapped(
      fx.rings,
      {
        x: cx,
        y: cy,
        maxRadius: view.tileSize * (1.2 + heat * 0.6),
        color: '#ffae42',
        lineWidth: 3.5,
        life: 0.5,
        maxLife: 0.5,
      },
      MAX_RINGS,
    );
  }
  pushFloatingText(fx, {
    kind: 'callout',
    x: cx,
    y: cy - view.tileSize * 0.95,
    vx: 0,
    vy: -34,
    drag: 2.4,
    text: `Combo ×${ev.combo}`,
    color: '#ffd68a',
    glowColor: 'rgba(255, 120, 30, 0.8)',
    scale: 1.1 + heat * 0.35,
    life: 0.95,
    maxLife: 0.95,
  });
}

/** Start of a Frenzy: the whole field jumps and embers fly up from the ground. */
export function spawnFrenzyStart(fx: EffectPools, view: SpawnView): void {
  const { getCenter, tileSize, width, height, reduced } = view;
  const { cx, cy } = getCenter(12);
  if (!reduced) {
    addImpact(fx, 5, 0.05);
    for (const sp of fx.springs) {
      sp.scaleX = 0.8;
      sp.scaleY = 1.28;
      sp.flash = Math.max(sp.flash, 0.5);
    }
    for (let i = 0; i < 3; i++) {
      const life = 0.5 + i * 0.18;
      pushCapped(
        fx.rings,
        {
          x: cx,
          y: cy,
          maxRadius: tileSize * (2.4 + i * 1.1),
          color: i === 1 ? '#fff0a0' : '#ff8a2a',
          lineWidth: 7 - i * 1.5,
          life,
          maxLife: life,
        },
        MAX_RINGS,
      );
    }
    const colors = ['#fff0a0', '#ffb03c', '#ff7a2a'];
    for (let i = 0; i < 54; i++) {
      const life = 0.6 + Math.random() * 0.6;
      pushCapped(
        fx.particles,
        {
          x: Math.random() * width,
          y: height * (0.72 + Math.random() * 0.26),
          vx: (Math.random() - 0.5) * 60,
          vy: -190 - Math.random() * 260,
          rot: 0,
          vrot: (Math.random() - 0.5) * 6,
          w: 3 + (i % 3),
          h: 4 + (i % 3) * 2,
          color: colors[i % colors.length],
          life,
          maxLife: life,
          gravity: 40,
        },
        MAX_PARTICLES,
      );
    }
  }
  pushFloatingText(fx, {
    kind: 'callout',
    x: cx,
    y: cy - tileSize * 1.1,
    vx: 0,
    vy: -22,
    drag: 2,
    text: 'Frénésie !',
    color: '#ffe07a',
    glowColor: 'rgba(255, 96, 16, 0.95)',
    scale: 2.1,
    life: 1.5,
    maxLife: 1.5,
  });
}

/** Burst of wing dust, then what the butterfly carried. */
export function spawnButterflyCatch(fx: EffectPools, ev: EventOf<'butterfly_catch'>, view: SpawnView): void {
  const x = ev.x * view.width;
  const y = ev.y * view.height;
  if (!view.reduced) {
    pushCapped(
      fx.rings,
      {
        x,
        y,
        maxRadius: ev.golden ? 62 : 38,
        color: ev.golden ? '#ffe14d' : '#a8ecff',
        lineWidth: ev.golden ? 5 : 3,
        life: 0.45,
        maxLife: 0.45,
      },
      MAX_RINGS,
    );
    const colors = ev.golden ? ['#fff7c4', '#ffd84a', '#ffb51f'] : ['#a8ecff', '#fff8e3', '#ffe680'];
    const count = ev.golden ? 26 : 12;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = (ev.golden ? 60 : 34) + Math.random() * 60;
      pushCapped(
        fx.particles,
        {
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 22,
          rot: angle,
          vrot: (Math.random() - 0.5) * 8,
          w: 3.5,
          h: 3.5,
          color: colors[i % colors.length],
          life: 0.7,
          maxLife: 0.7,
          gravity: 90,
        },
        MAX_PARTICLES,
      );
    }
  }

  const life = ev.golden ? 1.6 : 1.2;
  const gain = { kind: 'gain', vx: 0, vy: -40, drag: 2.4, life, maxLife: life } as const;
  // Kept inside the view, even when caught near an edge
  const textX = Math.max(46, Math.min(view.width - 46, x));
  if (ev.pearls > 0) {
    pushFloatingText(fx, {
      ...gain,
      icon: getIconImage(getPearlIconUrl()),
      x: textX,
      y: y - 8,
      text: `+${ev.pearls}`,
      color: '#c8f8ff',
      glowColor: 'rgba(60, 190, 235, 0.85)',
      scale: ev.golden ? 1.45 : 1.25,
    });
  }
  pushFloatingText(fx, {
    ...gain,
    icon: getIconImage(getActiveItemIconUrl(ev.rewardItem)),
    x: textX,
    y: y - 30,
    text: `+${ev.amount}`,
    color: ev.golden ? '#ffe45e' : '#fff6d8',
    glowColor: ev.golden ? 'rgba(255, 176, 20, 0.95)' : 'rgba(120, 70, 20, 0.6)',
    scale: ev.golden ? 1.55 : 1.25,
  });
}

/** A rare find, a piece or the clover it completes: it rises in the middle of the field, wherever the Pearl came from. */
export function spawnCloverFound(fx: EffectPools, ev: EventOf<'clover_found'>, view: SpawnView): void {
  const x = view.width / 2;
  const y = view.height * 0.42;
  const whole = ev.clovers > 0;
  if (!view.reduced) {
    pushCapped(
      fx.rings,
      { x, y, maxRadius: whole ? 90 : 50, color: '#c9a8ff', lineWidth: 5, life: 0.6, maxLife: 0.6 },
      MAX_RINGS,
    );
  }
  pushFloatingText(fx, {
    kind: 'gain',
    icon: getIconImage(whole ? getTalentPointIconUrl() : getCloverPieceIconUrl()),
    x,
    y,
    vx: 0,
    vy: -26,
    drag: 2,
    text: whole ? `+${ev.clovers} Trèfle` : `+${ev.pieces}`,
    color: '#efe2ff',
    glowColor: 'rgba(130, 80, 230, 0.95)',
    scale: 1.8,
    life: 2,
    maxLife: 2,
  });
}
