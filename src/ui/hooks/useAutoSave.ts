import { useEffect, useRef, type MutableRefObject } from 'react';
import { saveToLocalStorage } from '../../engine/save';
import { simulateOfflineProgress } from '../../engine/simulation';
import type { GameState, OfflineSummary } from '../../engine/types';

const AUTO_SAVE_MS = 3000;

/**
 * Saves periodically and whenever the page is hidden, then catches up on the time spent away.
 * `onOfflineReport` must be stable.
 */
export function useAutoSave(
  stateRef: MutableRefObject<GameState>,
  onOfflineReport: (report: OfflineSummary) => void,
): void {
  const hiddenAtRef = useRef<number | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      saveToLocalStorage(stateRef.current);
    }, AUTO_SAVE_MS);
    const onHide = () => saveToLocalStorage(stateRef.current);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAtRef.current = Date.now();
        saveToLocalStorage(stateRef.current);
      } else if (document.visibilityState === 'visible') {
        const since = hiddenAtRef.current ?? stateRef.current.lastSavedAt;
        hiddenAtRef.current = null;
        const elapsedSec = Math.max(0, (Date.now() - since) / 1000);
        const report = simulateOfflineProgress(stateRef.current, elapsedSec);
        if (report) {
          saveToLocalStorage(stateRef.current);
          onOfflineReport(report);
        }
      }
    };
    window.addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [stateRef, onOfflineReport]);
}
