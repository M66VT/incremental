// Scenic sky, hills, village, meadow, footpath, and fenced courtyard renderer
// with offscreen canvas caching for static terrain and fence geometry.

import type { SeasonId, WeatherId } from '../../engine/types';
import { drawHillLayer } from './drawPrimitives';
import type { BiomeVisualTheme, FarmLayout } from './types';

type FenceVariant = 'normal' | 'abundant' | 'sanctuary';

export class FarmBackdrop {
  private terrainCanvas: HTMLCanvasElement | null = null;
  private terrainKey = '';
  private fenceCanvas: HTMLCanvasElement | null = null;
  private fenceKey = '';
  private fenceOriginX = 0;
  private fenceOriginY = 0;

  public renderSkyAndTerrain(
    ctx: CanvasRenderingContext2D,
    layout: FarmLayout,
    seasonId: SeasonId,
    theme: BiomeVisualTheme,
    weather: WeatherId,
    elapsed: number,
    reduced: boolean,
  ): void {
    const { width, height, horizonH, gridX, gridY, gridTotal } = layout;

    // 1. Scenic Sky + Warm Sun / Crescent Moon + Clouds + Birds (dynamic per frame)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonH);
    skyGrad.addColorStop(0, theme.skyTop);
    skyGrad.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, horizonH + 8);

