import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import type { GameState } from '../../engine/types';

export type XpPulse = 'none' | 'gain' | 'level';

/** Short HUD animations when wheat reaches the counter or XP is gained. */
export function useHudPulses(stateRef: MutableRefObject<GameState>) {
  const [hudPulse, setHudPulse] = useState(false);
  const [xpPulse, setXpPulse] = useState<XpPulse>('none');
  const pulseTimerRef = useRef<number | null>(null);
  const xpPulseTimerRef = useRef<number | null>(null);

  const triggerHudPulse = useCallback(() => {
    if (stateRef.current.settings.reducedMotion) return;
    setHudPulse(false);
    requestAnimationFrame(() => setHudPulse(true));
    if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = window.setTimeout(() => setHudPulse(false), 240);
  }, [stateRef]);

  const triggerXpPulse = useCallback((leveledUp: boolean) => {
    if (stateRef.current.settings.reducedMotion) return;
    setXpPulse('none');
    requestAnimationFrame(() => setXpPulse(leveledUp ? 'level' : 'gain'));
    if (xpPulseTimerRef.current !== null) window.clearTimeout(xpPulseTimerRef.current);
    xpPulseTimerRef.current = window.setTimeout(
      () => setXpPulse('none'),
      leveledUp ? 480 : 280,
    );
  }, [stateRef]);

  useEffect(
    () => () => {
      if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
      if (xpPulseTimerRef.current !== null) window.clearTimeout(xpPulseTimerRef.current);
    },
    [],
  );

  return { hudPulse, xpPulse, triggerHudPulse, triggerXpPulse };
}
