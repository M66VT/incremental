// Subtle, zero-overhead mobile haptic feedback using navigator.vibrate (safe no-op on iOS/desktop).

class MobileHaptics {
  private lastTapAt = 0;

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
    const now = performance.now();
    if (now - this.lastTapAt < 60) return;
    this.lastTapAt = now;
    this.vibrate(8, enabled);
  }

  public crit(enabled: boolean): void {
    this.vibrate([12, 18, 16], enabled);
  }

  public special(enabled: boolean): void {
    this.vibrate([14, 24, 22], enabled);
  }

  public milestone(enabled: boolean): void {
    this.vibrate([16, 26, 20, 26, 32], enabled);
  }
}

export const haptics = new MobileHaptics();
