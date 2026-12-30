/** Boss HP bar, countdown and Rupture gauge, drawn outside the camera shake. */
import type { BossFight } from '../../engine/bossFight';
import { BOSS_FIGHT_SECONDS } from '../../engine/config';
import { RUPTURE_SECONDS } from '../../engine/config/bossFights';
import { formatDecimal, formatNumber } from '../../engine/format';

const FONT = '"SF Pro Rounded", "Nunito", system-ui, sans-serif';
const LOW_TIME_SECONDS = 6;

function outlinedText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string): void {
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/** `delayedHpRatio` is the golden trail left behind by recent damage. */
export function drawBossHud(
  ctx: CanvasRenderingContext2D,
  width: number,
  fight: BossFight,
  delayedHpRatio: number,
  hpBarFlash: number,
  elapsed: number,
): void {
  const hpRatio = Math.max(0, Math.min(1, fight.hp / fight.maxHp));
  const barW = Math.min(width - 36, 296);
  const barX = Math.floor((width - barW) / 2);
  const hpY = 14;
  const hpH = 22;

  // Carved wood frame with brass rivets
  ctx.fillStyle = hpBarFlash > 0.25 ? '#ffe79e' : '#261208';
  ctx.fillRect(barX - 4, hpY - 4, barW + 8, hpH + 8);
  ctx.fillStyle = '#633c20';
  ctx.fillRect(barX - 2, hpY - 2, barW + 4, hpH + 4);
  ctx.fillStyle = '#e8b34a';
  for (const rx of [barX - 3, barX + barW + 1]) {
    ctx.fillRect(rx, hpY - 3, 2, 2);
    ctx.fillRect(rx, hpY + hpH + 1, 2, 2);
  }
  ctx.fillStyle = '#1c0c07';
  ctx.fillRect(barX, hpY, barW, hpH);
  ctx.fillStyle = '#ffd257';
  ctx.fillRect(barX, hpY, Math.round(barW * Math.max(hpRatio, delayedHpRatio)), hpH);
  const fillW = Math.round(barW * hpRatio);
  if (fillW > 0) {
    const gradient = ctx.createLinearGradient(barX, hpY, barX, hpY + hpH);
    gradient.addColorStop(0, '#ff6d59');
    gradient.addColorStop(0.5, '#e03628');
    gradient.addColorStop(1, '#a81c14');
    ctx.fillStyle = gradient;
    ctx.fillRect(barX, hpY, fillW, hpH);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(barX, hpY + 1, fillW, 4);
  }
  // Notches where the boss changes its ways
  fight.phases.slice(fight.phaseIndex + 1).forEach(({ below }) => {
    const x = Math.round(barX + barW * below);
    ctx.fillStyle = '#1c0c07';
    ctx.fillRect(x - 2, hpY, 4, hpH);
    ctx.fillStyle = '#ffd257';
    ctx.fillRect(x - 1, hpY, 2, hpH);
  });

  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#1f0b06';
  ctx.font = `900 12px ${FONT}`;
  ctx.textAlign = 'left';
  outlinedText(ctx, `${formatNumber(Math.ceil(fight.hp))} PV`, barX + 8, hpY + hpH / 2 + 0.5, '#fff8eb');
  ctx.textAlign = 'right';
  const regen = `+${formatDecimal(fight.regenPerSecond, 1)}/s`;
  outlinedText(ctx, regen, barX + barW - 8, hpY + hpH / 2 + 0.5, '#8ef59b');

  // Brass countdown bar
  const timeY = hpY + hpH + 8;
  const timeH = 11;
  ctx.fillStyle = '#261208';
  ctx.fillRect(barX - 2, timeY - 2, barW + 4, timeH + 4);
  ctx.fillStyle = '#1a1008';
  ctx.fillRect(barX, timeY, barW, timeH);
  const timeW = Math.round((barW * fight.timeLeft) / BOSS_FIGHT_SECONDS);
  ctx.fillStyle = fight.timeLeft < LOW_TIME_SECONDS ? '#ff5942' : '#f5b832';
  ctx.fillRect(barX, timeY, timeW, timeH);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(barX, timeY, timeW, 3);
  ctx.font = `900 10px ${FONT}`;
  ctx.textAlign = 'center';
  const time = `${fight.timeLeft.toFixed(1).replace('.', ',')} s`;
  outlinedText(ctx, time, barX + barW / 2, timeY + timeH / 2 + 0.5, '#fff6db');

  drawRuptureGauge(ctx, fight, barX, timeY + timeH + 7, barW, elapsed);
}

/** One segment per hit on a weak point; once full, it empties with the daze. */
function drawRuptureGauge(
  ctx: CanvasRenderingContext2D,
  fight: BossFight,
  x: number,
  y: number,
  w: number,
  elapsed: number,
): void {
  const h = 9;
  ctx.fillStyle = '#261208';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  if (fight.dazedLeft > 0) {
    ctx.fillStyle = Math.floor(elapsed * 10) % 2 ? '#fffbe0' : '#ffd84d';
    ctx.fillRect(x, y, Math.round((w * fight.dazedLeft) / RUPTURE_SECONDS), h);
    return;
  }
  const step = w / fight.gaugeMax;
  for (let i = 0; i < fight.gaugeMax; i++) {
    const from = Math.round(x + i * step);
    const segment = Math.round(x + (i + 1) * step) - from - 1;
    const lit = i < fight.gauge;
    ctx.fillStyle = lit ? '#52d8f5' : '#2d2140';
    ctx.fillRect(from, y, segment, h);
    if (!lit) continue;
    ctx.fillStyle = '#d8fbff';
    ctx.fillRect(from, y, segment, 3);
  }
}
