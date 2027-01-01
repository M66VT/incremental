// Tactile procedural Web Audio synthesizer for V2 "L'Épi d'Ambre":
// - Filtered noise bursts for real scythe-slice whooshes & liquid water splashes
// - Pentatonic melodic scaling on watering chains, domino blooms, and harvest combos

import type { CropId } from '../engine/types';

const PENTATONIC = [
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0, // A5
  1046.5, // C6
  1174.66, // D6
  1318.51, // E6
  1567.98, // G6
];

/** Each crop sings in its own register, so that a new zone also sounds new. */
const CROP_PITCH: Record<CropId, number> = {
  wheat: 1,
  apple: 0.891,
  berry: 1.122,
  pumpkin: 0.749,
  grape: 0.944,
  mushroom: 1.189,
  lotus: 1.26,
};

/** Climbs the scale over the first steps, then keeps turning in its upper half: a long combo never goes flat. */
function getComboNote(combo: number): number {
  const step = Math.max(0, Math.floor(combo) - 1);
  if (step < PENTATONIC.length) return PENTATONIC[step];
  const upper = PENTATONIC.length - 4;
  return PENTATONIC[upper + (step % 4)];
}

class TactileSfx {
  private output: AudioNode | null = null;
  private lastFlutterAt = 0;
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private lastWaterAt = 0;
  private lastBloomAt = 0;
  private lastHitAt = 0;
  private lastReapAt = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    // Browsers stay silent until the first tap: sounds queued before it would all burst out at once
    const activation = navigator.userActivation;
    if (activation && !activation.hasBeenActive) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /** Everything goes through a soft limiter: many harvests at once stay clear instead of crackling. */
  private getOutput(ctx: AudioContext): AudioNode {
    if (!this.output) {
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -16;
      limiter.ratio.value = 8;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.12;
      limiter.connect(ctx.destination);
      this.output = limiter;
    }
    return this.output;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.25);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  public playTone(
    freq: number,
    endFreq: number,
    duration: number,
    volume: number,
    type: OscillatorType = 'sine',
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.getOutput(ctx));
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playNoiseSweep(
    startFreq: number,
    endFreq: number,
    duration: number,
    volume: number,
    q = 2.4,
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(q, now);
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(120, endFreq), now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.getOutput(ctx));
    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  public water(enabled: boolean, combo = 0, splash = false): void {
    if (!enabled) return;
    const now = performance.now();
    if (now - this.lastWaterAt < (splash ? 70 : 48)) return;
    this.lastWaterAt = now;

    const note = PENTATONIC[Math.min(PENTATONIC.length - 1, combo % 5)] * 0.72;
    const jitter = 0.96 + Math.random() * 0.08;
    // Liquid bubble upward pop + soft misty splash
    this.playTone(note * jitter, note * 1.55 * jitter, 0.085, splash ? 0.045 : 0.07, 'sine');
    this.playNoiseSweep(1600, 750, 0.075, splash ? 0.028 : 0.045, 2.2);
  }

  public bloom(enabled: boolean, combo = 1, special = false): void {
    if (!enabled) return;
    const now = performance.now();
    if (now - this.lastBloomAt < 38) return;
    this.lastBloomAt = now;

    const idx = Math.min(PENTATONIC.length - 1, Math.max(0, combo - 1));
    const note = PENTATONIC[idx];
    // Crystalline kalimba bloom pop!
    this.playTone(note, note * 1.01, 0.19, 0.08, 'triangle');
    this.playTone(note * 2, note * 2, 0.14, 0.035, 'sine', 0.012);
    if (special) {
      this.playTone(note * 1.25, note * 1.5, 0.24, 0.07, 'sine', 0.045);
    }
  }

  public hit(enabled: boolean, crit: boolean, combo = 1): void {
    if (!enabled) return;
    const now = performance.now();
    if (now - this.lastHitAt < (crit ? 32 : 45)) return;
    this.lastHitAt = now;

    // Crisp metallic scythe slice through air + weighted vegetal impact
    const pitchBoost = 1 + Math.min(0.4, (combo - 1) * 0.04);
    this.playNoiseSweep(2400 * pitchBoost, 680, 0.085, crit ? 0.12 : 0.095, 1.9);
    this.playTone(195 * pitchBoost, 105, 0.08, crit ? 0.12 : 0.1, 'triangle');

    if (crit) {
      // Bright forged-steel ring!
      const steel = getComboNote(Math.max(3, combo + 1));
      this.playTone(steel, steel * 1.25, 0.15, 0.09, 'triangle', 0.01);
      this.playTone(steel * 1.5, steel * 2, 0.16, 0.055, 'sine', 0.035);
    }
  }

  /** The note climbs with the combo, and long combos add a bright octave on top. */
  public reap(enabled: boolean, combo = 1, special = false, crop: CropId = 'wheat'): void {
    if (!enabled) return;
    const now = performance.now();
    if (now - this.lastReapAt < 35) return;
    this.lastReapAt = now;

    const note = getComboNote(combo) * CROP_PITCH[crop];
    // Clean cut, then a marimba pop
    this.playNoiseSweep(3200, 900, 0.12, 0.12, 1.6);
    this.playTone(150, 62, 0.1, 0.13, 'triangle');
    this.playTone(note * 0.5, note, 0.13, 0.085, 'triangle');
    if (combo >= 6) this.playTone(note * 2, note * 2, 0.1, Math.min(0.045, 0.012 + combo * 0.0015), 'sine', 0.03);
    if (combo >= 10 && combo % 10 === 0) {
      [1, 1.25, 1.5, 2].forEach((f, i) => this.playTone(note * f, note * f, 0.16, 0.06, 'triangle', 0.05 + i * 0.045));
    }
    if (special) {
      this.playTone(note, note, 0.18, 0.085, 'triangle', 0.035);
      this.playTone(note * 1.25, note * 1.5, 0.24, 0.09, 'sine', 0.08);
    }
  }

