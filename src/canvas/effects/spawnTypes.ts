/** What effect spawners need to know about the event and the current layout. */
import type { FieldEvent } from '../../engine/types';

export type EventOf<K extends FieldEvent['kind']> = Extract<FieldEvent, { kind: K }>;

export interface SpawnView {
  getCenter: (idx: number) => { cx: number; cy: number };
  barrel: { cx: number; cy: number };
  tileSize: number;
  reduced: boolean;
  pointerPos: { x: number; y: number } | null;
}
