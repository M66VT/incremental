/** Everything that decides a Boss fight, summed up in one line of the run log. */
import { getFightStars, type BossFight, type BossFightEvent, type StrikeKind } from '../engine/bossFight';
import { BOSS_FIGHT_SECONDS } from '../engine/config';
import { getBossRequiredDps, getEstimatedBossDps } from '../engine/simulation';
import type { GameState } from '../engine/types';
import { logFight } from './runLogger';

interface FightTally {
  strikes: Partial<Record<StrikeKind, number>>;
  damage: Partial<Record<StrikeKind, number>>;
  crits: number;
  events: Partial<Record<BossFightEvent['kind'], number>>;
  healed: number;
  heldSeconds: number;
}

let running: { fight: BossFight; tally: FightTally } | null = null;

export function startFightLog(fight: BossFight): void {
  if (!import.meta.env.DEV) return;
  running = { fight, tally: { strikes: {}, damage: {}, crits: 0, events: {}, healed: 0, heldSeconds: 0 } };
}

export function countFightTime(holding: boolean, dt: number): void {
  if (running && holding) running.tally.heldSeconds += dt;
}

export function countFightEvent(event: BossFightEvent): void {
  if (!running) return;
  const { tally } = running;
  if (event.kind === 'strike') {
    tally.strikes[event.on] = (tally.strikes[event.on] ?? 0) + 1;
    tally.damage[event.on] = (tally.damage[event.on] ?? 0) + event.damage;
    if (event.crit) tally.crits += 1;
    return;
  }
  tally.events[event.kind] = (tally.events[event.kind] ?? 0) + 1;
  if (event.kind === 'morsel_eaten') tally.healed += event.healed;
}

/** Closes the fight under way, if any: won, lost, or left before its end. */
export function endFightLog(state: GameState, timeScale: number): void {
  if (!running) return;
  const { fight, tally } = running;
  running = null;
  const { bossId, status } = fight;
  const type = status === 'victory' ? 'boss_victory' : status === 'defeat' ? 'boss_flee' : 'boss_quit';
  logFight(
    type,
    {
      bossId,
      remainingHp: Math.max(0, Math.round(fight.hp)),
      maxHp: fight.maxHp,
      elapsedSec: Number((BOSS_FIGHT_SECONDS - fight.timeLeft).toFixed(1)),
      stars: getFightStars(fight),
      phase: fight.phaseIndex + 1,
      zoneHits: fight.zoneHits,
      ruptures: fight.ruptures,
      requiredDps: getBossRequiredDps(bossId),
      expectedDps: getEstimatedBossDps(state),
      ...tally,
      heldSeconds: Number(tally.heldSeconds.toFixed(1)),
    },
    state,
    timeScale,
  );
}
