import { useCallback, useEffect, useRef, useState } from 'react';

const POP_MS = 280;

/** Id of the item that was just bought, kept briefly so its card can play the pop animation. */
export function usePopped<T extends string>(): [T | null, (id: T) => void] {
  const [popped, setPopped] = useState<T | null>(null);
  const timerRef = useRef<number | null>(null);

  const pop = useCallback((id: T) => {
    setPopped(id);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setPopped(null), POP_MS);
  }, []);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  return [popped, pop];
}