  /** Shower of coins over a deep bell. */
  public goldenReap(enabled: boolean): void {
    if (!enabled) return;
    this.playTone(261.63, 261.63, 0.5, 0.1, 'triangle');
    [1046.5, 1318.51, 1567.98, 2093, 2637].forEach((f, i) => {
      this.playTone(f, f * 1.01, 0.28, 0.06, 'sine', 0.02 + i * 0.05);
      this.playTone(f * 1.5, f * 1.5, 0.12, 0.022, 'triangle', 0.045 + i * 0.05);
    });
  }

  /** Two high glints when a crop ripens in gold. */
  public goldenBloom(enabled: boolean): void {
    if (!enabled) return;
    this.playTone(1567.98, 1567.98, 0.22, 0.05, 'sine');
    this.playTone(2349.32, 2349.32, 0.32, 0.045, 'sine', 0.09);
  }

  /** Fire catching: a rising breath, then a wide major chord. */
  public frenzy(enabled: boolean): void {
    if (!enabled) return;
    this.playNoiseSweep(300, 3400, 0.24, 0.12, 0.9);
    this.playTone(130.81, 261.63, 0.3, 0.1, 'sawtooth');
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
      this.playTone(f, f, 0.42, 0.075, 'triangle', 0.18 + i * 0.035);
      this.playTone(f * 0.5, f * 0.5, 0.36, 0.035, 'sine', 0.18 + i * 0.035);
    });
  }

  /** Light wing beats when butterflies come in: once for a whole swarm. */
  public flutter(enabled: boolean): void {
    if (!enabled) return;
    const now = performance.now();
    if (now - this.lastFlutterAt < 300) return;
    this.lastFlutterAt = now;
    [1174.66, 1396.91, 1318.51, 1567.98].forEach((f, i) => this.playTone(f, f * 1.06, 0.07, 0.032, 'sine', i * 0.06));
  }

  public upgrade(enabled: boolean): void {
    if (!enabled) return;
    this.playTone(523.25, 659.25, 0.11, 0.075, 'triangle', 0);
    this.playTone(659.25, 783.99, 0.13, 0.075, 'triangle', 0.055);
    this.playTone(1046.5, 1046.5, 0.18, 0.07, 'sine', 0.11);
  }

  /** Short wooden tick for navigation and switches. */
  public tap(enabled: boolean): void {
    if (!enabled) return;
    this.playTone(420, 300, 0.05, 0.045, 'triangle');
  }

  /** A hammer on wood, for the building site of the Village. */
  public hammer(enabled: boolean): void {
    if (!enabled) return;
    this.playTone(740, 310, 0.05, 0.07, 'triangle');
    this.playTone(1850, 1300, 0.025, 0.03, 'sine');
  }

  /** Dull double knock: the player cannot afford this yet. */
  public denied(enabled: boolean): void {
    if (!enabled) return;
    this.playTone(190, 150, 0.07, 0.07, 'triangle');
    this.playTone(160, 120, 0.09, 0.07, 'triangle', 0.075);
  }

  public expand(enabled: boolean): void {
    if (!enabled) return;
    const chord = [392.0, 523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => {
      this.playTone(f, f, 0.26, 0.08, 'triangle', i * 0.055);
    });
  }

  public levelUp(enabled: boolean): void {
    if (!enabled) return;
    const notes = [587.33, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.playTone(f, f * 1.02, 0.16, 0.065, 'triangle', i * 0.05);
    });
  }

  public pearlReady(enabled: boolean): void {
    if (!enabled) return;
    this.playTone(1046.5, 1046.5, 0.16, 0.045, 'sine', 0);
    this.playTone(1318.51, 1318.51, 0.2, 0.05, 'sine', 0.075);
  }

  public pearlClaim(enabled: boolean): void {
    if (!enabled) return;
    const notes = [783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((f, i) => {
      this.playTone(f, f * 1.01, 0.2, 0.07, 'sine', i * 0.045);
      this.playTone(f * 0.5, f * 0.5, 0.14, 0.03, 'triangle', i * 0.045);
    });
  }

  public bossVictory(enabled: boolean): void {
    if (!enabled) return;
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    fanfare.forEach((f, i) => {
      this.playTone(f, f * 1.01, 0.28, 0.085, 'triangle', i * 0.07);
      this.playTone(f * 0.5, f * 0.5, 0.24, 0.045, 'sine', i * 0.07);
    });
  }

  public bossDefeat(enabled: boolean): void {
    if (!enabled) return;
    this.playTone(340, 220, 0.22, 0.07, 'triangle', 0);
    this.playTone(240, 150, 0.28, 0.07, 'triangle', 0.12);
  }
}

export const sfx = new TactileSfx();
