import { Suspense, lazy, type MutableRefObject } from 'react';
import { sfx } from '../audio/sfx';
import { CALENDAR_SEASONS } from '../engine/config';
import {
  clearLocalStorageSave,
  deserializeState,
  saveToLocalStorage,
} from '../engine/save';
import {
  attackObelisk,
  buyAlmanacUpgrade,
  buyAllAffordableBenchUpgrades,
  buyAmberUpgrade,
  buyBenchUpgradeBulk,
  buyContractUpgrade,
  buyWorkshopUpgrade,
  buyYearUpgrade,
  cancelMillSlotQueue,
  cancelObeliskFight,
  completeFair,
  createInitialState,
  fulfillAllReadyContracts,
  fulfillMarketContract,
  goToWave,
  queueMillBatch,
  rerollMarketOffers,
  sellResource,
  setMillSlotRecipe,
  setPreferredNextSeason,
  simulateOffline,
  startObeliskFight,
  toggleAutoBench,
  toggleAutoContract,
  toggleMillAutoLoop,
  triggerNewYearPrestige,
  useActiveTool,
  type BenchBuyMode,
} from '../engine/simulation';
import type {
  AlmanacUpgradeId,
  AmberUpgradeId,
  BenchUpgradeId,
  CalendarSeasonId,
  ContractUpgradeId,
  FairId,
  GameState,
  GoodId,
  MenuScreenId,
  OfflineReport,
  ResourceId,
  VisualEvent,
  WorkshopUpgradeId,
  YearUpgradeId,
} from '../engine/types';

// Lazy-load secondary menu screens to keep the initial mobile bundle fast and slim
const AlmanacScreen = lazy(() =>
  import('./tabs/AlmanacScreen').then((m) => ({ default: m.AlmanacScreen })),
);
const AmberShopScreen = lazy(() =>
  import('./tabs/AmberShopScreen').then((m) => ({ default: m.AmberShopScreen })),
);
const FairsScreen = lazy(() =>
  import('./tabs/FairsScreen').then((m) => ({ default: m.FairsScreen })),
);
const FieldsTab = lazy(() =>
  import('./tabs/FieldsTab').then((m) => ({ default: m.FieldsTab })),
);
const HerbariumScreen = lazy(() =>
  import('./tabs/HerbariumScreen').then((m) => ({ default: m.HerbariumScreen })),
);
const HeritageTab = lazy(() =>
  import('./tabs/HeritageTab').then((m) => ({ default: m.HeritageTab })),
);
const MarketTab = lazy(() =>
  import('./tabs/MarketTab').then((m) => ({ default: m.MarketTab })),
);
const MilestonesScreen = lazy(() =>
  import('./tabs/MilestonesScreen').then((m) => ({ default: m.MilestonesScreen })),
);
const MillTab = lazy(() =>
  import('./tabs/MillTab').then((m) => ({ default: m.MillTab })),
);
const ObeliskScreen = lazy(() =>
  import('./tabs/ObeliskScreen').then((m) => ({ default: m.ObeliskScreen })),
);
const SeasonsScreen = lazy(() =>
  import('./tabs/SeasonsScreen').then((m) => ({ default: m.SeasonsScreen })),
);
const SettingsScreen = lazy(() =>
  import('./tabs/SettingsScreen').then((m) => ({ default: m.SettingsScreen })),
);

const SCREEN_FALLBACK = (
  <div className="py-10 text-center text-xs font-extrabold text-[#f5e7cf]/80">Chargement…</div>
);

interface MenuScreenRouterProps {
  screen: Exclude<MenuScreenId, 'hub'>;
  state: GameState;
  stateRef: MutableRefObject<GameState | null>;
  pendingEventsRef: MutableRefObject<VisualEvent[]>;
  mutate: (fn: (s: GameState) => void) => void;
  forceUiSync: () => void;
  showToast: (message: string) => void;
  onNavigate: (screen: MenuScreenId) => void;
  onCloseMenu: () => void;
  onShowOfflineReport: (report: OfflineReport) => void;
}

