import type { GameState, VisualEvent } from '../types';
import { fulfillAllReadyContracts, tickMarket } from './market';
import { tickMill } from './mill';
import { getAutoSprinklerInterval } from './modifiers';
import { tickObeliskFight } from './obelisk';
import { getGrowthSpeedMultiplier } from './stats';
import { claimWindGift, tickTools, tickWindGift } from './tools';
import { buyAllAffordableBenchUpgrades } from './upgrades';
import { growTile, tickHelpers } from './waves';

export function stepSimulation(
  state: GameState,
  dt: number,
  events: VisualEvent[] = [],
  rng: () => number = Math.random,
): VisualEvent[] {
  if (dt <= 0) return events;

  state.weatherClockSeconds += dt;

  // 0a. Active Obelisk Boss Fight timer & Bee auto-attacks
  tickObeliskFight(state, dt, events);

  // 0. Harvest Momentum decay (Wave 35+)
  if (state.currentRun.momentum > 0) {
    const remainingDt = Math.max(0, dt - state.currentRun.momentumDecayTimer);
    state.currentRun.momentumDecayTimer = Math.max(0, state.currentRun.momentumDecayTimer - dt);
    if (remainingDt > 0) {
      state.currentRun.momentum = Math.max(0, state.currentRun.momentum - 14 * remainingDt);
    }
  }

  // 1. Natural crop growth
  const growthSpeed = getGrowthSpeedMultiplier(state);
  for (const tile of state.currentRun.tiles) {
    growTile(tile, dt * growthSpeed, events);
  }

  // 2. Helpers (Bees)
  tickHelpers(state, dt, events, rng);

  // 3. Mill production
  tickMill(state, dt, undefined, events, rng);

  // 4. Market timers, Active tools & Wind Gift recharge
  tickMarket(state, dt, rng);
  tickTools(state, dt);
  tickWindGift(state, dt);

  // 5. Auto-collect Wind Gifts if "Luciole du Vent" is unlocked in Amber Shop
  if (state.allRun.amberShopLevels.auto_wind_gift > 0 && state.allRun.windGift.charges > 0) {
    const reward = claimWindGift(state, rng);
    if (reward && reward.amber > 0) {
      events.push({ kind: 'amber_drop', amount: reward.amber });
    }
  }

  // 6. Permanent Auto-Sprinkler (Fontaine du Clos from Mill Atelier): instantly blooms a growing tile!
  const sprinklerInterval = getAutoSprinklerInterval(state.allRun);
  if (sprinklerInterval !== null) {
    state.currentRun.sprinklerTimer += dt;
    while (state.currentRun.sprinklerTimer >= sprinklerInterval) {
      state.currentRun.sprinklerTimer -= sprinklerInterval;
      const growing = state.currentRun.tiles.filter((t) => !t.locked && t.stage === 'growing');
      if (growing.length > 0) {
        const pick = growing[Math.floor(rng() * growing.length)];
        growTile(pick, pick.maxGrowth, events, { emitWater: true });
      }
    }
  }

  // 7. Permanent Auto-Établi (from Mill Atelier): smoothly buys affordable temporary Bench upgrades
  if (state.allRun.workshopLevels.auto_bench > 0 && state.allRun.autoBenchEnabled) {
    state.currentRun.autoBenchTimer += dt;
    if (state.currentRun.autoBenchTimer >= 1.2) {
      state.currentRun.autoBenchTimer = 0;
      buyAllAffordableBenchUpgrades(state);
    }
  }

  // 8. Seasonal Auto-Deliver Contracts (reset on Ascension)
  if (
    state.currentRun.contractUpgradeLevels.auto_deliver > 0 &&
    state.currentRun.autoContractEnabled
  ) {
    state.currentRun.autoContractTimer += dt;
    if (state.currentRun.autoContractTimer >= 1.5) {
      state.currentRun.autoContractTimer = 0;
      const autoRes = fulfillAllReadyContracts(state, rng);
      if (autoRes.totalAmber > 0) {
        events.push({ kind: 'amber_drop', amount: autoRes.totalAmber });
      }
    }
  }

  return events;
}
