/** Effects for watering, blooming, replanting and newly unlocked plots. */
import { CROPS } from '../../engine/config';
import { MAX_PARTICLES, MAX_RINGS, MAX_SPLASHES, pushCapped, type EffectPools } from './pools';
import type { EventOf, SpawnView } from './spawnTypes';

export function spawnWater(fx: EffectPools, ev: EventOf<'water'>, view: SpawnView): void {
  const { getCenter, tileSize, reduced } = view;
  const { cx, cy } = getCenter(ev.tileIndex);
  const sp = fx.springs[ev.tileIndex];
  // Joyful buoyant upward stretch when watered (clamped so accelerated bursts never stack!)
  sp.velX = Math.max(-7, sp.velX - 4.2);
  sp.velY = Math.min(8.5, sp.velY + 5.4);
  if (!reduced) {
    pushCapped(
      fx.rings,
      {
        x: cx,
        y: cy + tileSize * 0.15,
        maxRadius: tileSize * (ev.splash ? 0.36 : 0.5),
        color: '#73e4ff',
        lineWidth: ev.splash ? 2 : 2.8,
        life: 0.34,
        maxLife: 0.34,
      },
      MAX_RINGS,
    );
    const count = ev.splash ? 4 : 8;
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
      const spd = 45 + Math.random() * 65;
      pushCapped(
        fx.particles,
        {
          x: cx + (Math.random() - 0.5) * tileSize * 0.35,
          y: cy + tileSize * 0.1,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          rot: 0,
          vrot: 0,
          w: 3.5,
          h: 4.5,
          color: i % 2 === 0 ? '#69dcff' : '#d6f7ff',
          life: 0.38 + Math.random() * 0.14,
          maxLife: 0.5,
          gravity: 270,
        },
        MAX_PARTICLES,
      );
    }
  }
}

export function spawnBloom(fx: EffectPools, ev: EventOf<'bloom'>, view: SpawnView): void {
  const { getCenter, tileSize, reduced } = view;
  const { cx, cy } = getCenter(ev.tileIndex);
  const sp = fx.springs[ev.tileIndex];
  sp.scaleX = 1.32;
  sp.scaleY = 0.72;
  sp.velX = -3.5;
  sp.velY = 9.5;
  sp.flash = 0.75;
  sp.delayedHpRatio = 1;

  const cropCfg = CROPS[ev.crop];
  const isGiant = ev.giant;
  if (isGiant) {
    sp.scaleX = 1.46;
    sp.scaleY = 0.64;
    sp.velY = 12;
  }
  if (!reduced) {
    pushCapped(
      fx.rings,
      {
        x: cx,
        y: cy,
        maxRadius: tileSize * (ev.golden ? 1.1 : isGiant ? 0.95 : 0.68),
        color: ev.golden ? '#ffe14d' : isGiant ? '#7ef268' : cropCfg.particleColors[0],
        lineWidth: ev.golden ? 4.5 : isGiant ? 3.8 : 2.6,
        life: isGiant ? 0.52 : 0.45,
        maxLife: isGiant ? 0.52 : 0.45,
      },
      MAX_RINGS,
    );
    const count = ev.golden ? 22 : isGiant ? 18 : 10;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.2;
      const spd = (isGiant ? 64 : 48) + Math.random() * 68;
      pushCapped(
        fx.particles,
        {
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 26,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 9,
          w: isGiant ? 5 : 4,
          h: isGiant ? 4 : 3.5,
          color:
            ev.golden
              ? i % 2 === 0
                ? '#ffd84a'
                : '#fffbe0'
              : isGiant && i % 3 === 0
                ? '#7be35b'
                : cropCfg.particleColors[i % cropCfg.particleColors.length],
          life: isGiant ? 0.6 : 0.52,
          maxLife: isGiant ? 0.6 : 0.52,
          gravity: 120,
        },
        MAX_PARTICLES,
      );
    }

    for (const nIdx of ev.splashedNeighbors) {
      const target = getCenter(nIdx);
      pushCapped(
        fx.splashes,
        { x0: cx, y0: cy, x1: target.cx, y1: target.cy, life: 0.32, maxLife: 0.32 },
        MAX_SPLASHES,
      );
    }
  }
}

export function springReplant(fx: EffectPools, ev: EventOf<'replant'>): void {
  const sp = fx.springs[ev.tileIndex];
  sp.scaleX = 0.65;
  sp.scaleY = 1.3;
  sp.delayedHpRatio = 1;
}

export function spawnUnlockPlots(fx: EffectPools, ev: EventOf<'unlock_plots'>, view: SpawnView): void {
  const { getCenter, tileSize, reduced } = view;
  for (const idx of ev.indices) {
    const { cx, cy } = getCenter(idx);
    const sp = fx.springs[idx];
    sp.scaleX = 1.35;
    sp.scaleY = 0.7;
    sp.flash = 0.85;
    if (!reduced) {
      pushCapped(
        fx.rings,
        {
          x: cx,
          y: cy,
          maxRadius: tileSize * 0.85,
          color: '#9cf578',
          lineWidth: 3,
          life: 0.5,
          maxLife: 0.5,
        },
        MAX_RINGS,
      );
    }
  }
}