    if (seasonId === 'starlight' || seasonId === 'twilight') {
      // Twinkling stars in sky + luminous crescent moon
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 67 + 19) % Math.max(1, Math.floor(width - 12))) + 6;
        const sy = ((i * 23 + 7) % Math.max(1, Math.floor(horizonH * 0.65))) + 4;
        const tw = reduced ? 0.8 : 0.35 + 0.65 * Math.abs(Math.sin(elapsed * 2.2 + i * 1.5));
        ctx.fillStyle =
          i % 5 === 0 ? `rgba(255, 232, 168, ${tw})` : `rgba(226, 245, 255, ${tw})`;
        ctx.fillRect(sx, sy, i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2);
      }
      const mx = Math.floor(width * 0.52);
      const my = 20;
      const moonHalo = ctx.createRadialGradient(mx, my, 4, mx, my, 26);
      moonHalo.addColorStop(0, theme.sunGlow);
      moonHalo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = moonHalo;
      ctx.beginPath();
      ctx.arc(mx, my, 26, 0, Math.PI * 2);
      ctx.fill();
      if (seasonId === 'starlight') {
        ctx.fillStyle = theme.sunColor;
        ctx.beginPath();
        ctx.arc(mx, my, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = theme.skyTop;
        ctx.beginPath();
        ctx.arc(mx + 4, my - 2, 8.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Warm amber-gold horizon sun with gentle breathing halo
      const sunX = Math.floor(width * 0.54);
      const sunY = Math.max(16, Math.floor(horizonH * 0.36));
      const pulse = reduced ? 0 : Math.sin(elapsed * 1.4) * 2.5;
      const sunHalo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 34 + pulse);
      sunHalo.addColorStop(0, theme.sunGlow);
      sunHalo.addColorStop(1, 'rgba(255, 230, 160, 0)');
      ctx.fillStyle = sunHalo;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 34 + pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = theme.sunColor;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 9, 0, Math.PI * 2);
      ctx.fill();

      // Soft pixel-art clouds + tiny distant birds gliding lazily across the sky
      const cloudSpeed = reduced ? 0 : 7;
      for (let c = 0; c < 3; c++) {
        const cw = 36 + (c % 2) * 14;
        const cx = ((c * 145 + elapsed * (cloudSpeed + c * 1.5)) % (width + 90)) - 45;
        const cy = 12 + (c % 3) * 12;
        ctx.fillStyle =
          weather === 'drizzle' ? 'rgba(215, 228, 235, 0.7)' : 'rgba(255, 248, 232, 0.72)';
        ctx.fillRect(Math.floor(cx), cy + 4, cw, 7);
        ctx.fillRect(Math.floor(cx) + 6, cy, cw - 14, 6);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.fillRect(Math.floor(cx) + 8, cy + 1, cw - 20, 3);
      }
      if (!reduced) {
        const birdX = ((elapsed * 22) % (width + 140)) - 70;
        const birdY = 20 + Math.sin(elapsed * 1.4) * 5;
        const flap = Math.sin(elapsed * 9) > 0 ? -1 : 1;
        ctx.fillStyle = 'rgba(58, 38, 24, 0.55)';
        ctx.fillRect(Math.floor(birdX), Math.floor(birdY), 2, 2);
        ctx.fillRect(Math.floor(birdX - 3), Math.floor(birdY + flap), 3, 1);
        ctx.fillRect(Math.floor(birdX + 2), Math.floor(birdY + flap), 3, 1);
      }
    }

    // 2. Cached Static Terrain Layer (mountains, hills, village, mist, meadow, footpath)
    const cachedTerrain = this.getStaticTerrainCanvas(layout, seasonId, theme);
    if (cachedTerrain) {
      ctx.drawImage(cachedTerrain, 0, 0);
    } else {
      this.drawStaticTerrain(ctx, layout, theme);
    }

    // 3. Gentle swaying grass blades & wildflowers outside the plot (dynamic sway)
    const swayAmt = reduced ? 0 : Math.sin(elapsed * 2.4) * 1.4;
    for (let i = 0; i < 24; i++) {
      const gx = ((i * 71 + 13) % Math.max(1, Math.floor(width - 14))) + 6;
      const gy =
        horizonH + 6 + ((i * 43 + 19) % Math.max(1, Math.floor(height - horizonH - 20)));
      if (
        gx > gridX - 18 &&
        gx < gridX + gridTotal + 18 &&
        gy > gridY - 18 &&
        gy < gridY + gridTotal + 18
      ) {
        continue;
      }
      ctx.fillStyle = theme.grassBlade;
      ctx.fillRect(Math.floor(gx + swayAmt * 0.5), gy, 2, 5);
      ctx.fillRect(Math.floor(gx + 3 + swayAmt * 0.4), gy + 1, 2, 4);

      if (i % 3 === 0) {
        const col = theme.flowerColors[i % theme.flowerColors.length];
        ctx.fillStyle = col;
        ctx.fillRect(Math.floor(gx + 1 + swayAmt * 0.5), gy - 2, 3, 3);
        ctx.fillStyle = '#f5c23b';
        ctx.fillRect(Math.floor(gx + 2 + swayAmt * 0.5), gy - 1, 1, 1);
      }
    }
  }

  public renderFenceCourtyard(
    ctx: CanvasRenderingContext2D,
    layout: FarmLayout,
    seasonId: SeasonId,
    theme: BiomeVisualTheme,
    isSanctuary: boolean,
    abundant: boolean,
    isRadiantSeason: boolean,
    elapsed: number,
    reduced: boolean,
  ): void {
    const variant: FenceVariant = isSanctuary
      ? 'sanctuary'
      : abundant
        ? 'abundant'
        : 'normal';

    // Cached static courtyard floor, fence rails, posts, and garden gate
    const cachedFence = this.getStaticFenceCanvas(layout, seasonId, theme, variant);
    if (cachedFence) {
      ctx.drawImage(cachedFence, this.fenceOriginX, this.fenceOriginY);
    } else {
      this.drawStaticFence(ctx, layout, theme, variant, 0, 0);
    }

    // Animated copper-amber lanterns atop the 4 corner posts
    const { x: fx, y: fy, w: fw, h: fh } = layout.fenceRect;
    const cornerPosts: [number, number][] = [
      [fx, fy],
      [fx + fw, fy],
      [fx, fy + fh],
      [fx + fw, fy + fh],
    ];
    for (const [px, py] of cornerPosts) {
      const lanternPulse = reduced ? 1 : 0.85 + 0.15 * Math.sin(elapsed * 3.4 + px * 0.1);
      const lanternBoost = isSanctuary || abundant || isRadiantSeason ? 1.35 : 1;
      const glowR = 13 * lanternPulse * lanternBoost;
      const lGrad = ctx.createRadialGradient(px, py - 5, 1, px, py - 5, glowR);
      lGrad.addColorStop(
        0,
        isSanctuary ? 'rgba(130, 240, 255, 0.85)' : theme.lanternGlow,
      );
      lGrad.addColorStop(1, 'rgba(255, 200, 80, 0)');
      ctx.fillStyle = lGrad;
      ctx.beginPath();
      ctx.arc(px, py - 5, glowR, 0, Math.PI * 2);
      ctx.fill();
      // Tiny copper-capped pixel lantern sitting atop the corner post
      ctx.fillStyle = '#2a170f';
      ctx.fillRect(px - 3, py - 9, 7, 6);
      ctx.fillStyle = isSanctuary ? '#9cf5ff' : '#ffd866';
      ctx.fillRect(px - 2, py - 8, 5, 4);
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(px - 1, py - 7, 2, 2);
      ctx.fillStyle = '#b85c28'; // hammered copper cap
      ctx.fillRect(px - 3, py - 10, 7, 2);
    }
  }

  private getStaticTerrainCanvas(
    layout: FarmLayout,
    seasonId: SeasonId,
    theme: BiomeVisualTheme,
  ): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;
    const w = Math.ceil(layout.width);
    const h = Math.ceil(layout.height);
    const key = `${w}x${h}:${seasonId}`;
    if (this.terrainCanvas && this.terrainKey === key) {
      return this.terrainCanvas;
    }

    const canvas = this.terrainCanvas ?? document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const offCtx = canvas.getContext('2d');
    if (!offCtx) return null;
    offCtx.imageSmoothingEnabled = false;
    offCtx.clearRect(0, 0, w, h);
    this.drawStaticTerrain(offCtx, layout, theme);

    this.terrainCanvas = canvas;
    this.terrainKey = key;
    return canvas;
  }

  private drawStaticTerrain(
    ctx: CanvasRenderingContext2D,
    layout: FarmLayout,
    theme: BiomeVisualTheme,
  ): void {
    const { width, height, horizonH, gridY, pathCx } = layout;

    // Distant misty mountain range
    drawHillLayer(
      ctx,
      width,
      horizonH,
      10,
      18,
      theme.mountain,
      (x) => horizonH - 26 - Math.abs(Math.sin(x * 0.013 + 0.4)) * 14 - Math.cos(x * 0.007) * 4,
    );

    // Far rolling hills
    drawHillLayer(
      ctx,
      width,
      horizonH,
      10,
      16,
      theme.hillFar,
      (x) => horizonH - 18 - Math.sin(x * 0.018 + 0.6) * 9 - Math.cos(x * 0.008) * 5,
    );

    // Silhouetted distant village hamlet & tiny warm amber belfry tucked on the far ridge
    const vX = Math.floor(width * 0.44);
    const vY = horizonH - 22;
    ctx.fillStyle = theme.mountain;
    ctx.fillRect(vX - 10, vY + 3, 7, 7);
    ctx.fillRect(vX - 11, vY + 1, 9, 2);
    ctx.fillRect(vX, vY - 2, 5, 12); // belfry tower
    ctx.fillRect(vX + 1, vY - 5, 3, 3);
    ctx.fillRect(vX + 8, vY + 4, 8, 6);
    ctx.fillRect(vX + 7, vY + 2, 10, 2);
    // Tiny warm glowing hamlet windows
    ctx.fillStyle = '#ffe38f';
    ctx.fillRect(vX - 7, vY + 5, 2, 2);
    ctx.fillRect(vX + 2, vY + 1, 1, 2);
    ctx.fillRect(vX + 11, vY + 6, 2, 2);

    // Near rolling hills
    drawHillLayer(
      ctx,
      width,
      horizonH,
      16,
      16,
      theme.hillNear,
      (x) => horizonH - 9 - Math.sin(x * 0.024 + 2.4) * 6,
    );

    // Soft golden atmospheric mist separating hills from meadow
    ctx.fillStyle = theme.mistColor;
    ctx.fillRect(0, horizonH - 5, width, 9);

    // Lush organic meadow base
    ctx.fillStyle = theme.meadowA;
    ctx.fillRect(0, horizonH, width, height - horizonH);

    // Organic soft grass patches
    ctx.fillStyle = theme.meadowB;
    for (let i = 0; i < 18; i++) {
      const px = (i * 83 + 17) % Math.max(1, Math.floor(width - 24));
      const py =
        horizonH + 8 + ((i * 59 + 11) % Math.max(1, Math.floor(height - horizonH - 20)));
      const pw = 24 + (i % 3) * 14;
      const ph = 10 + (i % 2) * 8;
      ctx.fillRect(px, py, pw, ph);
    }

    // Warm dirt footpath leading from the hills down to the wooden gate
    ctx.fillStyle = theme.pathEdge;
    ctx.fillRect(pathCx - 20, horizonH - 4, 40, gridY - horizonH + 2);
    ctx.fillStyle = theme.pathMain;
    ctx.fillRect(pathCx - 16, horizonH - 4, 32, gridY - horizonH + 2);
    // Stepping stones along the path
    ctx.fillStyle = 'rgba(255,248,230,0.35)';
    ctx.fillRect(pathCx - 10, horizonH + 6, 8, 5);
    ctx.fillRect(pathCx + 4, horizonH + 16, 9, 5);
    ctx.fillRect(pathCx - 6, horizonH + 28, 10, 5);
  }

  private getStaticFenceCanvas(
    layout: FarmLayout,
    seasonId: SeasonId,
    theme: BiomeVisualTheme,
    variant: FenceVariant,
  ): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;
    const w = Math.ceil(layout.width);
    const h = Math.ceil(layout.height);
    const key = `${w}x${h}:${seasonId}:${variant}`;
    if (this.fenceCanvas && this.fenceKey === key) {
      return this.fenceCanvas;
    }

    const margin = 12;
    const originX = Math.floor(layout.fenceRect.x - margin);
    const originY = Math.floor(layout.fenceRect.y - margin);
    const cw = Math.ceil(layout.fenceRect.w + margin * 2);
    const ch = Math.ceil(layout.fenceRect.h + margin * 2);

    const canvas = this.fenceCanvas ?? document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const offCtx = canvas.getContext('2d');
    if (!offCtx) return null;
    offCtx.imageSmoothingEnabled = false;
    offCtx.clearRect(0, 0, cw, ch);
    this.drawStaticFence(offCtx, layout, theme, variant, originX, originY);

    this.fenceOriginX = originX;
    this.fenceOriginY = originY;
    this.fenceCanvas = canvas;
    this.fenceKey = key;
    return canvas;
  }

  private drawStaticFence(
    ctx: CanvasRenderingContext2D,
    layout: FarmLayout,
    theme: BiomeVisualTheme,
    variant: FenceVariant,
    ox: number,
    oy: number,
  ): void {
    const fx = layout.fenceRect.x - ox;
    const fy = layout.fenceRect.y - oy;
    const fw = layout.fenceRect.w;
    const fh = layout.fenceRect.h;
    const pathCx = layout.pathCx - ox;

    // Soft ambient shadow beneath the entire fenced courtyard
    ctx.fillStyle = 'rgba(28, 18, 10, 0.28)';
    ctx.fillRect(fx + 3, fy + 6, fw, fh);

    // Warm dark timber frame + rich earthen courtyard floor
    ctx.fillStyle = '#4d2e19';
    ctx.fillRect(fx, fy, fw, fh);
    ctx.fillStyle = '#704426';
    ctx.fillRect(fx + 3, fy + 3, fw - 6, fh - 6);
    ctx.fillStyle = '#825130';
    ctx.fillRect(fx + 5, fy + 5, fw - 10, fh - 10);

    // Fence rails (glowing cyan on Wave 100 Sanctuary, gold on Abundant Waves, warm cedar normally)
    const isSanctuary = variant === 'sanctuary';
    const abundant = variant === 'abundant';
    const railOuter = isSanctuary ? '#2a6f97' : abundant ? '#a66b14' : '#3a2618';
    const railInner = isSanctuary ? '#9cf5ff' : abundant ? '#ffe680' : '#c7925b';
    ctx.strokeStyle = railOuter;
    ctx.lineWidth = isSanctuary || abundant ? 5 : 4;
    ctx.strokeRect(fx, fy, fw, fh);
    ctx.strokeStyle = railInner;
    ctx.lineWidth = 2;
    ctx.strokeRect(fx + 1, fy + 1, fw - 2, fh - 2);

    // Wooden fence posts along edges and corners
    const drawPost = (px: number, py: number) => {
      ctx.fillStyle = '#2a170f';
      ctx.fillRect(px - 4, py - 5, 9, 10);
      ctx.fillStyle = '#9c6638';
      ctx.fillRect(px - 3, py - 4, 7, 8);
      ctx.fillStyle = '#d9a468';
      ctx.fillRect(px - 3, py - 4, 7, 2);
    };
    const posts: [number, number][] = [
      [fx + Math.floor(fw * 0.34), fy],
      [fx + Math.floor(fw * 0.66), fy],
      [fx + Math.floor(fw * 0.5), fy + fh],
      [fx, fy + Math.floor(fh * 0.5)],
      [fx + fw, fy + Math.floor(fh * 0.5)],
      [fx, fy],
      [fx + fw, fy],
      [fx, fy + fh],
      [fx + fw, fy + fh],
    ];
    for (const [px, py] of posts) drawPost(px, py);

    // Open wooden garden gate threshold with warm mosaic flagstones at top center
    ctx.fillStyle = theme.pathMain;
    ctx.fillRect(pathCx - 13, fy - 3, 26, 7);
    ctx.fillStyle = '#f2dec0';
    ctx.fillRect(pathCx - 9, fy - 1, 7, 3);
    ctx.fillRect(pathCx + 2, fy - 1, 7, 3);
    ctx.fillStyle = '#5c381f';
    ctx.fillRect(pathCx - 15, fy - 4, 3, 8);
    ctx.fillRect(pathCx + 12, fy - 4, 3, 8);
  }
}
