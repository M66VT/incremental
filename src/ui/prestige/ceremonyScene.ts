/** Low-resolution painting of the Prestige ceremony: the harvest gathers into a crystal, then bursts. */
export const CEREMONY_W = 98;
export const CEREMONY_H = 212;
export const CEREMONY_SECONDS = 3.8;
/** Moment when the crystal is complete. */
export const BURST_AT = 0.9;

const CX = CEREMONY_W / 2;
const CY = 78;
const MOTES = 70;
const RAYS = 12;
const EMBER_COLORS = ['#fff6c9', '#ffd257', '#f59a24', '#c4581a'] as const;

/** Repeatable pseudo-random number, so that each frame finds the same motes again. */
function noise(seed: number): number {
  const x = Math.sin(seed * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

function drawRays(ctx: CanvasRenderingContext2D, clock: number, strength: number): void {
  const reach = CEREMONY_H * strength;
  const turn = Math.floor(clock * 12) / 60; // Turns by steps, as pixel art does
  for (let i = 0; i < RAYS; i++) {
    const angle = turn + (i / RAYS) * Math.PI * 2;
    const half = i % 2 === 0 ? 0.13 : 0.07;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(245,154,36,0.34)' : 'rgba(255,210,87,0.24)';
    ctx.beginPath();
    ctx.moveTo(CX, CY);
    ctx.lineTo(CX + Math.cos(angle - half) * reach, CY + Math.sin(angle - half) * reach);
    ctx.lineTo(CX + Math.cos(angle + half) * reach, CY + Math.sin(angle + half) * reach);
    ctx.fill();
  }
}

function drawCrystal(ctx: CanvasRenderingContext2D, size: number): void {
  const half = Math.round(9 * size);
  const top = Math.round(17 * size);
  const bottom = Math.round(15 * size);
  for (let y = -top; y <= bottom; y++) {
    const edge = y < -top / 2 ? (y + top) / (top / 2) : y > bottom / 3 ? (bottom - y) / ((bottom * 2) / 3) : 1;
    const w = Math.round(half * edge);
    ctx.fillStyle = '#3d1d04';
    ctx.fillRect(CX - w - 1, CY + y, w * 2 + 2, 1);
    ctx.fillStyle = '#c4581a';
    ctx.fillRect(CX - w, CY + y, w * 2, 1);
    ctx.fillStyle = '#f59a24';
    ctx.fillRect(CX - w, CY + y, Math.round(w * 1.3), 1);
    ctx.fillStyle = '#ffd257';
    ctx.fillRect(CX - w, CY + y, Math.round(w * 0.6), 1);
  }
  ctx.fillStyle = '#fff6c9';
  ctx.fillRect(CX - Math.round(half * 0.6), CY - Math.round(top * 0.4), 2, Math.round(top * 0.6));
}

/** Motes fly in from the edges of the field, then rise as embers after the burst. */
function drawMotes(ctx: CanvasRenderingContext2D, clock: number): void {
  for (let i = 0; i < MOTES; i++) {
    ctx.fillStyle = EMBER_COLORS[i % EMBER_COLORS.length];
    const size = i % 5 === 0 ? 2 : 1;
    if (clock < BURST_AT) {
      const start = noise(i) * 0.35;
      const t = Math.max(0, Math.min(1, (clock - start) / (BURST_AT - start)));
      const pull = t * t;
      const fromX = noise(i + 100) * CEREMONY_W;
      const fromY = CEREMONY_H * (0.45 + noise(i + 200) * 0.55);
      const swirl = Math.sin(t * Math.PI) * (i % 2 === 0 ? 14 : -14);
      ctx.fillRect(
        Math.round(fromX + (CX - fromX) * pull + swirl),
        Math.round(fromY + (CY - fromY) * pull),
        size,
        size,
      );
    } else {
      const age = clock - BURST_AT;
      const angle = noise(i) * Math.PI * 2;
      const speed = 26 + noise(i + 300) * 70;
      const spread = 1 - Math.exp(-2.2 * age);
      ctx.fillRect(
        Math.round(CX + (Math.cos(angle) * speed * spread) / 1.2),
        Math.round(CY + Math.sin(angle) * speed * spread - age * 9),
        size,
        size,
      );
    }
  }
}

export function drawCeremony(ctx: CanvasRenderingContext2D, clock: number): void {
  ctx.clearRect(0, 0, CEREMONY_W, CEREMONY_H);
  ctx.globalAlpha = Math.min(1, clock / 0.35);
  ctx.fillStyle = '#2b0f16';
  ctx.fillRect(0, 0, CEREMONY_W, CEREMONY_H);
  ctx.fillStyle = '#431a24';
  ctx.fillRect(0, CEREMONY_H * 0.62, CEREMONY_W, CEREMONY_H * 0.38);
  ctx.globalAlpha = 1;

  const age = clock - BURST_AT;
  if (age >= 0) drawRays(ctx, age, Math.min(1, age * 3));
  drawMotes(ctx, clock);
  // Grows while the motes arrive, then swells and settles
  const size = age < 0 ? Math.max(0, (clock / BURST_AT) * 0.7) : 1.25 + 0.5 * Math.exp(-5 * age);
  if (size > 0.1) drawCrystal(ctx, size);

  if (age >= 0 && age < 0.22) {
    ctx.fillStyle = `rgba(255,246,201,${1 - age / 0.22})`;
    ctx.fillRect(0, 0, CEREMONY_W, CEREMONY_H);
  }
}
