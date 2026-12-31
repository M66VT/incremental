/** Sounds of the Boss fights, built on the tones and noises of `sfx`. */
import type { BossFightEvent, StrikeKind } from '../engine/bossFight';
import { sfx } from './sfx';

const WEAK_NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
const MIN_GAP_MS = 45;

class BossSfx {
  private lastStrikeAt = 0;
  private weakChain = 0;

  /** Weak points climb a scale: the ear hears a good run. */
  private strike(on: StrikeKind, crit: boolean): void {
    const now = performance.now();
    if (now - this.lastStrikeAt < MIN_GAP_MS) return;
    this.lastStrikeAt = now;
    if (on === 'guard') {
      sfx.playTone(330, 240, 0.07, 0.07, 'square');
      sfx.playNoiseSweep(3800, 2200, 0.05, 0.05, 5);
      return;
    }
    if (on === 'decoy') return; // `decoy_break` has its own sound
    sfx.hit(true, crit, 3);
    if (on === 'weak' || on === 'rupture') {
      const note = WEAK_NOTES[this.weakChain % WEAK_NOTES.length];
      sfx.playTone(note, note * 1.02, 0.12, 0.07, 'triangle');
      this.weakChain += 1;
    } else {
      this.weakChain = 0;
    }
  }

  public start(enabled: boolean): void {
    this.weakChain = 0;
    if (!enabled) return;
    [196, 246.94, 392].forEach((f, i) => sfx.playTone(f, f * 1.01, 0.22, 0.08, 'triangle', i * 0.09));
  }

  /** A tutorial card opens. */
  public lesson(enabled: boolean): void {
    if (!enabled) return;
    [659.25, 987.77].forEach((f, i) => sfx.playTone(f, f, 0.2, 0.07, 'triangle', i * 0.09));
  }

  /** The player did what the card asked. */
  public praise(enabled: boolean): void {
    if (!enabled) return;
    [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => sfx.playTone(f, f, 0.18, 0.07, 'triangle', i * 0.06));
  }

  public play(enabled: boolean, event: BossFightEvent): void {
    if (!enabled) return;
    switch (event.kind) {
      case 'strike':
        return this.strike(event.on, event.crit);
      case 'weak_break':
        sfx.playTone(1046.5, 1567.98, 0.16, 0.08, 'triangle');
        return sfx.playNoiseSweep(4200, 1500, 0.1, 0.05);
      case 'series_done':
        return [783.99, 1046.5, 1567.98].forEach((f, i) => sfx.playTone(f, f, 0.18, 0.07, 'sine', i * 0.05));
      case 'decoy_break':
        return sfx.playTone(220, 110, 0.22, 0.09, 'sawtooth');
      case 'zone_warn':
        return sfx.playTone(150, 210, 0.3, 0.06, 'triangle');
      case 'zone_blow':
        return sfx.playNoiseSweep(900, 160, 0.24, 0.12, 1);
      case 'stun':
        sfx.playTone(300, 70, 0.4, 0.11, 'sawtooth');
        return sfx.playTone(660, 420, 0.5, 0.04, 'sine', 0.1);
      case 'guard_up':
        return sfx.playTone(260, 520, 0.18, 0.07, 'square');
      case 'guard_break':
        sfx.playNoiseSweep(5200, 700, 0.24, 0.12, 1.2);
        return sfx.playTone(880, 1318.51, 0.2, 0.08, 'triangle');
      case 'morsel_caught':
        return sfx.playTone(700, 1100, 0.09, 0.07, 'sine');
      case 'morsel_eaten':
        return [330, 262].forEach((f, i) => sfx.playTone(f, f * 0.9, 0.1, 0.07, 'square', i * 0.08));
      case 'rupture':
        sfx.playNoiseSweep(3000, 200, 0.25, 0.14, 0.9);
        return [523.25, 783.99, 1046.5, 1567.98].forEach((f, i) =>
          sfx.playTone(f, f * 1.01, 0.3, 0.08, 'triangle', i * 0.05),
        );
      case 'rupture_end':
        return sfx.playTone(420, 240, 0.2, 0.05, 'triangle');
      case 'phase':
        sfx.playTone(110, 60, 0.6, 0.13, 'sawtooth');
        return sfx.playNoiseSweep(500, 140, 0.25, 0.1, 0.8);
      case 'victory':
        return sfx.bossVictory(true);
      case 'defeat':
        return sfx.bossDefeat(true);
    }
  }
}

export const bossSfx = new BossSfx();
