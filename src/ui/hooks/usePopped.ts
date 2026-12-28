import { useCallback, useEffect, useRef, useState } from 'react';

export interface Popped<T> {
  value: T;
  /** Grows with each pop, so a repeated purchase can restart its animation. */
  seq: number;
}

/** What was just bought (or spent), kept briefly so the UI can animate it. */
export function usePopped<T>(durationMs = 450): [Popped<T> | null, (value: T) => void] {
  const [popped, setPopped] = useState<Popped<T> | null>(null);
  const seqRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  const pop = useCallback(
    (value: T) => {
      seqRef.current += 1;
      setPopped({ value, seq: seqRef.current });
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setPopped(null), durationMs);
    },
    [durationMs],
  );

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  return [popped, pop];
}

/** Animation key of one row: 0 when this row is not the one that just popped. */
export function getPopSeq<T>(popped: Popped<T> | null, value: T): number {
  return popped?.value === value ? popped.seq : 0;
}
