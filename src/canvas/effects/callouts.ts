/** Announcements for new waves and levels. */
import { getWaveConfig } from '../../engine/config';
import { MAX_RINGS, pushCapped, pushFloatingText, type EffectPools } from './pools';
import type { EventOf, SpawnView } from './spawnTypes';

export function spawnWaveUnlock(fx: EffectPools, ev: EventOf<'wave_unlock'>, view: SpawnView): void {
  const { getCenter, tileSize, reduced } = view;
  const { cx, cy } = getCenter(12); // Center of the 5x5 courtyard
  const wCfg = getWaveConfig(ev.wave);
  if (!reduced) {
    pushCapped(
      fx.rings,
      {
        x: cx,
        y: cy,
        maxRadius: tileSize * 2.6,
        color: wCfg.appleChance > 0 ? '#ff9c66' : '#ffe066',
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
    text:
      ev.wave === 8
        ? 'Lisière du Verger — Vague 8 !'
        : ev.wave === 10
          ? 'Porte du Verger — Vague 10 !'
          : `Vague ${ev.wave} débloquée !`,
    color: wCfg.appleChance > 0 ? '#ffd0a6' : '#fff3a8',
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
