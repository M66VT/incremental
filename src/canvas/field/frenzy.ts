/** Harvest Frenzy on the field: gauge on the gate, glowing edges and embers. */
import { getFrenzySeconds, getFrenzyTarget, isFrenzyActive, isHarvestComboUnlocked } from '../../engine/simulation';
import type { GameState } from '../../engine/types';
import type { FieldLayout } from './layout';

const FADE_IN_PER_SECOND = 5;
const FADE_OUT_PER_SECOND = 1.8;
const ENDING_SECONDS = 2;
const EMBERS = 14;
const EDGE = 40;

let edgeStrip: HTMLCanvasElement | null = null;

/** One line of pixels fading from the edge inward, stretched along each side of the view. */
function getEdgeStrip(): HTMLCanvasElement {
  if (edgeStrip) return edgeStrip;
  edgeStrip = document.createElement('canvas');
  edgeStrip.width = EDGE;
  edgeStrip.height = 1;
  const ctx = edgeStrip.getContext('2d')!;
  const gradient = ctx.createLinearGradient(0, 0, EDGE, 0);
  gradient.addColorStop(0, 'rgba(255, 120, 24, 0.85)');
  gradient.addColorStop(0.35, 'rgba(255, 150, 40, 0.32)');
  gradient.addColorStop(1, 'rgba(255, 180, 60, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, EDGE, 1);
  return edgeStrip;
}

export class FrenzyView {
  /** Strength of the visual state, from 0 to 1: it fades in and out around the real one. */
  public level = 0;
  private shownRatio = 0;
  private bump = 0;
  private lastCharge = 0;

  public update(state: GameState, dt: number): void {
    const active = isFrenzyActive(state);
    this.level = active
      ? Math.min(1, this.level + dt * FADE_IN_PER_SECOND)
      : Math.max(0, this.level - dt * FADE_OUT_PER_SECOND);

    const target = active
      ? state.frenzyTimer / Math.max(0.1, getFrenzySeconds(state))
      : state.frenzyCharge / Math.max(1, getFrenzyTarget(state));
    this.shownRatio += (Math.min(1, target) - this.shownRatio) * Math.min(1, dt * 12);
    this.bump = state.frenzyCharge > this.lastCharge ? 1 : Math.max(0, this.bump - dt * 5);
    this.lastCharge = state.frenzyCharge;
  }

  public drawEdges(
    ctx: CanvasRenderingContext2D,
    { width, height }: FieldLayout,
    state: GameState,
    elapsed: number,
    reduced: boolean,
  ): void {
    if (this.level <= 0) return;
    const ending = isFrenzyActive(state) && state.frenzyTimer < ENDING_SECONDS;
    const beat = reduced ? 0 : Math.sin(elapsed * (ending ? 16 : 6));
    const alpha = this.level * (0.78 + beat * (ending ? 0.22 : 0.12));
    const strip = getEdgeStrip();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(strip, 0, 0, EDGE, height);
    ctx.save();
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(strip, 0, 0, EDGE, height);
    ctx.restore();
    ctx.translate(0, height);
    ctx.rotate(-Math.PI / 2);
    ctx.drawImage(strip, 0, 0, EDGE, width);
    ctx.restore();

    if (reduced) return;
    // Embers climb along both sides, away from the crops
    for (let i = 0; i < EMBERS; i++) {
      const phase = (elapsed * (0.5 + (i % 4) * 0.12) + i * 0.381) % 1;
      const side = i % 2 === 0 ? 4 + ((i * 13) % 30) : width - 6 - ((i * 13) % 30);
      const x = side + Math.sin(elapsed * 3 + i * 2) * 5;
      const y = height * (1 - phase * 0.85);
      const size = 2 + (i % 3);
      ctx.globalAlpha = this.level * Math.sin(phase * Math.PI);
      ctx.fillStyle = i % 3 === 0 ? '#fff0a0' : i % 3 === 1 ? '#ffb03c' : '#ff7a2a';
      ctx.fillRect(Math.round(x), Math.round(y), size, size);
    }
    ctx.globalAlpha = 1;
  }

  /** Thin bar on the lintel of the gate: charge while it fills, time left while it burns. */
  public drawGauge(ctx: CanvasRenderingContext2D, { fenceX, fenceY, fenceW }: FieldLayout, state: GameState): void {
    if (!isHarvestComboUnlocked(state)) return;
    const burning = this.level > 0.5;
    const left = fenceX + Math.floor(fenceW * 0.34) + 6;
    const width = Math.floor(fenceW * 0.32) - 10;
    const y = fenceY - 3;
    ctx.fillStyle = 'rgba(32, 14, 6, 0.88)';
    ctx.fillRect(left - 1, y - 1, width + 2, 7);
    const fill = Math.round(width * this.shownRatio);
    if (fill > 0) {
      ctx.fillStyle = burning ? '#ffb01f' : '#e0641c';
      ctx.fillRect(left, y, fill, 5);
      ctx.fillStyle = burning || this.bump > 0 ? '#fff2a8' : '#ffa04a';
      ctx.fillRect(left, y, fill, 2);
      ctx.fillStyle = '#fff6d0';
      ctx.fillRect(left + fill - 2, y, 2, 5);
    }

    // Small flame at the start of the bar, brighter as it fills
    const fx = left - 5;
    const fy = y + 5 - Math.round(this.bump * 2);
    ctx.fillStyle = '#2a0f06';
    ctx.fillRect(fx - 5, fy - 10, 11, 12);
    ctx.fillRect(fx - 2, fy - 13, 5, 3);
    ctx.fillStyle = burning || this.shownRatio > 0.02 ? '#f2601e' : '#6b4632';
    ctx.fillRect(fx - 4, fy - 6, 9, 7);
    ctx.fillRect(fx - 3, fy - 9, 6, 3);
    ctx.fillRect(fx - 1, fy - 12, 3, 3);
    ctx.fillStyle = burning || this.shownRatio > 0.02 ? '#ffd75e' : '#8a6248';
    ctx.fillRect(fx - 2, fy - 4, 5, 5);
    ctx.fillRect(fx - 1, fy - 6, 3, 2);
  }
}
