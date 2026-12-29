import { useCallback, useEffect, useRef, useState } from 'react';
import { readGames, type RunLogFile } from './logs';
import { runSimulation, type Task } from './pool';
import type { BotOptions, Progression } from './types';
import type { SimulationReply } from './worker';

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

/**
 * Simulates again at each change of options. Only the latest request counts.
 * `before`: the same player without the sandbox values, when there are some.
 */
export function useSimulation(initial: BotOptions) {
  const [options, setOptions] = useState(initial);
  const [run, setRun] = useState<Progression | null>(null);
  const [before, setBefore] = useState<Progression | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const tasks = useRef<Task<SimulationReply>[]>([]);
  // Latest simulation without sandbox values: trying several of them must not play it again
  const plain = useRef<{ key: string; run: Progression } | null>(null);

  const request = useCallback((next: BotOptions, fitTo: Progression | null) => {
    // A month takes a while: drop the simulations under way instead of waiting for them
    for (const task of tasks.current) task.cancel();
    const main = runSimulation(next, fitTo);
    const batch = [main];
    tasks.current = batch;
    setBusy(true);

    const tweaked = Object.keys(next.tweaks).length > 0;
    const finish = async () => {
      const reply = main.result;
      let reference: Progression | null = null;
      if (tweaked) {
        const base: BotOptions = { ...next, tweaks: {} };
        const key = JSON.stringify(base);
        if (plain.current?.key !== key) {
          const task = runSimulation(base);
          batch.push(task);
          plain.current = { key, run: { ...(await task.result).run, name: 'Avant réglages' } };
        }
        reference = plain.current.run;
      }
      const { options: used, run: result } = await reply;
      if (tasks.current !== batch) return;
      if (!tweaked) {
        plain.current = { key: JSON.stringify(used), run: { ...result, name: 'Avant réglages' } };
      }
      setOptions(used);
      setRun(result);
      setBefore(reference);
      setError(null);
      setBusy(false);
    };
    finish().catch((reason: unknown) => {
      if (tasks.current !== batch) return;
      setError(reason instanceof Error ? reason.message : 'La simulation a échoué.');
      setBusy(false);
    });
  }, []);

  useEffect(() => {
    request(initial, null);
    return () => {
      for (const task of tasks.current) task.cancel();
    };
  }, [initial, request]);

  const update = (patch: Partial<BotOptions>) => {
    const next = { ...options, ...patch };
    setOptions(next);
    request(next, null);
  };

  return {
    options,
    run,
    before,
    busy,
    error,
    update,
    fitTo: (game: Progression) => request({ ...options, tweaks: {} }, game),
  };
}
