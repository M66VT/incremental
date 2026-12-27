import { getSprite } from './sprites';

export interface FieldLayout {
  width: number;
  height: number;
  horizonH: number;
  gridX: number;
  gridY: number;
  gridTotal: number;
  tileSize: number;
  tileGap: number;
  stride: number;
  fenceX: number;
  fenceY: number;
  fenceW: number;
  fenceH: number;
  pathCx: number;
}

function drawHillLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  horizonH: number,
  stepX: number,
  overflowBottom: number,
  color: string,
  heightFn: (x: number) => number,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, horizonH + overflowBottom);
  for (let x = 0; x <= width + stepX; x += stepX) {
    ctx.lineTo(x, heightFn(x));
  }
  ctx.lineTo(width, horizonH + overflowBottom);
  ctx.closePath();
  ctx.fill();
}

export class PastoralBackdrop {
  private terrainCanvas: HTMLCanvasElement | null = null;
  private terrainKey = '';
  private windmillAngle = 0;

  public render(
    ctx: CanvasRenderingContext2D,
    layout: FieldLayout,
    dt: number,
    elapsed: number,
    reduced: boolean,
    comboBoost: number,
    warmEdge = false,
    isGate = false,
  ): void {
    const { width, height, horizonH, fenceX, fenceY, fenceW, fenceH, pathCx } = layout;

    // 1. Warm Golden-Hour Sky (subtly warms toward copper-summer on Orchard-Edge Waves 8-10!)
    const sky = ctx.createLinearGradient(0, 0, 0, horizonH + 10);
    sky.addColorStop(0, warmEdge ? '#5287bf' : '#5aa2d4');
    sky.addColorStop(0.68, warmEdge ? '#e0cca0' : '#b8ddb8');
    sky.addColorStop(1, warmEdge ? '#ffd499' : '#fae7be');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, horizonH + 10);

