/** Mill stations for Berries, Pumpkins and Grapes. */

const CENTER_Y = 48; // Same axis as the first stations

/** Three flames licking the bottom of a pot. */
function drawFire(ctx: CanvasRenderingContext2D, x: number, y: number, clock: number, hot: string, core: string): void {
  for (let i = -10; i <= 10; i += 5) {
    const h = 4 + Math.round((Math.sin(clock * 11 + i) + 1) * 2);
    ctx.fillStyle = hot;
    ctx.fillRect(x + i - 2, y - h, 4, h);
    ctx.fillStyle = core;
    ctx.fillRect(x + i - 1, y - Math.floor(h / 2), 2, Math.floor(h / 2));
  }
}

/** Wide copper basin on a brick hearth: violet jam, stirred by a wooden paddle. */
export function drawJamBasin(
  ctx: CanvasRenderingContext2D,
  cx: number,
  running: boolean,
  progress: number,
  clock: number,
): void {
  const cy = CENTER_Y;
  // Shelf of finished jars
  ctx.fillStyle = '#5a3318';
  ctx.fillRect(cx - 24, 20, 48, 3);
  for (let i = 0; i < 4; i++) {
    const x = cx - 21 + i * 11;
    ctx.fillStyle = '#7ce8ff';
    ctx.fillRect(x, 9, 9, 3);
    ctx.fillStyle = '#6a35a8';
    ctx.fillRect(x, 12, 9, 8);
    ctx.fillStyle = '#b98af0';
    ctx.fillRect(x + 1, 13, 2, 5);
  }

  // Brick hearth
  ctx.fillStyle = '#7a4030';
  ctx.fillRect(cx - 22, cy + 8, 44, 12);
  ctx.fillStyle = '#9c5a42';
  for (const [x, y] of [[-20, 10], [-20, 15], [13, 10], [13, 15]]) ctx.fillRect(cx + x, cy + y, 7, 3);
  ctx.fillStyle = '#241712';
  ctx.fillRect(cx - 12, cy + 11, 24, 9);
  if (running) drawFire(ctx, cx, cy + 20, clock, '#f25c19', '#ffe066');

  // Shallow flared basin with two handles
  ctx.fillStyle = '#2f1509';
  ctx.beginPath();
  ctx.moveTo(cx - 25, cy - 8);
  ctx.lineTo(cx + 25, cy - 8);
  ctx.lineTo(cx + 15, cy + 10);
  ctx.lineTo(cx - 15, cy + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c8703a';
  ctx.beginPath();
  ctx.moveTo(cx - 22, cy - 6);
  ctx.lineTo(cx + 22, cy - 6);
  ctx.lineTo(cx + 13, cy + 8);
  ctx.lineTo(cx - 13, cy + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2a868';
  ctx.fillRect(cx - 16, cy - 3, 3, 6);
  ctx.fillRect(cx - 11, cy - 3, 2, 8);
  ctx.fillStyle = '#8a4218';
  ctx.fillRect(cx - 27, cy - 10, 54, 4);
  ctx.fillRect(cx - 30, cy - 8, 4, 6);
  ctx.fillRect(cx + 26, cy - 8, 4, 6);

  // Jam, paddle and dew-blue bubbles
  const rise = running ? Math.round(progress * 3) : 0;
  const sway = running ? Math.round(Math.sin(clock * 2.4) * 9) : 8;
  ctx.fillStyle = '#b87a42';
  for (let i = 0; i < 18; i++) ctx.fillRect(cx + sway + Math.round(i * 0.4), cy - 10 - i, 3, 1);
  ctx.fillStyle = running ? '#7a3fc4' : '#3c2358';
  ctx.fillRect(cx - 22, cy - 11 - rise, 44, 2 + rise);
  if (running) {
    ctx.fillStyle = '#b98af0';
    ctx.fillRect(cx - 18, cy - 11 - rise, 14, 1);
    for (let i = 0; i < 5; i++) {
      const ph = (clock * 1.3 + i * 0.21) % 1;
      ctx.fillStyle = i % 2 === 0 ? '#c89bff' : '#7ce8ff';
      ctx.fillRect(cx - 17 + i * 8, Math.round(cy - 12 - rise - ph * 9), 2, 2);
    }
  }
}

/** Black iron pot with a lantern face, lit by green fire. */
export function drawHauntedPot(
  ctx: CanvasRenderingContext2D,
  cx: number,
  running: boolean,
  progress: number,
  clock: number,
): void {
  const cy = CENTER_Y - 4; // Leaves room for the flames
  // Hook and handle
  ctx.fillStyle = '#1f1712';
  ctx.fillRect(cx - 1, 0, 2, 14);
  ctx.fillRect(cx - 14, 13, 28, 2);
  ctx.fillRect(cx - 15, 14, 2, cy - 32);
  ctx.fillRect(cx + 13, 14, 2, cy - 32);

  ctx.fillStyle = '#5a3318';
  ctx.fillRect(cx - 15, cy + 21, 30, 3);
  if (running) drawFire(ctx, cx, cy + 23, clock, '#4fa82a', '#d8ff7a');

  // Round belly on three feet
  ctx.fillStyle = '#17131c';
  ctx.fillRect(cx - 14, cy + 8, 3, 15);
  ctx.fillRect(cx + 11, cy + 8, 3, 15);
  ctx.beginPath();
  ctx.arc(cx, cy - 1, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a3346';
  ctx.beginPath();
  ctx.arc(cx, cy - 1, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d5470';
  ctx.fillRect(cx - 14, cy - 8, 3, 9);
  ctx.fillRect(cx - 12, cy - 11, 3, 4);

  // Carved face, blinking now and then
  const face = running ? (Math.sin(clock * 9) > -0.4 ? '#ffc04a' : '#ff9a2e') : '#1f1a28';
  const blink = running && clock % 3.4 < 0.16;
  ctx.fillStyle = face;
  for (const x of [-11, 5]) {
    if (blink) {
      ctx.fillRect(cx + x, cy - 1, 6, 1);
      continue;
    }
    ctx.fillRect(cx + x, cy - 1, 6, 2);
    ctx.fillRect(cx + x + 1, cy - 3, 4, 2);
    ctx.fillRect(cx + x + 2, cy - 5, 2, 2);
  }
  ctx.fillRect(cx - 10, cy + 5, 20, 3);
  ctx.fillRect(cx - 7, cy + 8, 14, 2);
  ctx.fillStyle = '#3a3346';
  ctx.fillRect(cx - 5, cy + 5, 3, 2);
  ctx.fillRect(cx + 3, cy + 5, 3, 2);
  ctx.fillRect(cx - 1, cy + 8, 3, 2);

  // Rim and pumpkin soup
  const rise = running ? Math.round(progress * 3) : 0;
  ctx.fillStyle = running ? '#f08a24' : '#5e3a18';
  ctx.fillRect(cx - 14, cy - 20 - rise, 28, 3 + rise);
  ctx.fillStyle = '#17131c';
  ctx.fillRect(cx - 18, cy - 18, 36, 4);
  ctx.fillStyle = '#5d5470';
  ctx.fillRect(cx - 17, cy - 18, 34, 1);
  if (running) {
    ctx.fillStyle = '#ffd08a';
    ctx.fillRect(cx - 10, cy - 20 - rise, 8, 1);
    // Little ghosts of steam
    for (let i = 0; i < 2; i++) {
      const ph = (clock * 0.45 + i * 0.5) % 1;
      const gx = Math.round(cx - 9 + i * 14 + Math.sin(clock * 3 + i * 2) * 2);
      const gy = Math.round(cy - 25 - ph * 14);
      ctx.globalAlpha = Math.min(1, 1.6 * (1 - ph));
      ctx.fillStyle = '#e9ffe0';
      ctx.fillRect(gx + 1, gy, 4, 1);
      ctx.fillRect(gx, gy + 1, 6, 4);
      ctx.fillRect(gx, gy + 5, 2, 1);
      ctx.fillRect(gx + 4, gy + 5, 2, 1);
      ctx.fillStyle = '#2a3a28';
      ctx.fillRect(gx + 1, gy + 2, 1, 2);
      ctx.fillRect(gx + 4, gy + 2, 1, 2);
      ctx.globalAlpha = 1;
    }
  }
}

/** Glass and silver still under a crescent moon, dripping into a flask. */
export function drawMoonStill(
  ctx: CanvasRenderingContext2D,
  cx: number,
  running: boolean,
  progress: number,
  clock: number,
): void {
  const cy = CENTER_Y;
  const bx = cx - 13; // Boiler on the left, flask on the right
  const fx = cx + 21;

  // Crescent moon in a round window
  ctx.fillStyle = '#1f120b';
  ctx.beginPath();
  ctx.arc(cx + 18, 15, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d2a5c';
  ctx.beginPath();
  ctx.arc(cx + 18, 15, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = running ? '#fff6c2' : '#9aa3c9';
  ctx.beginPath();
  ctx.arc(cx + 18, 15, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d2a5c';
  ctx.beginPath();
  ctx.arc(cx + 21, 13, 5, 0, Math.PI * 2);
  ctx.fill();

  // Stand and blue burner
  ctx.fillStyle = '#4a4458';
  ctx.fillRect(bx - 15, cy + 13, 30, 2);
  ctx.fillRect(bx - 14, cy + 15, 2, 5);
  ctx.fillRect(bx + 12, cy + 15, 2, 5);
  ctx.fillStyle = '#8a7f73';
  ctx.fillRect(bx - 4, cy + 18, 8, 2);
  if (running) {
    const h = 4 + Math.round(Math.sin(clock * 12) + 0.5);
    ctx.fillStyle = '#4f8bff';
    ctx.fillRect(bx - 3, cy + 18 - h, 6, h);
    ctx.fillStyle = '#d6e6ff';
    ctx.fillRect(bx - 1, cy + 17 - h, 2, h);
  }

  // Swan neck running down to the flask
  ctx.strokeStyle = '#232a4a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(bx, cy - 12);
  ctx.quadraticCurveTo(bx + 1, cy - 25, bx + 13, cy - 21);
  ctx.lineTo(fx, cy - 5);
  ctx.stroke();
  ctx.strokeStyle = '#c3cee6';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Round silver boiler with a glass window
  ctx.fillStyle = '#232a4a';
  ctx.beginPath();
  ctx.arc(bx, cy, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(bx - 6, cy - 18, 12, 6);
  ctx.fillStyle = '#8e9cc4';
  ctx.beginPath();
  ctx.arc(bx, cy, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(bx - 4, cy - 17, 8, 6);
  ctx.fillStyle = '#e4ecff';
  ctx.fillRect(bx - 9, cy - 7, 3, 7);
  ctx.fillRect(bx - 7, cy - 10, 4, 3);
  ctx.fillStyle = '#d9a03a';
  ctx.fillRect(bx - 7, cy - 13, 14, 2);
  ctx.fillStyle = '#232a4a';
  ctx.fillRect(bx - 4, cy - 4, 12, 11);
  ctx.fillStyle = running ? '#6d8cf0' : '#34406e';
  ctx.fillRect(bx - 3, cy, 10, 6);
  if (running) {
    for (let i = 0; i < 3; i++) {
      const ph = (clock * 1.5 + i * 0.33) % 1;
      ctx.fillStyle = '#dfe7ff';
      ctx.fillRect(bx - 2 + i * 3, Math.round(cy + 4 - ph * 6), 2, 2);
    }
  }

  // Flask filling with moonlight, one drop at a time
  ctx.fillStyle = '#232a4a';
  ctx.fillRect(fx - 4, cy - 1, 8, 7);
  ctx.fillRect(fx - 9, cy + 5, 18, 15);
  ctx.fillStyle = '#b9c8ee';
  ctx.fillRect(fx - 2, cy, 4, 6);
  ctx.fillRect(fx - 7, cy + 7, 14, 11);
  const level = running ? 2 + Math.round(progress * 8) : 2;
  ctx.fillStyle = running ? '#fff0a8' : '#7d83a8';
  ctx.fillRect(fx - 7, cy + 18 - level, 14, level);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(fx - 6, cy + 8, 1, 7);
  if (running) {
    const ph = (clock * 1.2) % 1;
    ctx.fillStyle = '#fff6c2';
    ctx.fillRect(fx - 1, Math.round(cy - 2 + ph * (18 - level)), 2, 3);
  }
}
