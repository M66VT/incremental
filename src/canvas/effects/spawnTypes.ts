/** What effect spawners need to know about the event and the current layout. */
import type { CropId, FieldEvent } from '../../engine/types';

export type EventOf<K extends FieldEvent['kind']> = Extract<FieldEvent, { kind: K }>;

export interface SpawnView {
  getCenter: (idx: number) => { cx: number; cy: number };
  /** Where the counter of a crop sits at the top of the screen. */
  getCounter: (crop: CropId) => { x: number; y: number };
  width: number;
  height: number;
  tileSize: number;
  reduced: boolean;
  pointerPos: { x: number; y: number } | null;
}
