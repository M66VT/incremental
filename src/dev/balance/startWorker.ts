/** Makes a starting point away from the page, which stays responsive. */
import { makeStartingPoint, type StartRequest } from './startingPoints';

self.onmessage = ({ data }: MessageEvent<StartRequest>) => {
  self.postMessage(makeStartingPoint(data));
};
