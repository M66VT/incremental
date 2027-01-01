/** Mill stations for Mushrooms and Lotus. */

const CENTER_Y = 48; // Same axis as the first stations

/** Wide iron pan on a coil, lit by sparks jumping between two rods. */
export function drawLightningPan(
  ctx: CanvasRenderingContext2D,
  cx: number,
  running: boolean,
  progress: number,
  clock: number,
): void {
  const cy = CENTER_Y;
  // Two copper rods with a glass ball each
  for (const side of [-1, 1]) {
    const x = cx + side * 22;
    ctx.fillStyle = '#8a4218';
    ctx.fillRect(x - 2, 20, 4, 48);
    ctx.fillStyle = '#c8703a';
    ctx.fillRect(x - 1, 20, 1, 48);
    ctx.fillStyle = '#1d2340';
    ctx.fillRect(x - 5, 9, 10, 11);
    ctx.fillStyle = running ? '#8cf0ff' : '#4a5a78';
    ctx.fillRect(x - 4, 10, 8, 9);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 3, 11, 2, 3);
  }
  if (running) {
    // A new zigzag every tenth of a second
    const seed = Math.floor(clock * 10);
    ctx.fillStyle = seed % 2 === 0 ? '#ffe46b' : '#d8f8ff';
    let y = 14;
    for (let i = 0; i < 8; i++) {
      const next = 14 + Math.round(Math.sin(seed * 2.3 + i * 1.9) * 5);
      ctx.fillRect(cx - 17 + i * 4, Math.min(y, next), 2, Math.abs(next - y) + 2);
      ctx.fillRect(cx - 17 + i * 4, next, 5, 2);
      y = next;
    }
  }

  // Stone stove with a glowing coil
  ctx.fillStyle = '#3c3a48';
  ctx.fillRect(cx - 17, cy + 6, 34, 14);
  ctx.fillStyle = '#5a5768';
  ctx.fillRect(cx - 17, cy + 6, 34, 3);
  ctx.fillStyle = running ? '#36b2e6' : '#262430';
  for (const x of [-11, -4, 3, 10]) ctx.fillRect(cx + x - 2, cy + 12, 4, 4);

  // Pan, mushrooms tossed now and then
  ctx.fillStyle = '#17131c';
  ctx.fillRect(cx - 18, cy - 2, 36, 8);
  ctx.fillRect(cx + 16, cy - 1, 12, 3);
  ctx.fillStyle = '#4a5266';
  ctx.fillRect(cx - 16, cy - 1, 32, 5);
  ctx.fillStyle = '#c98a3c';
  const rise = running ? Math.round(progress * 2) : 0;
  ctx.fillRect(cx - 15, cy - 3 - rise, 30, 2 + rise);
  for (let i = 0; i < 4; i++) {
    const hop = running ? Math.max(0, Math.sin(clock * 4 + i * 1.7)) * 9 : 0;
    const x = cx - 13 + i * 7;
    const y = Math.round(cy - 7 - rise - hop);
    ctx.fillStyle = '#fff0d6';
    ctx.fillRect(x + 1, y + 2, 2, 3);
    ctx.fillStyle = '#2f9fb3';
    ctx.fillRect(x - 1, y, 6, 2);
    ctx.fillStyle = '#8cf0ff';
    ctx.fillRect(x, y, 2, 1);
  }
}

/** Pink porcelain teapot pouring into a cup, with stars for steam. */
export function drawStarTeapot(
  ctx: CanvasRenderingContext2D,
  cx: number,
  running: boolean,
  progress: number,
  clock: number,
): void {
  const cy = CENTER_Y;
  const px = cx - 6; // Pot on the left, cup on the right
  // Carved table
  ctx.fillStyle = '#5a3318';
  ctx.fillRect(cx - 27, cy + 13, 54, 4);
  ctx.fillRect(cx - 22, cy + 17, 4, 3);
  ctx.fillRect(cx + 18, cy + 17, 4, 3);

  // Handle, spout, then the round belly
  ctx.strokeStyle = '#4a1230';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(px - 14, cy, 7, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#4a1230';
  for (let i = 0; i < 9; i++) ctx.fillRect(px + 12 + i, cy + 3 - i * 2, 5, 5);
  ctx.beginPath();
  ctx.arc(px, cy, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f39abd';
  for (let i = 0; i < 9; i++) ctx.fillRect(px + 12 + i, cy + 4 - i * 2, 3, 3);
  ctx.beginPath();
  ctx.arc(px, cy, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd6e6';
  ctx.fillRect(px - 9, cy - 7, 3, 8);
  ctx.fillRect(px - 7, cy - 10, 4, 3);
  // Golden star on the belly, lid on top
  ctx.fillStyle = running && Math.sin(clock * 5) > 0 ? '#fff6c2' : '#ffd763';
  ctx.fillRect(px - 1, cy - 4, 3, 9);
  ctx.fillRect(px - 4, cy - 1, 9, 3);
  ctx.fillStyle = '#4a1230';
  ctx.fillRect(px - 10, cy - 17, 20, 4);
  ctx.fillRect(px - 3, cy - 22, 6, 5);
  ctx.fillStyle = '#ffd763';
  ctx.fillRect(px - 2, cy - 21, 4, 3);

  // Cup filling up, drop after drop
  const ux = cx + 20;
  ctx.fillStyle = '#4a1230';
  ctx.fillRect(ux - 8, cy + 1, 16, 12);
  ctx.fillStyle = '#ffc4da';
  ctx.fillRect(ux - 7, cy + 2, 14, 10);
  const level = running ? 1 + Math.round(progress * 7) : 1;
  ctx.fillStyle = running ? '#9ad8a0' : '#7d9a80';
  ctx.fillRect(ux - 5, cy + 11 - level, 10, level);
  if (!running) return;
  const drop = (clock * 1.4) % 1;
  ctx.fillStyle = '#c8f5cc';
  ctx.fillRect(ux - 1, Math.round(cy - 11 + drop * (20 - level)), 2, 3);
  for (let i = 0; i < 3; i++) {
    const ph = (clock * 0.5 + i * 0.33) % 1;
    const x = Math.round(px - 10 + i * 10 + Math.sin(clock * 2 + i) * 3);
    const y = Math.round(cy - 24 - ph * 18);
    ctx.globalAlpha = 1 - ph;
    ctx.fillStyle = i % 2 === 0 ? '#fff6c2' : '#ffc4da';
    ctx.fillRect(x, y - 2, 1, 5);
    ctx.fillRect(x - 2, y, 5, 1);
    ctx.globalAlpha = 1;
  }
}
