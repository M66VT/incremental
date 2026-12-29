/** Simulations in the browser, on several cores. */
import type { Simulate } from './lab';
import type { BotOptions, Progression } from './types';
import type { SimulationReply, SimulationRequest } from './worker';

const MAX_WORKERS = 6;

export interface Task<T> {
  result: Promise<T>;
  /** Drops the work under way: `result` then never settles. */
  cancel: () => void;
}

/** One simulation in its own worker. */
export function runSimulation(options: BotOptions, fitTo: Progression | null = null): Task<SimulationReply> {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  const result = new Promise<SimulationReply>((resolve, reject) => {
    worker.onmessage = ({ data }: MessageEvent<SimulationReply>) => {
      worker.terminate();
      resolve(data);
    };
    worker.onerror = () => {
      worker.terminate();
      reject(new Error('La simulation a échoué : voir la console du navigateur.'));
    };
  });
  const message: SimulationRequest = { options, fitTo };
  worker.postMessage(message);
  return { result, cancel: () => worker.terminate() };
}

/** Plays many games, a few at a time, and tells how many are done. */
export function createPool(onProgress: (done: number, total: number) => void): {
  simulate: Simulate;
  cancel: () => void;
} {
  const running = new Set<Task<SimulationReply>>();
  let cancelled = false;
  const simulate: Simulate = async (jobs) => {
    const runs = new Array<Progression>(jobs.length);
    let next = 0;
    let done = 0;
    onProgress(0, jobs.length);
    const work = async () => {
      while (next < jobs.length && !cancelled) {
        const index = next++;
        const task = runSimulation(jobs[index]);
        running.add(task);
        runs[index] = (await task.result).run;
        running.delete(task);
        onProgress(++done, jobs.length);
      }
    };
    const cores = Math.min(MAX_WORKERS, Math.max(1, (navigator.hardwareConcurrency || 2) - 2), jobs.length);
    await Promise.all(Array.from({ length: cores }, work));
    return runs;
  };
  return {
    simulate,
    cancel: () => {
      cancelled = true;
      for (const task of running) task.cancel();
    },
  };
}
