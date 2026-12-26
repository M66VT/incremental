import { useCallback, useEffect, useRef, useState } from 'react';

export function useBuyPop(reduced: boolean, durationMs = 280) {
  const [poppedId, setPoppedId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const triggerPop = useCallback(
    (id: string) => {
      if (reduced) return;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      setPoppedId(id);
      timerRef.current = window.setTimeout(() => {
        setPoppedId((cur) => (cur === id ? null : cur));
        timerRef.current = null;
      }, durationMs);
    },
    [reduced, durationMs],
  );

  return { poppedId, triggerPop };
}
