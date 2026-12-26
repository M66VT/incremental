// Ambient weather effects, 4-season calendar particles, and celestial fireflies.

import { getActiveCalendarSeason } from '../../engine/simulation';
import type { GameState, SeasonId, WeatherId } from '../../engine/types';
import type { FarmLayout } from './types';

export function renderAtmosphere(
  ctx: CanvasRenderingContext2D,
  layout: FarmLayout,
  state: GameState,
  weather: WeatherId,
  seasonId: SeasonId,
  eternalSap: boolean,
  elapsed: number,
  reduced: boolean,
): void {
  if (reduced) return;

  const { width, height } = layout;

  if (weather === 'sunny' && seasonId !== 'starlight' && seasonId !== 'twilight') {
    // Warm diagonal sunbeams streaming from top-left
    ctx.save();
    ctx.fillStyle = 'rgba(255, 244, 196, 0.075)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(width * 0.45, 0);
    ctx.lineTo(width * 0.85, height);
    ctx.lineTo(width * 0.25, height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (weather === 'drizzle') {
    // Gentle ambient drizzle streaks
    ctx.fillStyle = 'rgba(195, 232, 255, 0.35)';
    for (let i = 0; i < 16; i++) {
      const rx = (i * 47 + elapsed * 90) % width;
      const ry = (i * 61 + elapsed * 260) % height;
      ctx.fillRect(Math.floor(rx), Math.floor(ry), 1.5, 8);
    }
  } else if (weather === 'golden_breeze') {
    // Drifting golden pollen motes
    ctx.fillStyle = 'rgba(255, 232, 130, 0.65)';
    for (let i = 0; i < 12; i++) {
      const px = (i * 63 + elapsed * 22) % width;
      const py = (((i * 53 + Math.sin(elapsed * 1.5 + i) * 18) % height) + height) % height;
      ctx.fillRect(Math.floor(px), Math.floor(py), 3, 3);
    }
  }

  // Active 4-Season Calendar atmospheric particles (once Ascension 1+ unlocked)
  const calSeason = getActiveCalendarSeason(state.allRun);
  if (calSeason === 'spring') {
    for (let i = 0; i < 12; i++) {
      const px = (i * 59 + elapsed * 18 + Math.sin(elapsed * 1.8 + i) * 14) % width;
      const py = (i * 47 + elapsed * 22) % height;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 206, 224, 0.8)' : 'rgba(255, 250, 240, 0.8)';
      ctx.fillRect(Math.floor((px + width) % width), Math.floor(py), 3, 2);
    }
  } else if (calSeason === 'summer') {
    ctx.fillStyle = 'rgba(255, 232, 120, 0.55)';
    for (let i = 0; i < 10; i++) {
      const px = (i * 71 + elapsed * 14) % width;
      const py = (((i * 53 + Math.sin(elapsed * 2 + i) * 16) % height) + height) % height;
      ctx.fillRect(Math.floor(px), Math.floor(py), 3, 3);
    }
  } else if (calSeason === 'autumn') {
    for (let i = 0; i < 14; i++) {
      const px = (i * 61 + elapsed * 26 + Math.sin(elapsed * 2.2 + i) * 18) % width;
      const py = (i * 43 + elapsed * 28) % height;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(232, 118, 46, 0.85)' : 'rgba(245, 184, 62, 0.85)';
      ctx.fillRect(Math.floor((px + width) % width), Math.floor(py), 4, 3);
    }
  } else if (calSeason === 'winter') {
    ctx.fillStyle = 'rgba(205, 242, 255, 0.08)';
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 22; i++) {
      const px = (i * 53 + Math.sin(elapsed * 1.4 + i) * 16) % width;
      const py = (i * 41 + elapsed * (24 + (i % 3) * 8)) % height;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 255, 255, 0.9)' : 'rgba(194, 240, 255, 0.75)';
      ctx.fillRect(
        Math.floor((px + width) % width),
        Math.floor(py),
        i % 4 === 0 ? 3 : 2,
        i % 4 === 0 ? 3 : 2,
      );
    }
  }

  // Drifting autumn leaves or celestial fireflies
  if (
    state.allRun.year >= 2 ||
    eternalSap ||
    seasonId === 'starlight' ||
    seasonId === 'twilight'
  ) {
    ctx.fillStyle = seasonId === 'starlight' || eternalSap ? '#baf2ff' : '#fff2b2';
    for (let i = 0; i < 7; i++) {
      const fxP = width * 0.12 + (Math.sin(elapsed * 0.7 + i * 2.1) + 1) * 0.38 * width;
      const fyP = height * 0.15 + (Math.cos(elapsed * 0.55 + i * 1.7) + 1) * 0.38 * height;
      ctx.fillRect(Math.floor(fxP), Math.floor(fyP), 3, 3);
    }
  }
}
