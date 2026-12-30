import { describe, expect, it } from 'vitest';
import { deserializeState } from '../../engine/save';
import { getActiveBossId, isBossDefeated } from '../../engine/simulation';
import { planBossFight } from './botChoices';
import { readGames } from './logs';
import { playToBoss, type StartingPoint } from './startingPoints';

describe('starting points', () => {
  it('stop right before a boss the player can beat, or right after its defeat', () => {
    const points: StartingPoint[] = [];
    playToBoss({ profile: 'average', boss: 'orchard_boar' }, { onPoint: (point) => points.push(point) });
    // The bosses met on the way come too
    expect(points.map(({ boss, moment }) => `${boss} ${moment}`)).toEqual([
      'amber_marmot before',
      'amber_marmot after',
      'barn_ram before',
      'barn_ram after',
      'orchard_boar before',
      'orchard_boar after',
    ]);
    const [, , , , before, after] = points;
    const ready = deserializeState(before.save)!;
    expect(getActiveBossId(ready)).toBe('orchard_boar');
    expect(isBossDefeated(ready, 'amber_marmot')).toBe(true);
    expect(planBossFight(ready, 'aim')).not.toBeNull();
    expect(ready.upgrades.scythe_damage).toBeGreaterThan(0);
    expect(isBossDefeated(deserializeState(after.save)!, 'orchard_boar')).toBe(true);
    expect(after.t).toBeGreaterThan(before.t);
  });

  it('are never read as real games, even after a page reload', () => {
    const line = (type: string, minute: number, simSec: number) =>
      JSON.stringify({
        ts: `2026-12-29T10:0${minute}:00.000Z`,
        simSec,
        type,
        snap: { w: 1, maxW: 1, lvl: 1, p: 0, plots: 1, dmg: 1, water: 0.58, wheat: 0 },
      });
    const own = [line('save_reset', 0, 0), line('snapshot', 2, 120)];
    const test = [line('dev_start', 3, 0), line('snapshot', 8, 300)];
    const games = readGames([
      { file: 'a', text: own.join('\n') },
      { file: 'b', text: test.join('\n') },
    ]);
    expect(games.map(({ duration }) => duration)).toEqual([120]);
  });
});
