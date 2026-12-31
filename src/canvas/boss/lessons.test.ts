import { describe, expect, it } from 'vitest';
import { createBossFight, isInZone, stepBossFight } from '../../engine/bossFight';
import { BOSS_LESSONS, BOSS_LESSON_ORDER, BOSS_ORDER } from '../../engine/config';
import { createInitialState } from '../../engine/simulation';
import { getEscape, getLessonView } from './lessons';
import { ArenaCamera } from './camera';

describe('Lesson pictures', () => {
  it('always leads the hand to a safe place on screen', () => {
    const state = createInitialState();
    let checked = 0;
    for (const id of BOSS_ORDER) {
      const fight = createBossFight(id);
      let seed = 7;
      const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 60 * 40; i++) {
        // Quick look at every phase
        fight.hp = fight.maxHp * (i < 800 ? 0.9 : i < 1600 ? 0.4 : 0.2);
        stepBossFight(fight, state, { x: 0, y: 0, holding: false }, 1 / 60, rng);
        // One zone is what a lesson explains; volleys may cover the whole arena
        const zone = fight.zones.find((z) => !z.struck);
        if (!zone) continue;
        const escape = getEscape([zone], zone);
        expect(isInZone(zone, escape), id).toBe(false);
        expect(Math.abs(escape.x), id).toBeLessThan(1);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(100);
  });

  it('has a picture for every lesson, even once the thing is gone', () => {
    const fight = createBossFight('amber_marmot');
    for (const id of BOSS_LESSON_ORDER) {
      const view = getLessonView(id, fight, { x: 0, y: 0 });
      // A hint leaves the camera alone
      if (BOSS_LESSONS[id].hint) expect(view, id).toMatchObject({ zoom: 1, spot: 0 });
      else expect(view.zoom, id).toBeGreaterThan(1);
    }
  });
});

describe('Arena camera', () => {
  it('changes nothing at rest and never shows the outside', () => {
    const camera = new ArenaCamera();
    expect(camera.unproject({ x: 50, y: 80 })).toEqual({ x: 50, y: 80 });
    for (let i = 0; i < 200; i++) camera.step({ x: 5, y: 5 }, 1.5, 390, 700, 1 / 60);
    for (const corner of [{ x: 0, y: 0 }, { x: 390, y: 700 }]) {
      const { x, y } = camera.unproject(corner);
      expect(x).toBeGreaterThanOrEqual(-0.001);
      expect(y).toBeGreaterThanOrEqual(-0.001);
      expect(x).toBeLessThanOrEqual(390.001);
      expect(y).toBeLessThanOrEqual(700.001);
    }
  });
});
