import { useCallback, useEffect, useRef, useState } from 'react';
import { readGames, type RunLogFile } from './logs';
import type { SimulationReply, SimulationRequest } from './worker';
import type { BotOptions, Progression } from './types';

const REFRESH_MS = 30_000;

const REFERENCE_FILES = import.meta.glob<Progression>('./references/*.json', {
  eager: true,
  import: 'default',
});
/** Saved with `npm run balance -- --save "…"`. */
export const REFERENCES: readonly Progression[] = Object.values(REFERENCE_FILES);

/** Real games, read again every 30 s so that a game in progress can be followed. */
export function useGames(): { games: Progression[]; error: string | null; reload: () => void } {
  const [games, setGames] = useState<Progression[]>([]);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(() => {
    fetch('/__dev/read-logs')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<{ files: RunLogFile[] }>;
      })
      .then(({ files }) => {
        setGames(readGames(files));
        setError(null);
      })
      .catch(() => setError('Journaux illisibles : la page doit être ouverte depuis npm run dev.'));
  }, []);

  useEffect(() => {
    reload();
    const timer = setInterval(reload, REFRESH_MS);
    return () => clearInterval(timer);
  }, [reload]);

  return { games, error, reload };
}

/** Simulates again at each change of options. Only the latest request counts. */
export function useSimulation(initial: BotOptions) {
  const [options, setOptions] = useState(initial);
  const [run, setRun] = useState<Progression | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const lastId = useRef(0);

  const request = useCallback((next: BotOptions, fitTo: Progression | null) => {
    lastId.current += 1;
    setBusy(true);
    const message: SimulationRequest = { id: lastId.current, options: next, fitTo };
    workerRef.current?.postMessage(message);
  }, []);

  useEffect(() => {
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<SimulationReply>) => {
      if (data.id !== lastId.current) return;
      setOptions(data.options);
      setRun(data.run);
      setError(null);
      setBusy(false);
    };
    worker.onerror = () => {
      setError('La simulation a échoué : voir la console du navigateur.');
      setBusy(false);
    };
    workerRef.current = worker;
    request(initial, null);
    return () => worker.terminate();
  }, [initial, request]);

  const update = (patch: Partial<BotOptions>) => {
    const next = { ...options, ...patch };
    setOptions(next);
    request(next, null);
  };

  return { options, run, busy, error, update, fitTo: (game: Progression) => request(options, game) };
}
