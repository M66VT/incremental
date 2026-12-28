import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PressController } from './pressController';

describe('PressController', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('buys once when a tap is released, not when it starts', () => {
    const press = new PressController();
    const buy = vi.fn(() => true);
    press.down(0, 0, buy);
    expect(buy).not.toHaveBeenCalled();
    press.up();
    vi.advanceTimersByTime(2000);
    expect(buy).toHaveBeenCalledTimes(1);
  });

  it('buys nothing when the finger scrolls or the browser takes over the touch', () => {
    const press = new PressController();
    const buy = vi.fn(() => true);
    press.down(0, 0, buy);
    press.move(0, 14);
    press.up();
    press.down(0, 0, buy);
    press.cancel();
    press.up();
    vi.advanceTimersByTime(2000);
    expect(buy).not.toHaveBeenCalled();
  });

  it('repeats while held and does not buy again on release', () => {
    const press = new PressController();
    const buy = vi.fn(() => true);
    press.down(0, 0, buy);
    vi.advanceTimersByTime(320 + 95 * 3);
    expect(buy).toHaveBeenCalledTimes(4);
    press.up();
    vi.advanceTimersByTime(2000);
    expect(buy).toHaveBeenCalledTimes(4);
  });

  it('stops repeating as soon as the purchase is refused', () => {
    const press = new PressController();
    let budget = 2;
    const buy = vi.fn(() => budget-- > 0);
    press.down(0, 0, buy);
    vi.advanceTimersByTime(3000);
    expect(buy).toHaveBeenCalledTimes(3);
  });
});
