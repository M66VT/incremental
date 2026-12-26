import { useEffect, type MutableRefObject } from 'react';
import { sfx } from '../../audio/sfx';
import { saveToLocalStorage } from '../../engine/save';
import {
  cycleClickZoneMode,
  getMaxClickZoneLevel,
  goToWave,
  toggleAutoAdvanceWave,
  useActiveTool,
} from '../../engine/simulation';
import type { GameState, MenuScreenId, VisualEvent } from '../../engine/types';

interface UseGameKeyboardShortcutsOptions {
  stateRef: MutableRefObject<GameState | null>;
  pendingEventsRef: MutableRefObject<VisualEvent[]>;
  menuOpen: boolean;
  menuScreen: MenuScreenId;
  offlineReportOpen: boolean;
  setMenuScreen: (screen: MenuScreenId) => void;
  openMenuAt: (screen: MenuScreenId) => void;
  closeMenu: () => void;
  dismissOfflineReport: () => void;
  forceUiSync: () => void;
}

/**
 * Desktop keyboard shortcuts (waves, active tools, menu, auto-advance, click zone).
 */
export function useGameKeyboardShortcuts({
  stateRef,
  pendingEventsRef,
  menuOpen,
  menuScreen,
  offlineReportOpen,
  setMenuScreen,
  openMenuAt,
  closeMenu,
  dismissOfflineReport,
  forceUiSync,
}: UseGameKeyboardShortcutsOptions): void {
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
        if (offlineReportOpen) {
          dismissOfflineReport();
        } else if (menuOpen && menuScreen !== 'hub') {
          sfx.uiClick(s.settings.soundEnabled);
          setMenuScreen('hub');
        } else if (menuOpen) {
          closeMenu();
        }
        return;
      }

      if (offlineReportOpen) return;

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
  }, [
    closeMenu,
    dismissOfflineReport,
    forceUiSync,
    menuOpen,
    menuScreen,
    offlineReportOpen,
    openMenuAt,
    pendingEventsRef,
    setMenuScreen,
    stateRef,
  ]);
}
