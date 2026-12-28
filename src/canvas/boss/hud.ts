/** Boss HP bar and countdown, drawn outside the camera shake. */
export interface BossHudView {
  hp: number;
  maxHp: number;
  regenPerSecond: number;
  timeLeft: number;
  durationSeconds: number;
}

export function formatFrenchNumber(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ',');
}

/** `delayedHpRatio` is the golden trail left behind by recent damage. */
export function drawBossHud(
  ctx: CanvasRenderingContext2D,
  width: number,
  snap: BossHudView,
  actualHpRatio: number,
  delayedHpRatio: number,
  hpBarFlash: number,
): void {
  const barW = Math.min(width - 36, 296);
  const barX = Math.floor((width - barW) / 2);
  const hpBarY = 14;
  const hpBarH = 22;

  // Carved wood outer frame + corner brass rivets
  ctx.fillStyle = hpBarFlash > 0.25 ? '#ffe79e' : '#261208';
  ctx.fillRect(barX - 4, hpBarY - 4, barW + 8, hpBarH + 8);
  ctx.fillStyle = '#633c20';
  ctx.fillRect(barX - 2, hpBarY - 2, barW + 4, hpBarH + 4);
  ctx.fillStyle = '#e8b34a';
  ctx.fillRect(barX - 3, hpBarY - 3, 2, 2);
  ctx.fillRect(barX + barW + 1, hpBarY - 3, 2, 2);
  ctx.fillRect(barX - 3, hpBarY + hpBarH + 1, 2, 2);
  ctx.fillRect(barX + barW + 1, hpBarY + hpBarH + 1, 2, 2);

  ctx.fillStyle = '#1c0c07';
  ctx.fillRect(barX, hpBarY, barW, hpBarH);

  const delayedW = Math.round(barW * Math.max(actualHpRatio, delayedHpRatio));
  if (delayedW > 0) {
    ctx.fillStyle = '#ffd257';
    ctx.fillRect(barX, hpBarY, delayedW, hpBarH);
  }

  const fillW = Math.round(barW * actualHpRatio);
  if (fillW > 0) {
    const hpGrad = ctx.createLinearGradient(barX, hpBarY, barX, hpBarY + hpBarH);
    hpGrad.addColorStop(0, '#ff6d59');
    hpGrad.addColorStop(0.5, '#e03628');
    hpGrad.addColorStop(1, '#a81c14');
    ctx.fillStyle = hpGrad;
    ctx.fillRect(barX, hpBarY, fillW, hpBarH);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(barX, hpBarY + 1, fillW, 4);
  }

  ctx.font = '900 12px "SF Pro Rounded", "Nunito", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#1f0b06';
  const hpLabel = `${formatFrenchNumber(Number(snap.hp.toFixed(1)))} / ${snap.maxHp} PV`;
  ctx.strokeText(hpLabel, barX + 8, hpBarY + hpBarH / 2 + 0.5);
  ctx.fillStyle = '#fff8eb';
  ctx.fillText(hpLabel, barX + 8, hpBarY + hpBarH / 2 + 0.5);

  ctx.textAlign = 'right';
  const regenLabel = `+${formatFrenchNumber(snap.regenPerSecond)}/s`;
  ctx.strokeText(regenLabel, barX + barW - 8, hpBarY + hpBarH / 2 + 0.5);
  ctx.fillStyle = '#8ef59b';
  ctx.fillText(regenLabel, barX + barW - 8, hpBarY + hpBarH / 2 + 0.5);

  // Sleek Brass Countdown Bar
  const tBarY = hpBarY + hpBarH + 8;
  const tBarH = 11;
  const timeRatio =
    snap.durationSeconds > 0 ? Math.max(0, Math.min(1, snap.timeLeft / snap.durationSeconds)) : 0;
  ctx.fillStyle = '#261208';
  ctx.fillRect(barX - 2, tBarY - 2, barW + 4, tBarH + 4);
  ctx.fillStyle = '#1a1008';
  ctx.fillRect(barX, tBarY, barW, tBarH);
  const tFillW = Math.round(barW * timeRatio);
  if (tFillW > 0) {
    ctx.fillStyle = snap.timeLeft < 6 ? '#ff5942' : '#f5b832';
    ctx.fillRect(barX, tBarY, tFillW, tBarH);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(barX, tBarY, tFillW, 3);
  }
  ctx.font = '900 10px "SF Pro Rounded", "Nunito", system-ui, sans-serif';
  ctx.textAlign = 'center';
  const timeLabel = `${snap.timeLeft.toFixed(1).replace('.', ',')} s`;
  ctx.strokeText(timeLabel, barX + barW / 2, tBarY + tBarH / 2 + 0.5);
  ctx.fillStyle = '#fff6db';
  ctx.fillText(timeLabel, barX + barW / 2, tBarY + tBarH / 2 + 0.5);
}
