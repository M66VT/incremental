/** Makes starting points away from the page, which stays responsive. */
import { playToBoss, type StartingPoint, type StartRequest } from './startingPoints';

export type StartReply =
  | { kind: 'point'; point: StartingPoint }
  | { kind: 'progress'; clock: number; wave: number }
  | { kind: 'done' };

const PROGRESS_MS = 250;

const reply = (message: StartReply) => self.postMessage(message);

self.onmessage = ({ data }: MessageEvent<StartRequest>) => {
  let lastProgress = 0;
  playToBoss(data, {
    onPoint: (point) => reply({ kind: 'point', point }),
    onProgress: (progress) => {
      if (performance.now() - lastProgress < PROGRESS_MS) return;
      lastProgress = performance.now();
      reply({ kind: 'progress', ...progress });
    },
  });
  reply({ kind: 'done' });
};
