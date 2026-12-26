import { OBELISK_ATTACK_COOLDOWN, OBELISK_TIERS } from '../config';
import type { GameState, ObeliskFightState, VisualEvent } from '../types';
import { getNextObeliskTier, getSeasonModifiers, isWaveMechanicUnlocked } from './modifiers';
import { addCompanionXp, addPlayerXp, addSeasonXp, addSolarAmber } from './resources';
import { getAstralCritChance, getBeeActionInterval, getCritChance, getScythePower } from './stats';

export function getObeliskBeeDps(state: GameState): number {
  const helperCount = state.currentRun.helpers.length;
  if (helperCount <= 0) return 0;
  const eternalSap = isWaveMechanicUnlocked(state, 'eternal_sap');
  const beeInterval = getBeeActionInterval(state.allRun);
  const powerPerHit = getScythePower(state) * (eternalSap ? 1.0 : 0.75);
  return Number(((helperCount * powerPerHit) / beeInterval).toFixed(2));
}

export function getObeliskEstimatedTotalDamage(state: GameState): number {
  const next = getNextObeliskTier(state.allRun);
  if (!next) return 0;
  const wallBreakerMult = 1 + state.allRun.almanacLevels.wall_breaker * 0.1;
  const baseHit = getScythePower(state) * wallBreakerMult;
  const critChance = getCritChance(state);
  const seasonCritMult = getSeasonModifiers(state.allRun).critDamageMult;
  const avgManualHit = baseHit * (1 + critChance * (2.5 * seasonCritMult - 1));
  const manualDps = avgManualHit / OBELISK_ATTACK_COOLDOWN;
  const beeDps = getObeliskBeeDps(state);
  return Math.round((manualDps + beeDps) * next.timeLimitSeconds);
}

export function isObeliskChallengeReady(state: GameState): boolean {
  const next = getNextObeliskTier(state.allRun);
  if (!next) return false;
  return getObeliskEstimatedTotalDamage(state) >= next.hp * 0.98;
}

export function finalizeObeliskVictory(
  state: GameState,
  fight: ObeliskFightState,
  events: VisualEvent[],
): void {
  const tierCfg = OBELISK_TIERS[fight.tier - 1];
  fight.hp = 0;
  fight.lastResult = 'victory';
  if (!tierCfg) return;
  if (state.allRun.obeliskLevel < tierCfg.level) {
    state.allRun.obeliskLevel = tierCfg.level;
    addPlayerXp(state.allRun, 15 * tierCfg.level, events);
    addSeasonXp(state.currentRun, 10 * tierCfg.level);
    if (tierCfg.level === 3) {
      // Celebratory first Solar Amber & Wind Gift when unlocking Amber Tech Tier!
      addSolarAmber(state.allRun, 2);
      state.allRun.windGift.charges = Math.max(1, state.allRun.windGift.charges);
    }
    events.push({
      kind: 'obelisk_defeated',
      level: tierCfg.level,
      name: tierCfg.name,
      unlockShort: tierCfg.unlockShort,
    });
  }
}

export function startObeliskFight(state: GameState): ObeliskFightState | null {
  const next = getNextObeliskTier(state.allRun);
  if (!next) return null;
  const fight: ObeliskFightState = {
    tier: next.level,
    hp: next.hp,
    maxHp: next.hp,
    timeRemaining: next.timeLimitSeconds,
    timeLimit: next.timeLimitSeconds,
    attackCooldown: 0,
    beeTickTimer: 0,
    damageDealt: 0,
    hitsLanded: 0,
    lastResult: 'none',
  };
  state.currentRun.obeliskFight = fight;
  return fight;
}

export function cancelObeliskFight(state: GameState): void {
  state.currentRun.obeliskFight = null;
}

export function attackObelisk(
  state: GameState,
  events: VisualEvent[] = [],
  rng: () => number = Math.random,
): { dealt: number; crit: boolean; astral: boolean; defeated: boolean } | null {
  const fight = state.currentRun.obeliskFight;
  if (!fight || fight.lastResult !== 'none') return null;
  if (fight.attackCooldown > 0) return null;

  fight.attackCooldown = OBELISK_ATTACK_COOLDOWN;
  const wallBreakerMult = 1 + state.allRun.almanacLevels.wall_breaker * 0.1;
  const baseDmg = getScythePower(state) * wallBreakerMult;
  const seasonMods = getSeasonModifiers(state.allRun);
  const crit = rng() < getCritChance(state);
  const astral = crit && rng() < getAstralCritChance(state);
  const dealt = Number(
    (
      astral
        ? baseDmg * 5 * seasonMods.critDamageMult
        : crit
          ? baseDmg * 2.5 * seasonMods.critDamageMult
          : baseDmg
    ).toFixed(2),
  );

  if (crit) {
    state.allRun.totalLifetimeCrits += 1;
    addCompanionXp(state.allRun, 'night_owl', astral ? 3 : 1);
  }
  if (isWaveMechanicUnlocked(state, 'harvest_momentum')) {
    const rhythmLvl = state.currentRun.benchLevels.harvest_rhythm;
    state.currentRun.momentum = Math.min(100, state.currentRun.momentum + 6 * (1 + rhythmLvl * 0.08));
    state.currentRun.momentumDecayTimer = 4.0 + rhythmLvl * 0.5;
  }

  fight.hp = Math.max(0, Number((fight.hp - dealt).toFixed(2)));
  fight.damageDealt = Number((fight.damageDealt + dealt).toFixed(2));
  fight.hitsLanded += 1;

  if (fight.hp <= 0) {
    finalizeObeliskVictory(state, fight, events);
    return { dealt, crit, astral, defeated: true };
  }
  return { dealt, crit, astral, defeated: false };
}

export function tickObeliskFight(state: GameState, dt: number, events: VisualEvent[]): void {
  const fight = state.currentRun.obeliskFight;
  if (!fight || fight.lastResult !== 'none') return;

  fight.attackCooldown = Math.max(0, fight.attackCooldown - dt);
  fight.timeRemaining = Math.max(0, fight.timeRemaining - dt);

  const beeDps = getObeliskBeeDps(state);
  if (beeDps > 0) {
    fight.beeTickTimer += dt;
    while (fight.beeTickTimer >= 0.5 && fight.hp > 0) {
      fight.beeTickTimer -= 0.5;
      const chunk = Number((beeDps * 0.5).toFixed(2));
      fight.hp = Math.max(0, Number((fight.hp - chunk).toFixed(2)));
      fight.damageDealt = Number((fight.damageDealt + chunk).toFixed(2));
    }
  }

  if (fight.hp <= 0) {
    finalizeObeliskVictory(state, fight, events);
  } else if (fight.timeRemaining <= 0) {
    fight.lastResult = 'defeat';
  }
}
