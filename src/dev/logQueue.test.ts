import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RunLogEntry } from './runLogger';

const entry = (type: string) => ({ uid: type, type }) as RunLogEntry;

describe('Run log queue', () => {
  let online: boolean;
  let received: string[];
  let storage: Map<string, string>;
  /** A page just opened: the module starts from nothing. */
  const openPage = async () => {
    vi.resetModules();
    return import('./logQueue');
  };

  beforeEach(() => {
    vi.useFakeTimers();
    online = true;
    received = [];
    storage = new Map();
    vi.stubGlobal('localStorage', {
      get length() {
        return storage.size;
      },
      key: (i: number) => [...storage.keys()][i] ?? null,
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => void storage.set(key, value),
      removeItem: (key: string) => void storage.delete(key),
    });
    vi.stubGlobal('fetch', async (_url: string, { body }: { body: string }) => {
      if (!online) throw new Error('offline');
      const { sessionId, entries } = JSON.parse(body) as { sessionId: string; entries: RunLogEntry[] };
      received.push(...entries.map(({ type }) => `${sessionId}:${type}`));
      return { ok: true };
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('sends in order, each file apart', async () => {
    const queue = await openPage();
    queue.queueLogEntry('a', entry('1'));
    queue.queueLogEntry('a', entry('2'));
    queue.queueLogEntry('b', entry('3'));
    await vi.advanceTimersByTimeAsync(2000);
    expect(received).toEqual(['a:1', 'a:2', 'b:3']);
    expect(queue.getPendingLogCount()).toBe(0);
    expect(storage.size).toBe(0);
  });

  it('keeps everything while the network is away, then sends it', async () => {
    const queue = await openPage();
    online = false;
    queue.queueLogEntry('a', entry('1'));
    await vi.advanceTimersByTimeAsync(30_000);
    queue.queueLogEntry('a', entry('2'));
    expect(queue.getPendingLogCount()).toBe(2);
    expect(storage.size).toBe(1);
    online = true;
    await vi.advanceTimersByTimeAsync(11_000);
    expect(received).toEqual(['a:1', 'a:2']);
    expect(storage.size).toBe(0);
  });

  it('hands what a closed page could not send over to the next one', async () => {
    const closed = await openPage();
    online = false;
    closed.queueLogEntry('a', entry('1'));
    closed.keepLogQueue();
    vi.clearAllTimers();
    const next = await openPage();
    online = true;
    next.adoptLogQueue();
    next.queueLogEntry('b', entry('2'));
    await vi.advanceTimersByTimeAsync(2000);
    expect(received).toEqual(['a:1', 'b:2']);
    expect(storage.size).toBe(0);
  });
});
