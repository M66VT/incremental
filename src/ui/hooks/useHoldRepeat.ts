import { useCallback, useEffect, useRef } from 'react';

/**
 * Clean hold-to-repeat helper for chunky mobile Buy buttons:
 * - Immediate action on pointer down
 * - Starts smooth rapid repeat after 320ms (every 95ms)
 * - Cleans up all timers safely on release or unmount
 */
export function useHoldRepeat() {
  const delayRef = useRef<number | null>(null);
  const intervalRef = useRef<number | null>(null);

  const stop = useCallback(() => {
    if (delayRef.current !== null) {
      window.clearTimeout(delayRef.current);
      delayRef.current = null;
    }
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => stop, [stop]);

  const start = useCallback(
    (action: () => void) => {
      stop();
      action();
      delayRef.current = window.setTimeout(() => {
        intervalRef.current = window.setInterval(action, 95);
      }, 320);
    },
    [stop],
  );

  return { start, stop };
}
