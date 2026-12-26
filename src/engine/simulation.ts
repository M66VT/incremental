/**
 * Public barrel for the pure game simulation engine (strict L0 → L6 DAG under `./simulation/`).
 * UI and canvas modules should import selectors and actions from here rather than deep submodules.
 */
export {
  addPlayerXp,
  addResource,
  addSolarAmber,
  canAffordCosts,
  getCompanionXpRequired,
  getNextFair,
  getPlayerXpRequired,
  getResourceAmount,
  getResourceCardProgress,
  getSeasonXpRequired,
  isCompanionUnlocked,
  isCropId,
  isFairCompleted,
} from './simulation/resources';
export * from './simulation/modifiers';
export * from './simulation/stats';
export {
  buyContractUpgrade,
  canFulfillMarketContract,
  createInitialMarketState,
  fulfillAllReadyContracts,
  fulfillMarketContract,
  getAccessibleCrops,
  getAccessibleGoods,
  getEffectiveSellPrice,
  rerollMarketOffers,
  sellResource,
  toggleAutoContract,
} from './simulation/market';
export {
  createCurrentRunState,
  createInitialHelpers,
  createInitialState,
  createWaveTile,
  createWaveTiles,
} from './simulation/state';
export {
  goToWave,
  interactTile,
  toggleAutoAdvanceWave,
} from './simulation/waves';
export {
  catchGoldenButterfly,
  claimWindGift,
  useActiveTool,
} from './simulation/tools';
export {
  canCompleteFair,
  cancelMillSlotQueue,
  completeFair,
  queueMillBatch,
  setMillSlotRecipe,
  toggleMillAutoLoop,
} from './simulation/mill';
export {
  attackObelisk,
  cancelObeliskFight,
  getObeliskBeeDps,
  getObeliskEstimatedTotalDamage,
  isObeliskChallengeReady,
  startObeliskFight,
} from './simulation/obelisk';
export * from './simulation/upgrades';
export * from './simulation/prestige';
export * from './simulation/tick';
export * from './simulation/offline';
