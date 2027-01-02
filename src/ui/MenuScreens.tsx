import type { BossId, BuyMode, GameState, MenuIconId } from '../engine/types';
import { BarnScreen } from './BarnScreen';
import { BenchScreen } from './BenchScreen';
import { HiveScreen } from './HiveScreen';
import { MarketScreen } from './MarketScreen';
import { MillScreen } from './MillScreen';
import { PlanScreen } from './PlanScreen';
import { PrestigeScreen } from './PrestigeScreen';
import { SettingsScreen } from './SettingsScreen';
import { ShopScreen } from './ShopScreen';
import { StatsScreen } from './StatsScreen';
import { TalentsScreen } from './TalentsScreen';
import { VillageScreen } from './VillageScreen';
import type { GameActions } from './hooks/useGameActions';

interface MenuScreensProps {
  screen: MenuIconId;
  state: GameState;
  actions: GameActions;
  buyMode: BuyMode;
  onChangeBuyMode: (mode: BuyMode) => void;
  onPerformPrestige: () => void;
  onGoToBoss: (bossId: BossId) => void;
  onImportSave: (raw: string) => boolean;
  onResetSave: () => void;
}

/** Wires each menu screen to the player actions. */
export function MenuScreens({
  screen,
  state,
  actions,
  buyMode,
  onChangeBuyMode,
  onPerformPrestige,
  onGoToBoss,
  onImportSave,
  onResetSave,
}: MenuScreensProps) {
  if (screen === 'bench') {
    return (
      <BenchScreen
        state={state}
        buyMode={buyMode}
        popped={actions.poppedUpgrade}
        onChangeBuyMode={onChangeBuyMode}
        onBuyUpgrade={actions.buyUpgrade}
        onBuyAll={actions.buyAllUpgrades}
      />
    );
  }
  if (screen === 'prestige') {
    return (
      <PrestigeScreen
        state={state}
        buyMode={buyMode}
        popped={actions.poppedPrestige}
        onChangeBuyMode={onChangeBuyMode}
        onPerformPrestige={onPerformPrestige}
        onBuyPrestigeUpgrade={actions.buyPrestigeUpgrade}
        onGoToBoss={onGoToBoss}
      />
    );
  }
  if (screen === 'shop') {
    return (
      <ShopScreen
        state={state}
        buyMode={buyMode}
        popped={actions.poppedShop}
        onChangeBuyMode={onChangeBuyMode}
        onClaimPearls={actions.claimPearls}
        onBuyShopUpgrade={actions.buyShopUpgrade}
        onGoToBoss={onGoToBoss}
      />
    );
  }
  if (screen === 'talents') {
    return (
      <TalentsScreen
        state={state}
        popped={actions.poppedTalent}
        onLearnTalent={actions.learnTalent}
        onGoToBoss={onGoToBoss}
      />
    );
  }
  if (screen === 'hive') {
    return (
      <HiveScreen
        state={state}
        buyMode={buyMode}
        popped={actions.poppedBee}
        onChangeBuyMode={onChangeBuyMode}
        onToggleBee={actions.toggleBee}
        onBuyBeeUpgrade={actions.buyBeeUpgrade}
        onOpenWithPearls={actions.openWithPearls}
        onGoToBoss={onGoToBoss}
      />
    );
  }
  if (screen === 'market') {
    return (
      <MarketScreen
        state={state}
        buyMode={buyMode}
        popped={actions.poppedMarket}
        onChangeBuyMode={onChangeBuyMode}
        onBuyMarketUpgrade={actions.buyMarketUpgrade}
        onSellCrop={actions.sellCrop}
        onSellAll={actions.sellAllCrops}
        onGoToBoss={onGoToBoss}
      />
    );
  }
  if (screen === 'mill') {
    return (
      <MillScreen
        state={state}
        buyMode={buyMode}
        popped={actions.poppedMill}
        onChangeBuyMode={onChangeBuyMode}
        onToggleRecipe={actions.toggleMillRecipe}
        onOpenStation={actions.openMillStation}
        onBuyMillUpgrade={actions.buyMillUpgrade}
        onOpenWithPearls={actions.openWithPearls}
        onGoToBoss={onGoToBoss}
      />
    );
  }
  if (screen === 'barn') {
    return (
      <BarnScreen
        state={state}
        popped={actions.poppedBarn}
        onBuyBarnUpgrade={actions.buyBarnUpgrade}
        onGoToBoss={onGoToBoss}
      />
    );
  }
  if (screen === 'village') {
    return <VillageScreen state={state} actions={actions} onGoToBoss={onGoToBoss} />;
  }
  if (screen === 'plan') {
    return (
      <PlanScreen state={state} onTogglePlot={actions.toggleGoldenPlot} onGoToBoss={onGoToBoss} />
    );
  }
  if (screen === 'stats') {
    return <StatsScreen state={state} />;
  }
  return (
    <SettingsScreen
      state={state}
      onToggleSound={actions.toggleSound}
      onToggleHaptics={actions.toggleHaptics}
      onToggleReducedMotion={actions.toggleReducedMotion}
      onImportSave={onImportSave}
      onResetSave={onResetSave}
    />
  );
}
