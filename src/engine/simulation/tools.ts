import { CROPS, TOOL_ORDER, getWaveStats } from '../config';
import type { CropId, GameState, ToolId, VisualEvent, WindGiftReward } from '../types';
import {
  getSeasonModifiers,
  getWindGiftAmberReward,
  getWindGiftMaxCharges,
  getWindGiftRechargeSeconds,
  isToolUnlocked,
} from './modifiers';
import {
  addPlayerXp,
  addSeasonXp,
  addSolarAmber,
  isFairCompleted,
  recordLifetimeResource,
} from './resources';
import {
  getScythePower,
  getToolMaxCharges,
  getToolRechargeSeconds,
  getWaterPower,
  getYieldMultiplier,
} from './stats';
import { growTile, harvestTileInternal } from './waves';

export function tickTools(state: GameState, dt: number): number {
  let restored = 0;
  for (const toolId of TOOL_ORDER) {
    if (!isToolUnlocked(state.allRun, toolId)) continue;
    const tool = state.allRun.tools[toolId];
    const maxCharges = getToolMaxCharges(toolId, state.allRun);
    tool.maxCharges = maxCharges;
    if (tool.charges >= maxCharges) {
      tool.rechargeProgress = 0;
      continue;
    }
    const rechargeTime = getToolRechargeSeconds(toolId, state.allRun);
    tool.rechargeProgress += dt;
    while (tool.rechargeProgress >= rechargeTime && tool.charges < maxCharges) {
      tool.rechargeProgress -= rechargeTime;
      tool.charges += 1;
      restored += 1;
    }
    if (tool.charges >= maxCharges) {
      tool.rechargeProgress = 0;
    }
  }
  return restored;
}

export function tickWindGift(state: GameState, dt: number): number {
  if (state.allRun.obeliskLevel < 3) return 0;
  const gift = state.allRun.windGift;
  const maxCharges = getWindGiftMaxCharges(state.allRun);
  gift.maxCharges = maxCharges;
  if (gift.charges >= maxCharges) {
    gift.rechargeProgress = 0;
    return 0;
  }
  const rechargeSeconds = getWindGiftRechargeSeconds(state.allRun);
  let restored = 0;
  gift.rechargeProgress += dt;
  while (gift.rechargeProgress >= rechargeSeconds && gift.charges < maxCharges) {
    gift.rechargeProgress -= rechargeSeconds;
    gift.charges += 1;
    restored += 1;
  }
  if (gift.charges >= maxCharges) {
    gift.rechargeProgress = 0;
  }
  return restored;
}

export function claimWindGift(
  state: GameState,
  rng: () => number = Math.random,
): WindGiftReward | null {
  const gift = state.allRun.windGift;
  if (gift.charges <= 0) return null;
  gift.charges -= 1;

  const stats = getWaveStats(state.currentRun.currentWave);
  const crop = CROPS[stats.cropId];
  const coins = Math.max(
    18,
    Math.round(crop.sellPrice * stats.baseYield * (8 + state.currentRun.maxWaveUnlocked * 1.6)),
  );
  const dewCharges = 8;
  const amber = getWindGiftAmberReward(state.allRun);
  state.currentRun.coins += coins;
  state.currentRun.dewCharges = Math.min(100, state.currentRun.dewCharges + dewCharges);
  addSolarAmber(state.allRun, amber);

  const rainTool = state.allRun.tools.rain_shower;
  let rainCharge = false;
  if (rainTool.charges < rainTool.maxCharges) {
    rainTool.charges += 1;
    rainCharge = true;
  }

  let ancestralSeed = false;
  if (isFairCompleted(state.allRun, 'fair_wheat') && rng() < 0.25) {
    state.allRun.ancestralSeeds += 1;
    ancestralSeed = true;
  }

  const parts = [`+${amber} Ambre ✦`, `+${coins} or`, `+${dewCharges} Rosées`];
  if (rainCharge) parts.push('+1 Averse');
  if (ancestralSeed) parts.push('+1 Graine !');

  return {
    coins,
    dewCharges,
    amber,
    rainCharge,
    ancestralSeed,
    label: parts.join(' • '),
  };
}