export function MenuScreenRouter({
  screen,
  state,
  stateRef,
  pendingEventsRef,
  mutate,
  forceUiSync,
  showToast,
  onNavigate,
  onCloseMenu,
  onShowOfflineReport,
}: MenuScreenRouterProps) {
  return (
    <Suspense fallback={SCREEN_FALLBACK}>
      {screen === 'obelisk' && (
        <ObeliskScreen
          state={state}
          onStartFight={() =>
            mutate((s) => {
              startObeliskFight(s);
            })
          }
          onAttack={() => {
            const s = stateRef.current!;
            const res = attackObelisk(s, pendingEventsRef.current);
            if (res) {
              if (res.defeated) {
                saveToLocalStorage(s);
              }
              forceUiSync();
            }
            return res;
          }}
          onCancelFight={() =>
            mutate((s) => {
              cancelObeliskFight(s);
            })
          }
          onJumpToScreen={(target) => {
            sfx.uiClick(state.settings.soundEnabled);
            onNavigate(target);
          }}
        />
      )}

      {screen === 'bench' && (
        <FieldsTab
          state={state}
          onBuyBench={(id: BenchUpgradeId, mode: BenchBuyMode) => {
            sfx.uiClick(state.settings.soundEnabled);
            mutate((s) => {
              if (buyBenchUpgradeBulk(s, id, mode) > 0) {
                saveToLocalStorage(s);
              }
            });
          }}
          onBuyAllBench={() => {
            const bought = buyAllAffordableBenchUpgrades(stateRef.current!);
            if (bought.length > 0) {
              saveToLocalStorage(stateRef.current!);
              sfx.milestone(stateRef.current!.settings.soundEnabled);
              showToast(
                bought.length === 1
                  ? '+1 amélioration achetée'
                  : `+${bought.length} niveaux achetés !`,
              );
              forceUiSync();
            }
            return bought.length;
          }}
          onToggleAutoBench={() => {
            sfx.uiClick(state.settings.soundEnabled);
            mutate((s) => {
              toggleAutoBench(s);
              saveToLocalStorage(s);
            });
          }}
        />
      )}

      {screen === 'mill' && (
        <MillTab
          state={state}
          onSelectRecipe={(slotId: number, recipeId: GoodId) => {
            sfx.uiClick(state.settings.soundEnabled);
            mutate((s) => void setMillSlotRecipe(s, slotId, recipeId));
          }}
          onQueueBatch={(slotId: number, batches: number) => {
            sfx.uiClick(state.settings.soundEnabled);
            mutate((s) => void queueMillBatch(s, slotId, batches));
          }}
          onCancelQueue={(slotId: number) => {
            sfx.uiClick(state.settings.soundEnabled);
            mutate((s) => void cancelMillSlotQueue(s, slotId));
          }}
          onToggleAutoLoop={(slotId: number) => {
            sfx.uiClick(state.settings.soundEnabled);
            mutate((s) => void toggleMillAutoLoop(s, slotId));
          }}
          onBuyWorkshop={(id: WorkshopUpgradeId) => {
            sfx.milestone(state.settings.soundEnabled);
            mutate((s) => {
              if (buyWorkshopUpgrade(s, id, pendingEventsRef.current)) {
                saveToLocalStorage(s);
              }
            });
          }}
        />
      )}

      {screen === 'market' && (
        <MarketTab
          state={state}
          onSellResource={(resId: ResourceId, frac: number) => {
            sfx.uiClick(state.settings.soundEnabled);
            mutate((s) => void sellResource(s, resId, frac));
          }}
          onFulfillContract={(contractId: string) => {
            const done = fulfillMarketContract(stateRef.current!, contractId);
            if (done) {
              sfx.milestone(stateRef.current!.settings.soundEnabled);
              const extras = [
                `+${done.rewardPoints} Pts`,
                done.rewardSeeds > 0 ? `+${done.rewardSeeds} Graines` : '',
                done.rewardAmber > 0 ? `+${done.rewardAmber} Ambre` : '',
              ]
                .filter(Boolean)
                .join(' • ');
              showToast(`Contrat livré ! +${done.rewardCoins} or • ${extras}`);
              forceUiSync();
            }
          }}
          onFulfillAllContracts={() => {
            const res = fulfillAllReadyContracts(stateRef.current!);
            if (res.count > 0) {
              sfx.milestone(stateRef.current!.settings.soundEnabled);
              showToast(
                `${res.count} contrat${res.count > 1 ? 's' : ''} livré${res.count > 1 ? 's' : ''} ! +${res.totalPoints} Pts`,
              );
              forceUiSync();
            }
            return res.count;
          }}
          onRerollContracts={() => {
            sfx.uiClick(state.settings.soundEnabled);
            mutate((s) => void rerollMarketOffers(s));
          }}
          onBuyContractUpgrade={(id: ContractUpgradeId) => {
            sfx.milestone(state.settings.soundEnabled);
            mutate((s) => {
              if (buyContractUpgrade(s, id)) {
                saveToLocalStorage(s);
              }
            });
          }}
          onToggleAutoContract={() => {
            sfx.uiClick(state.settings.soundEnabled);
            mutate((s) => {
              toggleAutoContract(s);
              saveToLocalStorage(s);
            });
          }}
        />
      )}

      {screen === 'milestones' && (
        <MilestonesScreen
          state={state}
          onGoToWave={(wave) => {
            sfx.uiClick(state.settings.soundEnabled);
            mutate((s) => void goToWave(s, wave));
            onCloseMenu();
          }}
        />
      )}

      {screen === 'amber' && (
        <AmberShopScreen
          state={state}
          onBuyAmberUpgrade={(id: AmberUpgradeId) => {
            sfx.milestone(state.settings.soundEnabled);
            mutate((s) => {
              buyAmberUpgrade(s, id);
              saveToLocalStorage(s);
            });
          }}
          onUseAmberShake={() => {
            const ok = useActiveTool(stateRef.current!, 'amber_shake', pendingEventsRef.current);
            if (ok) {
              sfx.butterfly(stateRef.current!.settings.soundEnabled);
              showToast('Secousse de l’Arbre-Mère : Ambre Solaire cristallisé !');
              forceUiSync();
            }
          }}
        />
      )}

      {screen === 'fairs' && (
        <FairsScreen
          state={state}
          onCompleteFair={(fairId: FairId) =>
            mutate((s) => void completeFair(s, fairId, pendingEventsRef.current))
          }
        />
      )}

      {screen === 'seasons' && (
        <SeasonsScreen
          state={state}
          onBuyYearUpgrade={(id: YearUpgradeId) => {
            sfx.milestone(state.settings.soundEnabled);
            mutate((s) => {
              if (buyYearUpgrade(s, id)) {
                saveToLocalStorage(s);
              }
            });
          }}
          onSelectPreferredSeason={(season: CalendarSeasonId | null) => {
            sfx.uiClick(state.settings.soundEnabled);
            mutate((s) => {
              setPreferredNextSeason(s, season);
              saveToLocalStorage(s);
            });
          }}
        />
      )}

      {screen === 'almanac' && (
        <AlmanacScreen
          state={state}
          onBuyAlmanac={(id: AlmanacUpgradeId) => {
            sfx.milestone(state.settings.soundEnabled);
            mutate((s) => {
              buyAlmanacUpgrade(s, id);
              saveToLocalStorage(s);
            });
          }}
        />
      )}

      {screen === 'herbarium' && <HerbariumScreen state={state} />}

      {screen === 'prestige' && (
        <HeritageTab
          state={state}
          onTriggerPrestige={() => {
            const res = triggerNewYearPrestige(stateRef.current!);
            if (res.seedsGained > 0 || res.rankUp) {
              sfx.milestone(stateRef.current!.settings.soundEnabled);
              saveToLocalStorage(stateRef.current!);
              const seasonName = CALENDAR_SEASONS[res.nextSeason].name;
              const msg = res.newYear
                ? `★ Nouvelle Année ${stateRef.current!.allRun.year} (${seasonName}) ! +${res.ringsGained} Anneaux • +${res.solsticeAmber} Ambre • +${res.seedsGained} Graines`
                : `★ ${seasonName}${res.isRadiant ? ' Radieux' : ''} ! +${res.seedsGained} Graines${res.rankUp ? ` • Rang ${res.newRank}` : ''}`;
              showToast(msg);
              forceUiSync();
            }
          }}
          onOpenAlmanac={() => onNavigate('almanac')}
        />
      )}

      {screen === 'settings' && (
        <SettingsScreen
          state={state}
          onToggleReducedMotion={() =>
            mutate((s) => {
              s.settings.reducedMotion = !s.settings.reducedMotion;
              saveToLocalStorage(s);
            })
          }
          onToggleSound={() =>
            mutate((s) => {
              s.settings.soundEnabled = !s.settings.soundEnabled;
              if (s.settings.soundEnabled) sfx.uiClick(true);
              saveToLocalStorage(s);
            })
          }
          onTimeWarp={(seconds) => {
            const report = simulateOffline(stateRef.current!, seconds);
            saveToLocalStorage(stateRef.current!);
            onCloseMenu();
            onShowOfflineReport(report);
            forceUiSync();
          }}
          onImportSave={(raw) => {
            const imported = deserializeState(raw);
            if (!imported) return false;
            stateRef.current = imported;
            saveToLocalStorage(imported);
            forceUiSync();
            return true;
          }}
          onResetSave={() => {
            clearLocalStorageSave();
            stateRef.current = createInitialState();
            onCloseMenu();
            forceUiSync();
          }}
        />
      )}
    </Suspense>
  );
}
