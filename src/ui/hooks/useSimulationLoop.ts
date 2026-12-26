import { useEffect, type MutableRefObject } from 'react';
import { sfx } from '../../audio/sfx';
import { saveToLocalStorage } from '../../engine/save';
import { stepSimulation } from '../../engine/simulation';
import type { GameState, VisualEvent } from '../../engine/types';

interface UseSimulationLoopOptions {
  stateRef: MutableRefObject<GameState | null>;
  pendingEventsRef: MutableRefObject<VisualEvent[]>;
  forceUiSync: () => void;
  showToast: (message: string) => void;
}

/**
 * Fixed-rate simulation loop (10 ticks/sec), throttled React UI sync (5 Hz),
 * autosave every 5s, plus visibilitychange and beforeunload persistence.
 */
export function useSimulationLoop({
  stateRef,
  pendingEventsRef,
  forceUiSync,
  showToast,
}: UseSimulationLoopOptions): void {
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
  }, [forceUiSync, pendingEventsRef, showToast, stateRef]);
}
