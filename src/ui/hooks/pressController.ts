const REPEAT_DELAY_MS = 320;
const REPEAT_INTERVAL_MS = 95;
/** Finger travel (px) beyond which a press counts as a scroll and buys nothing. */
const SLOP_PX = 10;

/**
 * Press logic for Buy buttons that live inside a scrollable list:
 * - a tap acts when the finger lifts, so scrolling from a button never buys;
 * - holding repeats the action until release, or until it returns `false`.
 */
export class PressController {
  private origin: { x: number; y: number } | null = null;
  private action: (() => boolean) | null = null;
  private delay: ReturnType<typeof setTimeout> | null = null;
  private interval: ReturnType<typeof setInterval> | null = null;

  public down(x: number, y: number, action: () => boolean): void {
    this.cancel();
    this.origin = { x, y };
    this.action = action;
    this.delay = setTimeout(() => {
      this.delay = null;
      // From here on the hold has acted: lifting the finger must not buy once more.
      this.action = null;
      if (!action()) return;
      this.interval = setInterval(() => {
        if (!action()) this.cancel();
      }, REPEAT_INTERVAL_MS);
    }, REPEAT_DELAY_MS);
  }

  public move(x: number, y: number): void {
    if (this.origin && Math.hypot(x - this.origin.x, y - this.origin.y) > SLOP_PX) this.cancel();
  }

  public up(): void {
    const tap = this.action;
    this.cancel();
    tap?.();
  }

  public cancel(): void {
    if (this.delay !== null) clearTimeout(this.delay);
    if (this.interval !== null) clearInterval(this.interval);
    this.delay = null;
    this.interval = null;
    this.origin = null;
    this.action = null;
  }
}
