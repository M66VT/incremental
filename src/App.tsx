import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { sfx } from './audio/sfx';
import {
  ALMANAC_ORDER,
  ALMANAC_UPGRADES,
  AMBER_ORDER,
  AMBER_UPGRADES,
  BENCH_ORDER,
  BENCH_UPGRADES,
  CALENDAR_SEASONS,
} from './engine/config';
import {
  attackObelisk,
  buyAlmanacUpgrade,
  buyAllAffordableBenchUpgrades,
  buyAmberUpgrade,
  buyBenchUpgradeBulk,
  buyContractUpgrade,
  type BenchBuyMode,
  buyWorkshopUpgrade,
  buyYearUpgrade,
  canAffordCosts,
  canCompleteFair,
  canFulfillMarketContract,
  canMillAnythingIdle,
  cancelMillSlotQueue,
  cancelObeliskFight,
  catchGoldenButterfly,
  claimWindGift,
  completeFair,
  createInitialState,
  cycleClickZoneMode,
  fulfillAllReadyContracts,
  fulfillMarketContract,
  getAncestralSeedPreview,
  getDewYieldBonus,
  getEligibleAscensionRank,
  getMaxClickZoneLevel,
  getNextFair,
  goToWave,
  hasAnyContractUpgradeAffordable,
  hasAnyWorkshopAffordable,
  hasAnyYearUpgradeAffordable,
  interactTile,
  isAlmanacUpgradeVisible,
  isAmberShakeUnlocked,
  isBenchUpgradeVisible,
  isMenuUnlockMet,
  isObeliskChallengeReady,
  queueMillBatch,
  rerollMarketOffers,
  sellResource,
  setMillSlotRecipe,
  setPreferredNextSeason,
  simulateOffline,
  startObeliskFight,
  stepSimulation,
  toggleAutoAdvanceWave,
  toggleAutoBench,
  toggleAutoContract,
  toggleMillAutoLoop,
  triggerNewYearPrestige,
  useActiveTool,
} from './engine/simulation';
import {
  clearLocalStorageSave,
  deserializeState,
  loadFromLocalStorage,
  saveToLocalStorage,
} from './engine/save';
import type {
  AlmanacUpgradeId,
  AmberUpgradeId,
  BenchUpgradeId,
  CalendarSeasonId,
  ContractUpgradeId,
  FairId,
  GameState,
  GoodId,
  OfflineReport,
  ResourceId,
  ToolId,
  VisualEvent,
  WorkshopUpgradeId,
  YearUpgradeId,
} from './engine/types';
import { BottomDock } from './ui/BottomDock';
import { FarmCanvas } from './ui/FarmCanvas';
import { MenuOverlay, type MenuScreenId } from './ui/MenuOverlay';
import { OfflineModal } from './ui/OfflineModal';
import { OnboardingGuide } from './ui/OnboardingGuide';
import { TopHud } from './ui/TopHud';
import { WaveRail } from './ui/WaveRail';

// Lazy-load secondary menu screens to keep the initial mobile bundle fast and slim
const AlmanacScreen = lazy(() =>
  import('./ui/tabs/AlmanacScreen').then((m) => ({ default: m.AlmanacScreen })),
);
const AmberShopScreen = lazy(() =>
  import('./ui/tabs/AmberShopScreen').then((m) => ({ default: m.AmberShopScreen })),
);
const FairsScreen = lazy(() =>
  import('./ui/tabs/FairsScreen').then((m) => ({ default: m.FairsScreen })),
);
const FieldsTab = lazy(() =>
  import('./ui/tabs/FieldsTab').then((m) => ({ default: m.FieldsTab })),
);
const HerbariumScreen = lazy(() =>
  import('./ui/tabs/HerbariumScreen').then((m) => ({ default: m.HerbariumScreen })),
);
const HeritageTab = lazy(() =>
  import('./ui/tabs/HeritageTab').then((m) => ({ default: m.HeritageTab })),
);
const MarketTab = lazy(() =>
  import('./ui/tabs/MarketTab').then((m) => ({ default: m.MarketTab })),
);
const MilestonesScreen = lazy(() =>
  import('./ui/tabs/MilestonesScreen').then((m) => ({ default: m.MilestonesScreen })),
);
const MillTab = lazy(() =>
  import('./ui/tabs/MillTab').then((m) => ({ default: m.MillTab })),
);
const ObeliskScreen = lazy(() =>
  import('./ui/tabs/ObeliskScreen').then((m) => ({ default: m.ObeliskScreen })),
);
const SeasonsScreen = lazy(() =>
  import('./ui/tabs/SeasonsScreen').then((m) => ({ default: m.SeasonsScreen })),
);
const SettingsScreen = lazy(() =>
  import('./ui/tabs/SettingsScreen').then((m) => ({ default: m.SettingsScreen })),
);

