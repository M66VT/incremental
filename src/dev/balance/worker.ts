/** Runs simulations away from the page, which stays responsive. */
import { simulateProgression } from './bot';
import { fitPace } from './metrics';
import type { BotOptions, Progression } from './types';

export interface SimulationRequest {
  id: number;
  options: BotOptions;
  /** When given, the pace is first fitted to this game. */
  fitTo: Progression | null;
}

export interface SimulationReply {
  id: number;
  options: BotOptions;
  run: Progression;
}

self.onmessage = ({ data }: MessageEvent<SimulationRequest>) => {
  const pace = data.fitTo ? fitPace(data.fitTo, data.options) : null;
  const options = pace === null ? data.options : { ...data.options, strikesPerSecond: pace };
  const reply: SimulationReply = { id: data.id, options, run: simulateProgression(options) };
  self.postMessage(reply);
};
