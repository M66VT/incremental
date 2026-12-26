// Lightweight cozy Web Audio API SFX synthesizer (zero external audio files).
// Produces gentle marimba/droplet/chime feedback that respects user settings.

const THROTTLE_WATER_MS = 75;
const THROTTLE_HIT_MS = 65;
const THROTTLE_CRIT_MS = 45;
const THROTTLE_HARVEST_MS = 60;

class CozySfx {
  private ctx: AudioContext | null = null;
  private lastWaterAt = 0;
  private lastHitAt = 0;
  private lastCritAt = 0;
  private lastHarvestAt = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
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

  private playTone(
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
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public water(enabled: boolean): void {
    if (!enabled) return;
    const now = performance.now();
    if (now - this.lastWaterAt < THROTTLE_WATER_MS) return;
    this.lastWaterAt = now;
    const base = 460 + Math.random() * 90;
    this.playTone(base, base * 1.45, 0.08, 0.055, 'sine');
  }

  public hit(enabled: boolean, crit: boolean, astral = false): void {
    if (!enabled) return;
    const now = performance.now();
    if (crit || astral) {
      if (now - this.lastCritAt < THROTTLE_CRIT_MS) return;
      this.lastCritAt = now;
    } else {
      if (now - this.lastHitAt < THROTTLE_HIT_MS) return;
      this.lastHitAt = now;
    }
    if (astral) {
      this.playTone(660, 1320, 0.16, 0.095, 'triangle');
      this.playTone(990, 1580, 0.18, 0.08, 'sine', 0.05);
    } else if (crit) {
      this.playTone(540, 820, 0.12, 0.09, 'triangle');
      this.playTone(810, 1080, 0.14, 0.07, 'sine', 0.04);
    } else {
      const f = 220 + Math.random() * 45;
      this.playTone(f, f * 0.72, 0.07, 0.05, 'triangle');
    }
  }

  public harvest(enabled: boolean, special: boolean): void {
    if (!enabled) return;
    const now = performance.now();
    if (now - this.lastHarvestAt < THROTTLE_HARVEST_MS) return;
    this.lastHarvestAt = now;
    if (special) {
      this.playTone(523.25, 523.25, 0.14, 0.08, 'triangle', 0);
      this.playTone(659.25, 659.25, 0.14, 0.08, 'triangle', 0.05);
      this.playTone(783.99, 1046.5, 0.22, 0.09, 'sine', 0.1);
    } else {
      this.playTone(392, 523.25, 0.1, 0.06, 'sine');
    }
  }

  public milestone(enabled: boolean): void {
    if (!enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.22, 0.085, 'triangle', idx * 0.07);
    });
  }

  public butterfly(enabled: boolean): void {
    if (!enabled) return;
    const notes = [659.25, 880, 1174.66, 1318.51];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.02, 0.18, 0.08, 'sine', idx * 0.055);
    });
  }

  public uiClick(enabled: boolean): void {
    if (!enabled) return;
    this.playTone(420, 500, 0.05, 0.04, 'sine');
  }
}

export const sfx = new CozySfx();
