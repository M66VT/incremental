/** Announcements for new waves, levels, Prestige and the Dew Barrel. */
import { getWaveConfig, getWaveCropShare } from '../../engine/config';
import { formatNumber } from '../../engine/format';
import { MAX_PARTICLES, MAX_RINGS, pushCapped, pushFloatingText, type EffectPools } from './pools';
import type { EventOf, SpawnView } from './spawnTypes';

export function spawnWaveUnlock(fx: EffectPools, ev: EventOf<'wave_unlock'>, view: SpawnView): void {
  const { getCenter, tileSize, reduced } = view;
  const { cx, cy } = getCenter(12); // Center of the 5x5 courtyard
  const { zoneName } = getWaveConfig(ev.wave);
  const isNewZone = zoneName !== getWaveConfig(ev.wave - 1).zoneName;
  const hasNewCrops = getWaveCropShare(ev.wave, 'wheat') < 1;
  if (!reduced) {
    pushCapped(
      fx.rings,
      {
        x: cx,
        y: cy,
        maxRadius: tileSize * 2.6,
        color: hasNewCrops ? '#ff9c66' : '#ffe066',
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
    color: hasNewCrops ? '#ffd0a6' : '#fff3a8',
    glowColor: 'rgba(255, 198, 72, 0.55)',
    scale: 1.12,
    life: 1.45,
    maxLife: 1.45,
  });
}

export function spawnLevelUp(fx: EffectPools, ev: EventOf<'level_up'>, view: SpawnView): void {
  const { getCenter, tileSize, reduced } = view;
  const { cx, cy } = getCenter(12);
  const isMilestone = ev.level % 5 === 0;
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
    text: isMilestone ? `Niveau ${ev.level} — Établi débloqué !` : `Niveau ${ev.level} !`,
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
    fx.shakeMag = Math.max(fx.shakeMag, 5);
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

export function spawnBarrelClaim(fx: EffectPools, ev: EventOf<'barrel_claim'>, view: SpawnView): void {
  const { barrel, reduced } = view;
  if (!reduced) {
    for (let i = 0; i < 18; i++) {
      const life = 0.5 + Math.random() * 0.5;
      const size = 2 + Math.random() * 3;
      pushCapped(
        fx.particles,
        {
          x: barrel.cx,
          y: barrel.cy,
          vx: (Math.random() - 0.5) * 130,
          vy: -60 - Math.random() * 110,
          rot: 0,
          vrot: 0,
          w: size,
          h: size,
          color: i % 3 === 0 ? '#e9fdff' : '#2cc0eb',
          life,
          maxLife: life,
          gravity: 320,
        },
        MAX_PARTICLES,
      );
    }
  }
  pushFloatingText(fx, {
    kind: 'callout',
    x: barrel.cx,
    y: barrel.cy - 24,
    vx: 0,
    vy: -26,
    drag: 1.4,
    text: `+${formatNumber(ev.amount)}`,
    color: '#aef6ff',
    glowColor: 'rgba(76, 232, 255, 0.8)',
    scale: 1.6,
    life: 1.5,
    maxLife: 1.5,
  });
}
