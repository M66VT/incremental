/**
 * Sends the run log to the dev server without losing a line: entries leave in order, in batches,
 * and wait in the browser while the network is away. The server drops those it already has.
 */
import type { RunLogEntry } from './runLogger';

interface Queued {
  sessionId: string;
  entry: RunLogEntry;
}

const KEY_PREFIX = 'epi_ambre_dev_log_queue:';
const SEND_MS = 1000;
const RETRY_MS = 10_000;
const BATCH = 100;
/** Browsers give about 5 MB, which the save needs too. */
const MAX_STORED_CHARS = 1_000_000;
const MAX_ENTRIES = 4000;

const pageId = makeId();
let queue: Queued[] = [];
let sending = false;
let stored = false;
let timer: ReturnType<typeof setTimeout> | null = null;
let forgotten = 0;

export function makeId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/** Entries written on this device that the server does not have yet. */
export function getPendingLogCount(): number {
  return queue.length;
}

/** Leaves the waiting entries in the browser, for this page or the next one. */
export function keepLogQueue(): void {
  try {
    if (queue.length === 0) {
      if (stored) localStorage.removeItem(KEY_PREFIX + pageId);
      stored = false;
      return;
    }
    let text = JSON.stringify(queue);
    while (text.length > MAX_STORED_CHARS) {
      const dropped = Math.ceil(queue.length / 10);
      queue = queue.slice(dropped);
      forgotten += dropped;
      text = JSON.stringify(queue);
    }
    localStorage.setItem(KEY_PREFIX + pageId, text);
    stored = true;
  } catch {
    // Storage full or refused: the entries stay in memory
  }
}

/** Takes over what earlier pages could not send. */
export function adoptLogQueue(): void {
  try {
    const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter(
      (key): key is string => key !== null && key.startsWith(KEY_PREFIX) && key !== KEY_PREFIX + pageId,
    );
    if (keys.length === 0) return;
    const older = keys.flatMap((key) => JSON.parse(localStorage.getItem(key) ?? '[]') as Queued[]);
    queue = [...older, ...queue];
    keepLogQueue();
    if (stored) for (const key of keys) localStorage.removeItem(key);
    plan(0);
  } catch {
    // Unreadable leftovers are not worth a broken page
  }
}

export function queueLogEntry(sessionId: string, entry: RunLogEntry): void {
  if (queue.length >= MAX_ENTRIES) {
    queue.shift();
    forgotten += 1;
  }
  queue.push({ sessionId, entry: forgotten > 0 ? { ...entry, forgotten } : entry });
  forgotten = 0;
  plan(SEND_MS);
}

function plan(delay: number): void {
  timer ??= setTimeout(() => {
    timer = null;
    void sendLogQueue();
  }, delay);
}

export async function sendLogQueue(): Promise<void> {
  if (sending || queue.length === 0) return;
  sending = true;
  const { sessionId } = queue[0];
  const end = queue.findIndex((item) => item.sessionId !== sessionId);
  const batch = queue.slice(0, Math.min(BATCH, end < 0 ? queue.length : end));
  let sent = false;
  try {
    const response = await fetch('/__dev/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, entries: batch.map(({ entry }) => entry) }),
    });
    sent = response.ok;
  } catch {
    // Server out of reach: tried again below
  }
  sending = false;
  if (sent) {
    const done = new Set(batch);
    queue = queue.filter((item) => !done.has(item));
  }
  if (!sent || stored) keepLogQueue();
  if (queue.length > 0) plan(sent ? 0 : RETRY_MS);
}