const SCREEN_FALLBACK = (
  <div className="py-10 text-center text-xs font-extrabold text-[#f5e7cf]/80">Chargement…</div>
);

export function App() {
  const stateRef = useRef<GameState | null>(null);
  const pendingEventsRef = useRef<VisualEvent[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const pendingOfflineRef = useRef<OfflineReport | null>(null);
  const [offlineReport, setOfflineReport] = useState<OfflineReport | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuScreen, setMenuScreen] = useState<MenuScreenId>('hub');
  const [, setRenderTick] = useState(0);

  if (!stateRef.current) {
    const loaded = loadFromLocalStorage();
    if (loaded) {
      const elapsedSec = Math.max(0, (Date.now() - loaded.lastSavedAt) / 1000);
      if (elapsedSec >= 60) {
        const report = simulateOffline(loaded, elapsedSec);
        loaded.lastSavedAt = Date.now();
        pendingOfflineRef.current = report;
      }
      stateRef.current = loaded;
    } else {
      stateRef.current = createInitialState();
    }
  }

  useEffect(() => {
    if (pendingOfflineRef.current) {
      setOfflineReport(pendingOfflineRef.current);
      pendingOfflineRef.current = null;
    }
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const forceUiSync = useCallback(() => {
    setRenderTick((n) => (n + 1) % 1_000_000);
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const mutate = useCallback(
    (fn: (s: GameState) => void) => {
      const state = stateRef.current!;
      fn(state);
      forceUiSync();
    },
    [forceUiSync],
  );

  const openMenuAt = useCallback((screen: MenuScreenId) => {
    sfx.uiClick(stateRef.current!.settings.soundEnabled);
    setMenuScreen(screen);
    setMenuOpen(true);
  }, []);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    setMenuScreen('hub');
  }, []);

  // Completely block mobile pinch-zoom, Safari gesture-zoom & browser zoom in capture phase
  useEffect(() => {
    const preventPinch = (e: TouchEvent) => {
      const scaled = (e as TouchEvent & { scale?: number }).scale;
      if (e.touches.length > 1 || (scaled !== undefined && scaled !== 1)) {
        e.preventDefault();
      }
    };
    const preventDblClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      e.preventDefault();
    };
    const preventGesture = (e: Event) => {
      e.preventDefault();
    };
    const preventCtrlWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) e.preventDefault();
    };
    const preventZoomKeys = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && ['+', '-', '=', '_', '0'].includes(e.key)) {
        e.preventDefault();
      }
    };

    const capOpts: AddEventListenerOptions = { passive: false, capture: true };
    window.addEventListener('touchstart', preventPinch, capOpts);
    window.addEventListener('touchmove', preventPinch, capOpts);
    window.addEventListener('dblclick', preventDblClick, capOpts);
    window.addEventListener('gesturestart', preventGesture, capOpts);
    window.addEventListener('gesturechange', preventGesture, capOpts);
    window.addEventListener('gestureend', preventGesture, capOpts);
    window.addEventListener('wheel', preventCtrlWheel, capOpts);
    window.addEventListener('keydown', preventZoomKeys, capOpts);

    return () => {
      window.removeEventListener('touchstart', preventPinch, capOpts);
      window.removeEventListener('touchmove', preventPinch, capOpts);
      window.removeEventListener('dblclick', preventDblClick, capOpts);
      window.removeEventListener('gesturestart', preventGesture, capOpts);
      window.removeEventListener('gesturechange', preventGesture, capOpts);
      window.removeEventListener('gestureend', preventGesture, capOpts);
      window.removeEventListener('wheel', preventCtrlWheel, capOpts);
      window.removeEventListener('keydown', preventZoomKeys, capOpts);
    };
  }, []);

  // Desktop keyboard shortcuts (waves, active tools, menu, auto-advance, click zone)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      const s = stateRef.current!;

      if (e.key === 'Escape') {
        if (offlineReport) {
          setOfflineReport(null);
        } else if (menuOpen && menuScreen !== 'hub') {
          sfx.uiClick(s.settings.soundEnabled);
          setMenuScreen('hub');
        } else if (menuOpen) {
          closeMenu();
        }
        return;
      }

      if (offlineReport) return;

      const lower = e.key.toLowerCase();
      if (lower === 'm') {
        e.preventDefault();
        if (menuOpen) closeMenu();
        else openMenuAt('hub');
        return;
      }

      if (menuOpen) return;

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (goToWave(s, s.currentRun.currentWave + 1)) {
          sfx.uiClick(s.settings.soundEnabled);
          forceUiSync();
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (goToWave(s, s.currentRun.currentWave - 1)) {
          sfx.uiClick(s.settings.soundEnabled);
          forceUiSync();
        }
      } else if (e.key === '1') {
        if (useActiveTool(s, 'rain_shower', pendingEventsRef.current)) {
          sfx.uiClick(s.settings.soundEnabled);
          forceUiSync();
        }
      } else if (e.key === '2') {
        if (useActiveTool(s, 'scythe_sweep', pendingEventsRef.current)) {
          sfx.uiClick(s.settings.soundEnabled);
          forceUiSync();
        }
      } else if (lower === 'a') {
        toggleAutoAdvanceWave(s);
        sfx.uiClick(s.settings.soundEnabled);
        forceUiSync();
      } else if (lower === 'z' && getMaxClickZoneLevel(s) > 0) {
        cycleClickZoneMode(s);
        saveToLocalStorage(s);
        sfx.uiClick(s.settings.soundEnabled);
        forceUiSync();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeMenu, forceUiSync, menuOpen, menuScreen, offlineReport, openMenuAt]);

  // Fixed-rate simulation loop (10 ticks/sec), throttled React UI sync (5 Hz), autosave every 5s
  useEffect(() => {
    let lastTick = performance.now();
    let saveAccum = 0;
    let uiTickParity = 0;

    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.5, (now - lastTick) / 1000);
      lastTick = now;

      const state = stateRef.current!;
      stepSimulation(state, dt, pendingEventsRef.current);
      for (let i = pendingEventsRef.current.length - 1; i >= 0; i--) {
        const ev = pendingEventsRef.current[i];
        if (ev.kind === 'obelisk_defeated') {
          sfx.milestone(state.settings.soundEnabled);
          showToast(`★ Boss #${ev.level} vaincu ! Débloqué : ${ev.unlockShort}`);
          saveToLocalStorage(state);
          pendingEventsRef.current.splice(i, 1);
        }
      }
      saveAccum += dt;
      if (saveAccum >= 5) {
        saveAccum = 0;
        saveToLocalStorage(state);
      }
      uiTickParity += 1;
      const inBossFight = state.currentRun.obeliskFight?.lastResult === 'none';
      if (inBossFight || uiTickParity >= 2) {
        uiTickParity = 0;
        forceUiSync();
      }
    }, 100);

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        saveToLocalStorage(stateRef.current!);
      }
    };
    const handleUnload = () => saveToLocalStorage(stateRef.current!);

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [forceUiSync, showToast]);

  const state = stateRef.current;

  // Smart badges for each square tile in the Hub & central Menu button
  const hasBenchAffordable = BENCH_ORDER.some((id) => {
    if (!isBenchUpgradeVisible(state, id)) return false;
    const lvl = Math.max(0, Math.floor(state.currentRun.benchLevels[id] ?? 0));
    const cfg = BENCH_UPGRADES[id];
    return lvl < cfg.maxLevel && canAffordCosts(state.currentRun, cfg.costs[lvl]);
  });
  const hasMillIdleReady = canMillAnythingIdle(state) || hasAnyWorkshopAffordable(state);
  const hasContractReady =
    state.currentRun.market.contracts.some((c) => canFulfillMarketContract(state, c.id)) ||
    hasAnyContractUpgradeAffordable(state);
  const nextFairId = getNextFair(state.allRun);
  const hasFairReady = nextFairId !== null && canCompleteFair(state, nextFairId);
  const hasAmberAffordable =
    isMenuUnlockMet(state, 'amber') &&
    (AMBER_ORDER.some((id) => {
      const lvl = state.allRun.amberShopLevels[id];
      const cfg = AMBER_UPGRADES[id];
      return lvl < cfg.maxLevel && state.allRun.solarAmber >= cfg.amberCosts[lvl];
    }) ||
      (isAmberShakeUnlocked(state.allRun) && state.allRun.tools.amber_shake.charges > 0));
  const hasAlmanacAffordable =
    isMenuUnlockMet(state, 'almanac') &&
    ALMANAC_ORDER.some((id) => {
      if (!isAlmanacUpgradeVisible(state, id)) return false;
      const lvl = state.allRun.almanacLevels[id];
      const cfg = ALMANAC_UPGRADES[id];
      return lvl < cfg.maxLevel && state.allRun.ancestralSeeds >= cfg.seedCosts[lvl];
    });
  const hasPrestigeReady =
    isMenuUnlockMet(state, 'prestige') &&
    (getAncestralSeedPreview(state) > 0 ||
      getEligibleAscensionRank(state) > state.allRun.ascensionRank);

  const badges: Partial<Record<MenuScreenId, boolean>> = {
    bench: hasBenchAffordable,
    obelisk: isObeliskChallengeReady(state),
    mill: isMenuUnlockMet(state, 'mill') && hasMillIdleReady,
    market: isMenuUnlockMet(state, 'market') && hasContractReady,
    amber: hasAmberAffordable,
    fairs: isMenuUnlockMet(state, 'fairs') && hasFairReady,
    seasons: isMenuUnlockMet(state, 'seasons') && hasAnyYearUpgradeAffordable(state),
    almanac: hasAlmanacAffordable,
    prestige: hasPrestigeReady,
  };
  const menuBadgeCount = Object.values(badges).filter(Boolean).length;

  return (
    <div className="h-dvh w-full flex items-center justify-center bg-[#17110e]">
      <div className="relative w-full sm:max-w-[430px] h-dvh flex flex-col bg-[#efe2c8] shadow-[0_0_48px_rgba(0,0,0,0.65)] sm:border-x-2 border-[#4a2d1b] overflow-hidden">
        <TopHud
          state={state}
          onOpenSettings={() => openMenuAt('settings')}
          onJumpToObelisk={() => openMenuAt('obelisk')}
          onJumpToFair={() => openMenuAt(isMenuUnlockMet(state, 'fairs') ? 'fairs' : 'obelisk')}
          onJumpToMilestones={() =>
            openMenuAt(isMenuUnlockMet(state, 'milestones') ? 'milestones' : 'obelisk')
          }
          onJumpToMarket={() => openMenuAt(isMenuUnlockMet(state, 'market') ? 'market' : 'bench')}
          onJumpToAlmanac={() => openMenuAt('almanac')}
          onJumpToAmber={() => openMenuAt('amber')}
          onJumpToSeasons={() => openMenuAt('seasons')}
        />

        {!menuOpen && (
          <OnboardingGuide
            state={state}
            onJumpTo={(target) => openMenuAt(target)}
            onDismiss={() =>
              mutate((s) => {
                s.settings.onboardingDismissed = true;
                saveToLocalStorage(s);
              })
            }
          />
        )}

        {/* Full-screen breathable Farm + Right-edge vertical Wave controls + Wind Gift */}
        <div className="relative flex-1 flex flex-col overflow-hidden">
          <FarmCanvas
            stateRef={stateRef as React.MutableRefObject<GameState>}
            pendingEventsRef={pendingEventsRef}
            onInteractTile={(tileIndex) => {
              interactTile(stateRef.current!, tileIndex, pendingEventsRef.current);
              forceUiSync();
            }}
            onCatchButterfly={() =>
              mutate((s) => {
                catchGoldenButterfly(s, pendingEventsRef.current);
              })
            }
            onTapWindmill={() => {
              if (isMenuUnlockMet(stateRef.current!, 'mill')) {
                openMenuAt('mill');
              } else {
                showToast('Bats le Boss #1 (Menhir du Sillon) pour débloquer le Moulin !');
              }
            }}
            onTapMotherTree={() => {
              const s = stateRef.current!;
              if (isAmberShakeUnlocked(s.allRun) && s.allRun.tools.amber_shake.charges > 0) {
                useActiveTool(s, 'amber_shake', pendingEventsRef.current);
                forceUiSync();
              } else if (isMenuUnlockMet(s, 'amber')) {
                openMenuAt('amber');
              } else {
                showToast('Bats le Boss #3 (Stèle d’Ambre) pour éveiller l’Arbre-Mère !');
              }
            }}
            onMilestoneUnlocked={showToast}
          />

          <WaveRail
            state={state}
            onGoToWave={(wave) => {
              sfx.uiClick(state.settings.soundEnabled);
              mutate((s) => void goToWave(s, wave));
            }}
            onToggleAutoAdvance={() => {
              sfx.uiClick(state.settings.soundEnabled);
              mutate((s) => toggleAutoAdvanceWave(s));
            }}
            onClaimWindGift={() => {
              const reward = claimWindGift(stateRef.current!);
              if (reward) {
                sfx.milestone(stateRef.current!.settings.soundEnabled);
                showToast(`Don du Vent : ${reward.label}`);
                forceUiSync();
              }
            }}
            onOpenMilestones={() =>
              openMenuAt(isMenuUnlockMet(stateRef.current!, 'milestones') ? 'milestones' : 'obelisk')
            }
            onCycleClickZone={() => {
              sfx.uiClick(state.settings.soundEnabled);
              mutate((s) => {
                cycleClickZoneMode(s);
                saveToLocalStorage(s);
              });
            }}
          />

          {toast && (
            <div className="animate-toast-pop pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-40 max-w-[92%] text-center bg-[#3a2618]/95 border border-[#f4c84b] text-[#fff6d6] text-xs font-extrabold px-3 py-1.5 rounded-full shadow-lg">
              {toast}
            </div>
          )}

          {/* Translucent Obelisk-Style Menu Overlay (TopHud & BottomDock stay visible!) */}
          <MenuOverlay
            open={menuOpen}
            screen={menuScreen}
            state={state}
            onNavigate={(next) => {
              sfx.uiClick(state.settings.soundEnabled);
              setMenuScreen(next);
            }}
            onClose={closeMenu}
            onChangeTheme={(theme) => {
              sfx.uiClick(state.settings.soundEnabled);
              mutate((s) => {
                s.settings.menuTheme = theme;
                saveToLocalStorage(s);
              });
            }}
            badges={badges}
            renderScreen={(screen) => (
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
                      setMenuScreen(target);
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
                      closeMenu();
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
                      const ok = useActiveTool(
                        stateRef.current!,
                        'amber_shake',
                        pendingEventsRef.current,
                      );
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
                    onOpenAlmanac={() => setMenuScreen('almanac')}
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
                      closeMenu();
                      setOfflineReport(report);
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
                      closeMenu();
                      forceUiSync();
                    }}
                  />
                )}
              </Suspense>
            )}
          />
        </div>

        {/* Bottom Dock: Active Tools + Central Hero Menu Button */}
        <BottomDock
          state={state}
          menuOpen={menuOpen}
          menuBadgeCount={menuBadgeCount}
          onToggleMenu={() => {
            if (menuOpen) {
              closeMenu();
            } else {
              openMenuAt('hub');
            }
          }}
          onUseTool={(toolId: ToolId) => {
            sfx.uiClick(state.settings.soundEnabled);
            mutate((s) => {
              useActiveTool(s, toolId, pendingEventsRef.current);
            });
          }}
        />
      </div>

      {offlineReport && (
        <OfflineModal
          report={offlineReport}
          dewBonusPct={Math.round(getDewYieldBonus(state.allRun) * 100)}
          onClose={() => setOfflineReport(null)}
        />
      )}
    </div>
  );
}