export function catchGoldenButterfly(
  state: GameState,
  events: VisualEvent[] = [],
  rng: () => number = Math.random,
): { coins: number; cropId: CropId; cropAmount: number; amber: number } {
  const stats = getWaveStats(state.currentRun.currentWave);
  const crop = CROPS[stats.cropId];

  let matured = 0;
  for (const tile of state.currentRun.tiles) {
    if (!tile.locked && tile.stage === 'growing' && matured < 3) {
      growTile(tile, tile.maxGrowth, events);
      matured += 1;
    }
  }

  const cropAmount = Math.max(
    3,
    Math.round(3 * stats.baseYield * getYieldMultiplier(state, false, stats.cropId)),
  );
  const coins = Math.max(12, Math.round(cropAmount * crop.sellPrice * 1.2));

  const nectarLvl = state.allRun.amberShopLevels.butterfly_nectar;
  const wingsLvl = state.allRun.workshopLevels.butterfly_wings;
  const summerAmber = getSeasonModifiers(state.allRun).butterflyAmberBonus;
  const amberChance = 0.25 + nectarLvl * 0.06 + wingsLvl * 0.05 + summerAmber;
  let amber = 0;
  if (rng() < Math.min(1, amberChance)) {
    amber = 1;
    if (amberChance > 1 && rng() < amberChance - 1) amber += 1;
    if (nectarLvl >= 4 && rng() < 0.25) amber += 1;
    addSolarAmber(state.allRun, amber);
  }

  state.currentRun.crops[stats.cropId] += cropAmount;
  state.currentRun.coins += coins;
  state.allRun.totalButterfliesCaught += 1;
  recordLifetimeResource(state.allRun, stats.cropId, cropAmount, events);
  addSeasonXp(state.currentRun, 5);
  addPlayerXp(state.allRun, 5, events);

  events.push({ kind: 'butterfly_catch', coins, cropId: stats.cropId, cropAmount, amber });
  return { coins, cropId: stats.cropId, cropAmount, amber };
}

export function useActiveTool(
  state: GameState,
  toolId: ToolId,
  events: VisualEvent[] = [],
  rng: () => number = Math.random,
): boolean {
  if (!isToolUnlocked(state.allRun, toolId)) {
    return false;
  }
  const tool = state.allRun.tools[toolId];
  if (tool.charges <= 0) return false;

  tool.charges -= 1;
  events.push({ kind: 'tool', toolId });

  if (toolId === 'rain_shower') {
    const boost = getWaterPower(state) * 4.5;
    for (const tile of state.currentRun.tiles) {
      growTile(tile, boost, events, { emitWater: true });
    }
  } else if (toolId === 'scythe_sweep') {
    const power = getScythePower(state) * 2;
    for (const tile of [...state.currentRun.tiles]) {
      if (!tile.locked && tile.stage === 'mature') {
        harvestTileInternal(state, tile, power, true, false, events, rng);
      }
    }
  } else if (toolId === 'amber_shake') {
    const lvl = state.allRun.amberShopLevels.amber_shake_unlock;
    const matureTiles = state.currentRun.tiles.filter((t) => !t.locked && t.stage === 'mature');
    const amberGain = 1 + Math.floor(lvl / 2) + (matureTiles.length >= 4 ? 1 : 0);
    addSolarAmber(state.allRun, amberGain);
    events.push({ kind: 'amber_drop', amount: amberGain });
    // Also gently harvest up to 4 mature tiles as the Mother Tree shakes!
    const power = getScythePower(state);
    for (const tile of matureTiles.slice(0, 4)) {
      harvestTileInternal(state, tile, power, true, false, events, rng);
    }
  }

  return true;
}
