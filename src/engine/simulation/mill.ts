import { FAIRS, GOODS, type GoodConfig } from '../config';
import type { FairId, GameState, GoodId, MillSlotState, VisualEvent } from '../types';
import { getMillQueueCap, getSeasonModifiers } from './modifiers';
import {
  addCompanionXp,
  addPlayerXp,
  addResource,
  addSeasonXp,
  addSolarAmber,
  getResourceAmount,
  isCompanionUnlocked,
  isFairCompleted,
  recordLifetimeResource,
} from './resources';
import { getMillSpeedMultiplier } from './stats';

function tryRefillAutoLoop(
  state: GameState,
  slot: MillSlotState,
  recipe: GoodConfig,
  allowAuto: boolean,
): void {
  if (slot.queued <= 0 && allowAuto && slot.autoLoop) {
    if (getResourceAmount(state.currentRun, recipe.inputId) >= recipe.inputAmount) {
      addResource(state.currentRun, recipe.inputId, -recipe.inputAmount);
      slot.queued = 1;
    }
  }
}

export function tickMill(
  state: GameState,
  dt: number,
  craftedOut?: Partial<Record<GoodId, number>>,
  events?: VisualEvent[],
  rng: () => number = Math.random,
): void {
  const allowAuto = state.allRun.workshopLevels.auto_mill_loop > 0;
  const foxDoubleChance = isCompanionUnlocked(state.allRun, 'mill_fox')
    ? (state.allRun.companions.mill_fox.level - 1) * 0.015
    : 0;
  const workshopDoubleChance = state.allRun.workshopLevels.miller_craft * 0.015;
  const autumnDoubleChance = getSeasonModifiers(state.allRun).millDoubleBonus;
  const doubleBatchChance = Math.min(0.85, foxDoubleChance + workshopDoubleChance + autumnDoubleChance);

  for (const slot of state.currentRun.millSlots) {
    if (!slot.recipeId) continue;
    const recipe = GOODS[slot.recipeId];
    const speed = getMillSpeedMultiplier(state, recipe.id);

    tryRefillAutoLoop(state, slot, recipe, allowAuto);

    if (slot.queued <= 0) {
      slot.progress = 0;
      continue;
    }

    slot.progress += dt * speed;
    while (slot.progress >= recipe.craftSeconds && slot.queued > 0) {
      slot.progress -= recipe.craftSeconds;
      slot.queued -= 1;
      const produced = rng() < doubleBatchChance ? 2 : 1;
      state.currentRun.goods[recipe.id] += produced;
      recordLifetimeResource(state.allRun, recipe.id, produced, events);
      addSeasonXp(state.currentRun, 4 * produced);
      addPlayerXp(state.allRun, 4 * produced, events);
      addCompanionXp(state.allRun, 'mill_fox', 3);
      if (craftedOut) {
        craftedOut[recipe.id] = (craftedOut[recipe.id] ?? 0) + produced;
      }

      tryRefillAutoLoop(state, slot, recipe, allowAuto);
    }
  }
}

export function setMillSlotRecipe(state: GameState, slotId: number, recipeId: GoodId): boolean {
  const slot = state.currentRun.millSlots.find((s) => s.id === slotId);
  if (!slot) return false;
  const recipe = GOODS[recipeId];
  if (!isFairCompleted(state.allRun, recipe.requiresFair)) return false;

  if (slot.recipeId && slot.recipeId !== recipeId && slot.queued > 0) {
    const oldRecipe = GOODS[slot.recipeId];
    addResource(state.currentRun, oldRecipe.inputId, slot.queued * oldRecipe.inputAmount);
    slot.queued = 0;
    slot.progress = 0;
  }
  slot.recipeId = recipeId;
  return true;
}

export function queueMillBatch(state: GameState, slotId: number, batches: number): number {
  const slot = state.currentRun.millSlots.find((s) => s.id === slotId);
  if (!slot || !slot.recipeId) return 0;
  const recipe = GOODS[slot.recipeId];
  const cap = getMillQueueCap(state.allRun);
  const space = Math.max(0, cap - slot.queued);
  const affordable = Math.floor(
    getResourceAmount(state.currentRun, recipe.inputId) / recipe.inputAmount,
  );
  const toAdd = Math.min(batches, space, affordable);
  if (toAdd <= 0) return 0;

  addResource(state.currentRun, recipe.inputId, -toAdd * recipe.inputAmount);
  slot.queued += toAdd;
  return toAdd;
}

export function cancelMillSlotQueue(state: GameState, slotId: number): number {
  const slot = state.currentRun.millSlots.find((s) => s.id === slotId);
  if (!slot || !slot.recipeId || slot.queued <= 0) return 0;
  const recipe = GOODS[slot.recipeId];
  const refundedBatches = slot.queued;
  addResource(state.currentRun, recipe.inputId, refundedBatches * recipe.inputAmount);
  slot.queued = 0;
  slot.progress = 0;
  return refundedBatches;
}

export function toggleMillAutoLoop(state: GameState, slotId: number): boolean {
  if (state.allRun.workshopLevels.auto_mill_loop <= 0) return false;
  const slot = state.currentRun.millSlots.find((s) => s.id === slotId);
  if (!slot) return false;
  slot.autoLoop = !slot.autoLoop;
  return true;
}

export function canCompleteFair(state: GameState, fairId: FairId): boolean {
  if (isFairCompleted(state.allRun, fairId)) return false;
  const fair = FAIRS[fairId];
  return fair.requirements.every((r) => state.currentRun.goods[r.goodId] >= r.amount);
}

export function completeFair(
  state: GameState,
  fairId: FairId,
  events: VisualEvent[] = [],
): boolean {
  if (!canCompleteFair(state, fairId)) return false;
  const fair = FAIRS[fairId];
  for (const req of fair.requirements) {
    state.currentRun.goods[req.goodId] -= req.amount;
  }
  state.allRun.completedFairs.push(fairId);
  addSeasonXp(state.currentRun, 35 * fair.order);
  addPlayerXp(state.allRun, 35 * fair.order, events);
  addSolarAmber(state.allRun, fair.amberReward);
  events.push({ kind: 'fair_complete', fairId });
  events.push({ kind: 'amber_drop', amount: fair.amberReward });
  return true;
}
