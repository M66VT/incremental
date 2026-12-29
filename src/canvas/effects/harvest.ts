/** Effects for scythe hits and harvests. */
import { CROPS } from '../../engine/config';
import { MAX_ORBS, MAX_PARTICLES, MAX_RINGS, MAX_SLASHES, pushCapped, pushFloatingText, type EffectPools } from './pools';
import type { EventOf, SpawnView } from './spawnTypes';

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

  if (ev.crit && !reduced) {
    fx.hitstop = Math.max(fx.hitstop, 0.028);
    fx.shakeMag = Math.max(fx.shakeMag, 4.2);
  } else if (!reduced) {
    fx.shakeMag = Math.max(fx.shakeMag, 1.4);
  }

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

    // Sliced bits colored by crop (golden straw for Wheat, ember-red & leaf for Apple!)
    const cropCfg = CROPS[ev.crop];
    const strawCount = ev.crit ? 12 : 6;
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
    const dmgText = Number.isInteger(ev.damage)
      ? String(ev.damage)
      : ev.damage.toFixed(1).replace('.', ',');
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
      scale: ev.crit ? 1.32 : 0.86,
      life: ev.crit ? 0.62 : 0.38,
      maxLife: ev.crit ? 0.62 : 0.38,
    });
  }
}

export function spawnReap(fx: EffectPools, ev: EventOf<'reap'>, view: SpawnView): void {
  const { getCenter, tileSize, reduced } = view;
  const { cx, cy } = getCenter(ev.tileIndex);
  const sp = fx.springs[ev.tileIndex];
  sp.scaleX = 1.25;
  sp.scaleY = 0.65;
  sp.flash = 0.9;
  sp.delayedHpRatio = 0;

  const cropCfg = CROPS[ev.crop];
  const isRich = ev.crop !== 'wheat'; // Later crops get a bigger burst
  const isGiant = ev.giant;
  if (!reduced) {
    fx.shakeMag = Math.max(fx.shakeMag, isGiant ? 4.8 : isRich ? 4.2 : 2.6);
    if (isRich || isGiant) fx.hitstop = Math.max(fx.hitstop, 0.03);

    pushCapped(
      fx.rings,
      {
        x: cx,
        y: cy,
        maxRadius: tileSize * (isGiant ? 1.05 : isRich ? 0.9 : 0.72),
        color: isGiant ? '#9af788' : isRich ? cropCfg.particleColors[0] : '#fff0b3',
        lineWidth: isGiant ? 3.8 : isRich ? 3.2 : 2.6,
        life: isGiant ? 0.48 : 0.42,
        maxLife: isGiant ? 0.48 : 0.42,
      },
      MAX_RINGS,
    );

    const burstCount = isGiant ? 22 : isRich ? 16 : 12;
    for (let i = 0; i < burstCount; i++) {
      const ang = (Math.PI * 2 * i) / burstCount + Math.random() * 0.3;
      const spd = (isGiant ? 95 : isRich ? 82 : 65) + Math.random() * 88;
      pushCapped(
        fx.particles,
        {
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd + ev.dx * 40,
          vy: Math.sin(ang) * spd - (isGiant ? 70 : 55),
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 18,
          w: isGiant ? 7.5 : 6,
          h: isGiant ? 3.5 : 3,
          color:
            isGiant && i % 4 === 0
              ? '#7be35b'
              : cropCfg.particleColors[i % cropCfg.particleColors.length],
          life: 0.55 + Math.random() * 0.25,
          maxLife: 0.8,
          gravity: 280,
        },
        MAX_PARTICLES,
      );
    }

    const orbCount = isGiant ? 3 : isRich ? 2 : ev.combo >= 4 ? 2 : 1;
    for (let i = 0; i < orbCount; i++) {
      pushCapped(
        fx.orbs,
        {
          x0: cx + (Math.random() - 0.5) * 16,
          y0: cy + (Math.random() - 0.5) * 10,
          cx: cx + (Math.random() - 0.5) * 110,
          cy: Math.max(24, cy - 70 - Math.random() * 55),
          tx: isRich ? 100 : 32,
          ty: 14,
          t: 0,
          duration: 0.48 + i * 0.07,
          color: cropCfg.orbColor,
          size: isGiant ? 6.5 : isRich ? 6 : 5,
        },
        MAX_ORBS,
      );
    }
  } else {
    fx.onOrbArrive?.();
  }

  // Harvest quantity rises smoothly right from the TOP edge of the tile (larger on Giant!)
  pushFloatingText(fx, {
    kind: 'harvest',
    crop: ev.crop,
    x: cx,
    y: cy - tileSize * (isGiant ? 0.72 : 0.6),
    vx: 0,
    vy: isGiant ? -68 : -60,
    drag: 2.7,
    text: `+${ev.amount}`,
    color: cropCfg.textColor,
    glowColor: cropCfg.glowColor,
    scale: isGiant ? 1.28 : isRich ? 1.12 : 1.04,
    life: isGiant ? 1.05 : 0.92,
    maxLife: isGiant ? 1.05 : 0.92,
  });
}