    const sunX = Math.floor(width * 0.54);
    const sunY = Math.max(18, Math.floor(horizonH * 0.36));
    const sunPulse = reduced ? 0 : Math.sin(elapsed * 1.4) * 3;
    const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 38 + sunPulse);
    halo.addColorStop(0, 'rgba(255, 232, 145, 0.55)');
    halo.addColorStop(1, 'rgba(255, 232, 145, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 38 + sunPulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff5c2';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 9, 0, Math.PI * 2);
    ctx.fill();

    // Soft pixel clouds
    for (let c = 0; c < 3; c++) {
      const cw = 38 + (c % 2) * 14;
      const cx = ((c * 140 + (reduced ? 0 : elapsed * (6 + c * 1.4))) % (width + 90)) - 45;
      const cy = 10 + (c % 3) * 12;
      ctx.fillStyle = 'rgba(255, 249, 235, 0.78)';
      ctx.fillRect(Math.floor(cx), cy + 4, cw, 7);
      ctx.fillRect(Math.floor(cx) + 6, cy, cw - 14, 6);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillRect(Math.floor(cx) + 8, cy + 1, cw - 20, 3);
    }

    if (!reduced) {
      const bx = ((elapsed * 20) % (width + 130)) - 65;
      const by = 22 + Math.sin(elapsed * 1.5) * 4;
      const flap = Math.sin(elapsed * 9) > 0 ? -1 : 1;
      ctx.fillStyle = 'rgba(58, 38, 24, 0.5)';
      ctx.fillRect(Math.floor(bx), Math.floor(by), 2, 2);
      ctx.fillRect(Math.floor(bx - 3), Math.floor(by + flap), 3, 1);
      ctx.fillRect(Math.floor(bx + 2), Math.floor(by + flap), 3, 1);
    }

    // 2. Cached static hills, village, trees, meadow, brook, path, props & timber courtyard
    const cached = this.getTerrainCanvas(layout, warmEdge, isGate);
    if (cached) {
      ctx.drawImage(cached, 0, 0);
    } else {
      this.drawStaticTerrain(ctx, layout, warmEdge, isGate);
    }

    // 3. Mother Tree (top-left) & Animated Windmill (top-right)
    const treeSize = 68;
    const treeX = Math.max(4, fenceX - 10);
    const treeY = Math.max(4, fenceY - 56);
    ctx.fillStyle = 'rgba(26, 16, 8, 0.25)';
    ctx.beginPath();
    ctx.ellipse(treeX + treeSize * 0.5, treeY + treeSize - 6, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(getSprite('tree_terroir'), treeX, treeY, treeSize, treeSize);

    const millSize = 66;
    const millX = Math.min(width - millSize - 4, fenceX + fenceW - millSize + 10);
    const millY = Math.max(2, fenceY - 58);
    ctx.fillStyle = 'rgba(26, 16, 8, 0.25)';
    ctx.beginPath();
    ctx.ellipse(millX + millSize * 0.5, millY + millSize - 5, 21, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(
      getSprite(comboBoost > 0 ? 'windmill_active' : 'windmill'),
      millX,
      millY,
      millSize,
      millSize,
    );
    if (!reduced) {
      this.windmillAngle += dt * (0.65 + Math.min(2.4, comboBoost * 0.25));
    }
    this.drawWindmillSails(ctx, millX + millSize * 0.5, millY + millSize * 0.36, 23);

    // 4. Shimmering brook ripples & tiny golden dragonfly
    const brookY = Math.min(height - 14, fenceY + fenceH + 18);
    if (brookY < height - 5) {
      const shift = reduced ? 0 : Math.floor((elapsed * 18) % 24);
      ctx.fillStyle = 'rgba(240, 252, 255, 0.68)';
      for (let rx = 8 + (shift % 18); rx < width - 16; rx += 26) {
        const wy = brookY + Math.round(Math.sin(rx * 0.045) * 3);
        ctx.fillRect(rx, wy, 7, 1.5);
        ctx.fillRect(rx + 11, wy + 4, 5, 1);
      }
      if (!reduced) {
        const dfX = ((elapsed * 26 + 30) % Math.max(80, width - 20)) + 8;
        const dfY = brookY - 5 + Math.sin(elapsed * 5.2) * 3;
        ctx.fillStyle = '#ffe375';
        ctx.fillRect(Math.floor(dfX), Math.floor(dfY), 3, 1);
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        const wing = Math.sin(elapsed * 26) > 0 ? -1 : 1;
        ctx.fillRect(Math.floor(dfX + 1), Math.floor(dfY + wing), 2, 1);
      }
    }

    // 5. Swaying wildflowers outside the courtyard
    const sway = reduced ? 0 : Math.sin(elapsed * 2.3) * 1.3;
    const flowerColors = ['#fff4b8', '#ffccb8', '#ffe082'];
    for (let i = 0; i < 18; i++) {
      const gx = ((i * 73 + 11) % Math.max(1, Math.floor(width - 14))) + 6;
      const gy =
        horizonH + 6 + ((i * 47 + 15) % Math.max(1, Math.floor(height - horizonH - 22)));
      if (
        gx > fenceX - 12 &&
        gx < fenceX + fenceW + 12 &&
        gy > fenceY - 12 &&
        gy < fenceY + fenceH + 12
      ) {
        continue;
      }
      ctx.fillStyle = '#527a30';
      ctx.fillRect(Math.floor(gx + sway * 0.5), gy, 2, 5);
      ctx.fillRect(Math.floor(gx + 3 + sway * 0.4), gy + 1, 2, 4);
      if (i % 2 === 0) {
        ctx.fillStyle = flowerColors[i % flowerColors.length];
        ctx.fillRect(Math.floor(gx + 1 + sway * 0.5), gy - 2, 3, 3);
      }
    }

    // 6. Warm copper lanterns atop the 4 courtyard corners (brighten with active combo!)
    const corners: [number, number][] = [
      [fenceX, fenceY],
      [fenceX + fenceW, fenceY],
      [fenceX, fenceY + fenceH],
      [fenceX + fenceW, fenceY + fenceH],
    ];
    for (const [px, py] of corners) {
      const pulse = reduced ? 1 : 0.88 + 0.12 * Math.sin(elapsed * 3.4 + px * 0.1);
      const glowR = (13 + Math.min(8, comboBoost * 1.2)) * pulse;
      const lGrad = ctx.createRadialGradient(px, py - 5, 1, px, py - 5, glowR);
      lGrad.addColorStop(0, comboBoost >= 3 ? 'rgba(255, 224, 92, 0.75)' : 'rgba(255, 206, 92, 0.42)');
      lGrad.addColorStop(1, 'rgba(255, 200, 80, 0)');
      ctx.fillStyle = lGrad;
      ctx.beginPath();
      ctx.arc(px, py - 5, glowR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2a170f';
      ctx.fillRect(px - 3, py - 9, 7, 6);
      ctx.fillStyle = '#ffd866';
      ctx.fillRect(px - 2, py - 8, 5, 4);
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(px - 1, py - 7, 2, 2);
      ctx.fillStyle = '#b85c28';
      ctx.fillRect(px - 3, py - 10, 7, 2);
    }

    // Gate threshold flagstone highlight
    ctx.fillStyle = '#f2dec0';
    ctx.fillRect(pathCx - 9, fenceY - 1, 7, 3);
    ctx.fillRect(pathCx + 2, fenceY - 1, 7, 3);
  }

  private getTerrainCanvas(
    layout: FieldLayout,
    warmEdge: boolean,
    isGate: boolean,
  ): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;
    const w = Math.ceil(layout.width);
    const h = Math.ceil(layout.height);
    const key = `${w}x${h}:${layout.fenceX}:${layout.fenceY}:${layout.fenceW}:${warmEdge ? 1 : 0}:${isGate ? 1 : 0}`;
    if (this.terrainCanvas && this.terrainKey === key) return this.terrainCanvas;

    const canvas = this.terrainCanvas ?? document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const offCtx = canvas.getContext('2d');
    if (!offCtx) return null;
    offCtx.imageSmoothingEnabled = false;
    offCtx.clearRect(0, 0, w, h);
    this.drawStaticTerrain(offCtx, layout, warmEdge, isGate);
    this.terrainCanvas = canvas;
    this.terrainKey = key;
    return canvas;
  }

  private drawStaticTerrain(
    ctx: CanvasRenderingContext2D,
    layout: FieldLayout,
    warmEdge: boolean,
    isGate: boolean,
  ): void {
    const { width, height, horizonH, fenceX, fenceY, fenceW, fenceH, pathCx } = layout;

    // Distant mountains & rolling hills
    drawHillLayer(
      ctx,
      width,
      horizonH,
      10,
      18,
      '#698d8a',
      (x) => horizonH - 25 - Math.abs(Math.sin(x * 0.013 + 0.4)) * 13 - Math.cos(x * 0.007) * 4,
    );
    drawHillLayer(
      ctx,
      width,
      horizonH,
      10,
      16,
      '#679964',
      (x) => horizonH - 17 - Math.sin(x * 0.018 + 0.6) * 8 - Math.cos(x * 0.008) * 4,
    );

    // Distant village belfry on far ridge
    const vX = Math.floor(width * 0.45);
    const vY = horizonH - 21;
    ctx.fillStyle = '#587875';
    ctx.fillRect(vX - 10, vY + 3, 7, 7);
    ctx.fillRect(vX, vY - 2, 5, 12);
    ctx.fillRect(vX + 1, vY - 5, 3, 3);
    ctx.fillRect(vX + 8, vY + 4, 8, 6);
    ctx.fillStyle = '#ffe38f';
    ctx.fillRect(vX - 7, vY + 5, 2, 2);
    ctx.fillRect(vX + 2, vY + 1, 1, 2);
    ctx.fillRect(vX + 11, vY + 6, 2, 2);

    drawHillLayer(
      ctx,
      width,
      horizonH,
      16,
      16,
      '#5c8f4b',
      (x) => horizonH - 8 - Math.sin(x * 0.024 + 2.4) * 5,
    );

    // Ridge pine silhouettes
    const ridgeTrees = [0.08, 0.16, 0.3, 0.64, 0.83, 0.91];
    for (let i = 0; i < ridgeTrees.length; i++) {
      const tx = Math.floor(width * ridgeTrees[i]);
      const ty = horizonH - 12 - (i % 2) * 3;
      ctx.fillStyle = '#4a2e1a';
      ctx.fillRect(tx + 2, ty + 8, 2, 5);
      ctx.fillStyle = '#386330';
      ctx.fillRect(tx, ty + 4, 6, 5);
      ctx.fillRect(tx + 1, ty + 1, 4, 4);
      ctx.fillStyle = '#4d823f';
      ctx.fillRect(tx + 1, ty + 2, 2, 6);
    }

    // Golden atmospheric mist
    ctx.fillStyle = 'rgba(255, 244, 212, 0.28)';
    ctx.fillRect(0, horizonH - 4, width, 8);

    // Lush meadow base & organic grass patches (warms slightly on Orchard-Edge Waves 8-10)
    ctx.fillStyle = warmEdge ? '#82a142' : '#78a34c';
    ctx.fillRect(0, horizonH, width, height - horizonH);
    ctx.fillStyle = warmEdge ? '#729136' : '#6a9441';
    for (let i = 0; i < 16; i++) {
      const px = (i * 83 + 17) % Math.max(1, Math.floor(width - 24));
      const py = horizonH + 8 + ((i * 59 + 11) % Math.max(1, Math.floor(height - horizonH - 20)));
      ctx.fillRect(px, py, 24 + (i % 3) * 12, 10 + (i % 2) * 8);
    }

    // Dirt footpath down to courtyard gate + hay bale
    ctx.fillStyle = '#ba955d';
    ctx.fillRect(pathCx - 19, horizonH - 4, 38, fenceY - horizonH + 6);
    ctx.fillStyle = '#dbbc86';
    ctx.fillRect(pathCx - 15, horizonH - 4, 30, fenceY - horizonH + 6);
    ctx.fillStyle = 'rgba(255,248,230,0.35)';
    ctx.fillRect(pathCx - 9, horizonH + 8, 8, 4);
    ctx.fillRect(pathCx + 4, horizonH + 18, 9, 4);

    // Winding brook along the bottom meadow + wooden footbridge
    const brookY = Math.min(height - 14, fenceY + fenceH + 18);
    if (brookY < height - 5) {
      for (let x = 0; x < width; x += 6) {
        const wy = brookY + Math.round(Math.sin(x * 0.045) * 3);
        ctx.fillStyle = '#ba955d';
        ctx.fillRect(x, wy - 3, 6, 13);
        ctx.fillStyle = '#2e7ba6';
        ctx.fillRect(x, wy - 1, 6, 9);
        ctx.fillStyle = '#4fa9d4';
        ctx.fillRect(x, wy, 6, 6);
      }
      const brX = pathCx - 13;
      const brY = brookY - 4;
      ctx.fillStyle = '#472814';
      ctx.fillRect(brX - 1, brY, 28, 13);
      ctx.fillStyle = '#9e6234';
      ctx.fillRect(brX, brY + 1, 26, 11);
      ctx.fillStyle = '#cc8d52';
      for (let px = brX + 2; px < brX + 24; px += 4) {
        ctx.fillRect(px, brY + 2, 2, 9);
      }
      ctx.fillStyle = '#5c3419';
      ctx.fillRect(brX - 1, brY, 28, 2);
      ctx.fillRect(brX - 1, brY + 11, 28, 2);
    }

    // Seamless wild meadow inside the homestead fence (NO brown grid background!)
    // Uncultivated ground blends organically with the surrounding pasture until cleared tile-by-tile!
    ctx.fillStyle = warmEdge ? '#79993c' : '#6f9c45';
    ctx.fillRect(fenceX + 2, fenceY + 2, fenceW - 4, fenceH - 4);

    // Organic dappled grass & clover drifts inside the wild homestead pasture
    ctx.fillStyle = warmEdge ? '#6c8c33' : '#618c3a';
    for (let i = 0; i < 14; i++) {
      const rx = fenceX + 8 + ((i * 57 + 13) % Math.max(12, fenceW - 38));
      const ry = fenceY + 8 + ((i * 43 + 7) % Math.max(12, fenceH - 26));
      ctx.fillRect(rx, ry, 20 + (i % 3) * 10, 9 + (i % 2) * 7);
    }
    ctx.fillStyle = warmEdge ? '#88a848' : '#7eab50';
    for (let i = 0; i < 10; i++) {
      const rx = fenceX + 12 + ((i * 71 + 29) % Math.max(12, fenceW - 34));
      const ry = fenceY + 10 + ((i * 37 + 19) % Math.max(12, fenceH - 24));
      ctx.fillRect(rx, ry, 16 + (i % 2) * 10, 7 + (i % 3) * 4);
    }

    // Winding worn dirt footpath from the wooden garden gate down to the center plot!
    const centerY = Math.floor(fenceY + fenceH * 0.5);
    ctx.fillStyle = '#b5925d';
    ctx.fillRect(pathCx - 11, fenceY + 2, 22, centerY - fenceY - 12);
    ctx.fillStyle = '#d4b580';
    ctx.fillRect(pathCx - 8, fenceY + 2, 16, centerY - fenceY - 14);
    // Scattered worn stepping stones along the garden path
    ctx.fillStyle = '#e8d4ad';
    ctx.fillRect(pathCx - 5, fenceY + 12, 6, 4);
    ctx.fillRect(pathCx + 1, fenceY + 26, 6, 4);
    ctx.fillRect(pathCx - 4, fenceY + 42, 7, 4);
    ctx.fillRect(pathCx + 1, fenceY + 58, 6, 4);

    // Rustic timber perimeter fence (no heavy brown fill box)
    ctx.strokeStyle = isGate ? '#8c4b14' : '#4a2e1a';
    ctx.lineWidth = isGate ? 4 : 3;
    ctx.strokeRect(fenceX, fenceY, fenceW, fenceH);
    ctx.strokeStyle = isGate ? '#f5be49' : '#c7925b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(fenceX + 1, fenceY + 1, fenceW - 2, fenceH - 2);

    const drawPost = (px: number, py: number) => {
      ctx.fillStyle = '#2a170f';
      ctx.fillRect(px - 4, py - 5, 9, 10);
      ctx.fillStyle = '#9c6638';
      ctx.fillRect(px - 3, py - 4, 7, 8);
      ctx.fillStyle = '#d9a468';
      ctx.fillRect(px - 3, py - 4, 7, 2);
    };
    const posts: [number, number][] = [
      [fenceX, fenceY],
      [fenceX + fenceW, fenceY],
      [fenceX, fenceY + fenceH],
      [fenceX + fenceW, fenceY + fenceH],
      [fenceX + Math.floor(fenceW * 0.34), fenceY],
      [fenceX + Math.floor(fenceW * 0.66), fenceY],
      [fenceX + Math.floor(fenceW * 0.5), fenceY + fenceH],
      [fenceX, fenceY + Math.floor(fenceH * 0.5)],
      [fenceX + fenceW, fenceY + Math.floor(fenceH * 0.5)],
    ];
    for (const [px, py] of posts) drawPost(px, py);

    // Open wooden garden gate at top center
    ctx.fillStyle = '#dbbc86';
    ctx.fillRect(pathCx - 13, fenceY - 3, 26, 7);
    ctx.fillStyle = '#5c381f';
    ctx.fillRect(pathCx - 15, fenceY - 4, 3, 8);
    ctx.fillRect(pathCx + 12, fenceY - 4, 3, 8);
  }

  private drawWindmillSails(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
  ): void {
    ctx.save();
    ctx.translate(Math.floor(cx), Math.floor(cy));
    ctx.rotate(this.windmillAngle);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#332014';
      ctx.fillRect(-2, 0, 5, radius + 1);
      ctx.fillStyle = '#f7ebd4';
      ctx.fillRect(2, 5, 6, radius - 6);
      ctx.fillStyle = '#dec9a4';
      ctx.fillRect(6, 5, 2, radius - 6);
      ctx.fillStyle = '#8f5b34';
      ctx.fillRect(2, 10, 6, 1);
      ctx.fillRect(2, 16, 6, 1);
      ctx.fillRect(-1, 1, 3, radius - 1);
    }
    ctx.fillStyle = '#332014';
    ctx.fillRect(-4, -4, 8, 8);
    ctx.fillStyle = '#e8b14a';
    ctx.fillRect(-3, -3, 6, 6);
    ctx.fillStyle = '#fff2b2';
    ctx.fillRect(-2, -2, 2, 2);
    ctx.restore();
  }
}
