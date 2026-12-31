// Subtle, zero-overhead mobile haptic feedback using navigator.vibrate (safe no-op on iOS/desktop).

class MobileHaptics {
  /** False on iPhone and most computers, where the option would do nothing. */
  public get supported(): boolean {
    return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  }

  private lastTapAt = 0;
  private lastStrongAt = 0;

  private vibrate(pattern: number | number[], enabled: boolean): void {
    if (!enabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
      return;
    }
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore browser permission restrictions
    }
  }

  public tap(enabled: boolean): void {
    if (!enabled) return;
    const now = performance.now();
    if (now - this.lastTapAt < 60) return;
    this.lastTapAt = now;
    this.vibrate(8, true);
  }

  /** Light drip while watering. */
  public water(enabled: boolean): void {
    this.pulse(12, enabled);
  }

  /** A blow of the scythe. Under 20 ms, most phone motors barely start. */
  public strike(enabled: boolean): void {
    this.pulse(22, enabled);
  }

  /** Frequent pulse, which never cuts a stronger one short. */
  private pulse(ms: number, enabled: boolean): void {
    if (!enabled) return;
    const now = performance.now();
    if (now - this.lastTapAt < 60 || now - this.lastStrongAt < 80) return;
    this.lastTapAt = now;
    this.vibrate(ms, true);
  }

  public crit(enabled: boolean): void {
    if (!enabled) return;
    const now = performance.now();
    if (now - this.lastStrongAt < 80) return;
    this.lastStrongAt = now;
    this.vibrate([28, 22, 34], true);
  }

  public special(enabled: boolean): void {
    if (!enabled) return;
    const now = performance.now();
    if (now - this.lastStrongAt < 80) return;
    this.lastStrongAt = now;
    this.vibrate([14, 24, 22], true);
  }

  /** One clean thump per harvest: short enough to follow a fast sweep. */
  public reap(enabled: boolean): void {
    if (!enabled) return;
    const now = performance.now();
    if (now - this.lastStrongAt < 70) return;
    this.lastStrongAt = now;
    this.vibrate(42, true);
  }

  public golden(enabled: boolean): void {
    this.vibrate([20, 24, 24, 24, 46], enabled);
  }

  /** Quickening beat, then a long push. */
  public frenzy(enabled: boolean): void {
    this.vibrate([14, 50, 18, 34, 24, 20, 90], enabled);
  }

  public milestone(enabled: boolean): void {
    this.vibrate([16, 26, 20, 26, 32], enabled);
  }
}

export const haptics = new MobileHaptics();
