import { CARD_TIER_NAMES, CROPS, GOODS, GRID_SIZE, SEASONS } from '../engine/config';
import {
  canMillAnythingIdle,
  getCurrentSeason,
  getWeather,
  isAbundantWave,
} from '../engine/simulation';
import type { CropId, GameState, GoodId, VisualEvent } from '../engine/types';
import { getSpriteCanvas, type SpriteId } from './sprites';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface TileFeedback {
  bounce: number; // 0..1
  flash: number; // 0..1
}

export class FarmRenderer {
  private particles: Particle[] = [];
  private texts: FloatingText[] = [];
  private tileFx: TileFeedback[] = Array.from({ length: 16 }, () => ({ bounce: 0, flash: 0 }));
  private rainOverlay = 0;
  private slashOverlay = 0;
  private shakeTime = 0;
  private windmillAngle = 0;
  private elapsed = 0;

  // Live Golden Butterfly event drifting across the meadow
  private butterfly: {
    active: boolean;
    x: number;
    y: number;
    vx: number;
    baseY: number;
    phase: number;
    cooldown: number;
  } = {
    active: false,
    x: -40,
    y: 120,
    vx: 36,
    baseY: 120,
    phase: 0,
    cooldown: 22, // First butterfly appears ~22s in to delight new players!
  };

  // Layout metrics updated every render for accurate touch hit-testing
  private gridX = 0;
  private gridY = 0;
  private tileSize = 48;
  private tileGap = 6;
  private millRect = { x: 0, y: 0, w: 56, h: 56 };

  public pushEvents(events: VisualEvent[], reducedMotion: boolean): void {
    for (const ev of events) {
      if (ev.kind === 'water') {
        const { cx, cy } = this.getTileCenter(ev.tileIndex);
        this.tileFx[ev.tileIndex].bounce = reducedMotion ? 0 : 0.6;
        const count = reducedMotion ? 2 : 6;
        for (let i = 0; i < count; i++) {
          this.particles.push({
            x: cx + (Math.random() - 0.5) * this.tileSize * 0.5,
            y: cy - this.tileSize * 0.15,
            vx: (Math.random() - 0.5) * 48,
            vy: -30 - Math.random() * 40,
            size: 4,
            color: i % 2 === 0 ? '#5ec2f2' : '#b7e9ff',
            life: 0.45,
            maxLife: 0.45,
          });
        }
      } else if (ev.kind === 'unlock_tile') {
        const { cx, cy } = this.getTileCenter(ev.tileIndex);
        this.tileFx[ev.tileIndex].bounce = reducedMotion ? 0 : 1;
        this.tileFx[ev.tileIndex].flash = 0.8;
        const count = reducedMotion ? 4 : 12;
        for (let i = 0; i < count; i++) {
          this.particles.push({
            x: cx + (Math.random() - 0.5) * this.tileSize * 0.6,
            y: cy + (Math.random() - 0.5) * this.tileSize * 0.4,
            vx: (Math.random() - 0.5) * 100,
            vy: -40 - Math.random() * 60,
            size: 5,
            color: i % 2 === 0 ? '#7a4d2c' : '#85b85d',
            life: 0.6,
            maxLife: 0.6,
          });
        }
        this.texts.push({
          x: cx,
          y: cy - 10,
          vy: -34,
          text: 'Défriché !',
          color: '#fff2b2',
          life: 1.0,
          maxLife: 1.0,
          scale: 0.95,
        });
      } else if (ev.kind === 'mature') {
        const { cx, cy } = this.getTileCenter(ev.tileIndex);
        this.tileFx[ev.tileIndex].bounce = reducedMotion ? 0 : 0.85;
        this.particles.push({
          x: cx,
          y: cy - 8,
          vx: 0,
          vy: -24,
          size: 5,
          color: '#fff2b2',
          life: 0.5,
          maxLife: 0.5,
        });
      } else if (ev.kind === 'hit') {
        const { cx, cy } = this.getTileCenter(ev.tileIndex);
        this.tileFx[ev.tileIndex].bounce = reducedMotion ? 0 : ev.crit ? 1.15 : 0.9;
        this.tileFx[ev.tileIndex].flash = ev.crit ? 1 : 0.7;
        const count = reducedMotion ? 2 : ev.crit ? 10 : 5;
        for (let i = 0; i < count; i++) {
          this.particles.push({
            x: cx + (Math.random() - 0.5) * 14,
            y: cy,
            vx: (Math.random() - 0.5) * (ev.crit ? 130 : 70),
            vy: -35 - Math.random() * (ev.crit ? 70 : 45),
            size: ev.crit ? 5 : 4,
            color: ev.crit ? '#ffe066' : '#fff2b2',
            life: ev.crit ? 0.5 : 0.35,
            maxLife: ev.crit ? 0.5 : 0.35,
          });
        }
        if (ev.crit) {
          if (!reducedMotion) this.shakeTime = Math.max(this.shakeTime, 0.1);
          this.texts.push({
            x: cx,
            y: cy - 16,
            vy: -52,
            text: `CRIT ! -${ev.damage}`,
            color: '#ffe066',
            life: 0.9,
            maxLife: 0.9,
            scale: 1.15,
          });
        }
      } else if (ev.kind === 'wave_unlock') {
        const cx = this.gridX + (this.tileSize * GRID_SIZE + this.tileGap * (GRID_SIZE - 1)) / 2;
        const cy = this.gridY - 14;
        this.texts.push({
          x: cx,
          y: cy,
          vy: -24,
          text:
            ev.wave === 11
              ? '★ Palier 11 débloqué : Le Verger !'
              : ev.wave === 21
                ? '★ Palier 21 débloqué : Baies !'
                : `Palier ${ev.wave} débloqué !`,
          color: '#ffe066',
          life: 1.8,
          maxLife: 1.8,
          scale: 1.12,
        });
      } else if (ev.kind === 'card_tier_up') {
        const name =
          ev.resourceId in CROPS
            ? CROPS[ev.resourceId as CropId].name
            : GOODS[ev.resourceId as GoodId].name;
        const cx = this.gridX + (this.tileSize * GRID_SIZE + this.tileGap * (GRID_SIZE - 1)) / 2;
        this.texts.push({
          x: cx,
          y: this.gridY + 12,
          vy: -22,
          text: `★ Carte ${name} (${CARD_TIER_NAMES[ev.tier]}) !`,
          color: '#d9b8ff',
          life: 2.0,
          maxLife: 2.0,
          scale: 1.1,
        });
      } else if (ev.kind === 'butterfly_catch') {
        const bx = this.butterfly.x;
        const by = this.butterfly.y;
        this.butterfly.active = false;
        this.butterfly.cooldown = 42 + Math.random() * 25;
        const count = reducedMotion ? 4 : 18;
        for (let i = 0; i < count; i++) {
          this.particles.push({
            x: bx,
            y: by,
            vx: (Math.random() - 0.5) * 150,
            vy: -40 - Math.random() * 90,
            size: 5,
            color: i % 2 === 0 ? '#ffe066' : '#fff6d6',
            life: 0.75,
            maxLife: 0.75,
          });
        }
        this.texts.push({
          x: bx,
          y: by - 12,
          vy: -36,
          text: `Papillon ! +${ev.coins} or & +${ev.cropAmount}`,
          color: '#ffe066',
          life: 1.5,
          maxLife: 1.5,
          scale: 1.12,
        });
      } else if (ev.kind === 'harvest') {
        const { cx, cy } = this.getTileCenter(ev.tileIndex);
        if (!reducedMotion) this.shakeTime = Math.max(this.shakeTime, ev.giant ? 0.14 : 0.08);
        const cropColor = CROPS[ev.cropId].color;
        const count = reducedMotion ? 3 : ev.giant ? 14 : 10;
        for (let i = 0; i < count; i++) {
          this.particles.push({
            x: cx,
            y: cy,
            vx: (Math.random() - 0.5) * (ev.giant ? 140 : 110),
            vy: -45 - Math.random() * 65,
            size: ev.golden || ev.giant ? 6 : 5,
            color: ev.golden ? '#ffe066' : i % 2 === 0 ? cropColor : '#fff6d6',
            life: 0.55,
            maxLife: 0.55,
          });
        }
        const badges = [
          ev.golden ? '★' : '',
          ev.giant ? '×3' : '',
          ev.doubled ? '×2' : '',
        ]
          .filter(Boolean)
          .join(' ');
        this.texts.push({
          x: cx,
          y: cy - 10,
          vy: -44,
          text: badges ? `+${ev.amount} ${badges}` : `+${ev.amount}`,
          color: ev.golden ? '#ffe066' : ev.giant ? '#b9f58c' : '#ffffff',
          life: 0.95,
          maxLife: 0.95,
          scale: ev.golden || ev.giant ? 1.2 : 1,
        });
      } else if (ev.kind === 'wave_clear') {
        const cx = this.gridX + (this.tileSize * GRID_SIZE + this.tileGap * (GRID_SIZE - 1)) / 2;
        const cy = this.gridY + (this.tileSize * GRID_SIZE + this.tileGap * (GRID_SIZE - 1)) / 2;
        const msg = ev.unlockedNewWave === 11
          ? 'Palier 11 : Le Verger !'
          : ev.unlockedNewWave === 21
            ? 'Palier 21 : Les Baies !'
            : ev.nextIsAbundant
              ? '★ VAGUE ABONDANTE ×2 ! ★'
              : `Moisson +${ev.bonusAmount} !`;
        this.texts.push({
          x: cx,
          y: cy,
          vy: -30,
          text: msg,
          color: '#ffe066',
          life: ev.unlockedNewWave || ev.nextIsAbundant ? 1.8 : 1.35,
          maxLife: ev.unlockedNewWave || ev.nextIsAbundant ? 1.8 : 1.35,
          scale: ev.unlockedNewWave || ev.nextIsAbundant ? 1.2 : 1.1,
        });
      } else if (ev.kind === 'tool') {
        if (ev.toolId === 'rain_shower') this.rainOverlay = 0.85;
        if (ev.toolId === 'scythe_sweep') this.slashOverlay = 0.55;
      }
    }
  }

  public hitTestButterfly(localX: number, localY: number): boolean {
    if (!this.butterfly.active) return false;
    return Math.hypot(localX - this.butterfly.x, localY - this.butterfly.y) <= 32;
  }

  public hitTestWindmill(localX: number, localY: number): boolean {
    const r = this.millRect;
    return (
      localX >= r.x - 6 &&
      localX <= r.x + r.w + 6 &&
      localY >= r.y - 18 &&
      localY <= r.y + r.h + 4
    );
  }

  public hitTestTile(localX: number, localY: number): number | null {
    const stride = this.tileSize + this.tileGap;
    const rx = localX - this.gridX;
    const ry = localY - this.gridY;
    if (rx < 0 || ry < 0) return null;

    const col = Math.floor(rx / stride);
    const row = Math.floor(ry / stride);
    if (col < 0 || col >= GRID_SIZE || row < 0 || row >= GRID_SIZE) return null;

    const withinX = rx - col * stride;
    const withinY = ry - row * stride;
    if (withinX > this.tileSize || withinY > this.tileSize) return null;

    return row * GRID_SIZE + col;
  }

  private getTileCenter(index: number): { cx: number; cy: number } {
    const col = index % GRID_SIZE;
    const row = Math.floor(index / GRID_SIZE);
    const stride = this.tileSize + this.tileGap;
    return {
      cx: this.gridX + col * stride + this.tileSize / 2,
      cy: this.gridY + row * stride + this.tileSize / 2,
    };
  }

  public render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    state: GameState,
    dt: number,
  ): void {
    this.elapsed += dt;
    const reduced = state.settings.reducedMotion;

    // Spin windmill faster while actively grinding
    const millActive = state.currentRun.millSlots.some((s) => s.queued > 0);
    const millSpinSpeed = millActive ? 2.1 : 0.45;
    if (!reduced) {
      this.windmillAngle += dt * millSpinSpeed;
    }

    // Update FX timers
    for (const fx of this.tileFx) {
      fx.bounce = Math.max(0, fx.bounce - dt * 4.5);
      fx.flash = Math.max(0, fx.flash - dt * 6);
    }
    this.rainOverlay = Math.max(0, this.rainOverlay - dt);
    this.slashOverlay = Math.max(0, this.slashOverlay - dt);
    this.shakeTime = Math.max(0, this.shakeTime - dt);

    // Update particles & floating texts
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 170 * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      t.y += t.vy * dt;
      if (t.life <= 0) this.texts.splice(i, 1);
    }

    // Compute responsive 4x4 grid geometry leaving room on the right for the vertical WaveRail
    const rightRailReserve = 58;
    const leftMargin = 14;
    const paddingTop = Math.max(66, Math.floor(height * 0.19));
    const paddingBottom = 34;
    const availW = width - leftMargin - rightRailReserve;
    const availH = height - paddingTop - paddingBottom;
    this.tileGap = 6;
    const maxTile = Math.floor((Math.min(availW, availH) - this.tileGap * (GRID_SIZE - 1)) / GRID_SIZE);
    this.tileSize = Math.max(40, Math.min(78, maxTile));
    const gridTotal = this.tileSize * GRID_SIZE + this.tileGap * (GRID_SIZE - 1);
    this.gridX = Math.floor(leftMargin + (availW - gridTotal) / 2);
    this.gridY = Math.floor(paddingTop + (availH - gridTotal) / 2);

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Gentle screen shake on harvest
    if (this.shakeTime > 0 && !reduced) {
      const mag = 2.5 * (this.shakeTime / 0.08);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // 1. Background meadow (shifts subtly by visual Season, then poetic tint by Year!)
    const weather = getWeather(state);
    const season = SEASONS[getCurrentSeason(state.currentRun)];
    const abundant = isAbundantWave(state.currentRun);
    const bgBase =
      state.allRun.year >= 3
        ? '#45595c'
        : weather === 'drizzle'
          ? '#648f4f'
          : season.meadowTint;
    ctx.fillStyle = bgBase;
    ctx.fillRect(0, 0, width, height);

    // Subtle pixel meadow checker texture + wildflowers
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    const patch = 24;
    for (let y = 0; y < height; y += patch) {
      for (let x = 0; x < width; x += patch) {
        if (((x / patch) + (y / patch)) % 2 === 0) {
          ctx.fillRect(x, y, patch, patch);
        }
      }
    }

    // Dirt footpath leading from top to fence
    ctx.fillStyle = '#c9a675';
    ctx.fillRect(Math.floor(width / 2) - 18, 0, 36, this.gridY - 4);
    ctx.fillStyle = '#b48d5a';
    ctx.fillRect(Math.floor(width / 2) - 14, 6, 6, 6);
    ctx.fillRect(Math.floor(width / 2) + 6, 22, 6, 6);

    // Decorative wildflowers around the meadow
    const flowerSpots = [
      [22, 24, '#fff2b2'],
      [width - 28, 86, '#ffd2d2'],
      [18, height - 30, '#fff2b2'],
      [width - 24, height - 26, '#d2f0ff'],
    ] as const;
    for (const [fx, fy, col] of flowerSpots) {
      ctx.fillStyle = '#4d803e';
      ctx.fillRect(fx, fy + 4, 4, 4);
      ctx.fillStyle = col;
      ctx.fillRect(fx - 2, fy, 4, 4);
      ctx.fillRect(fx + 2, fy, 4, 4);
    }

    // 2. Mother Tree (top-left) — visual anchor of Terroir -> Poetic arc
    const treeSprite: SpriteId =
      state.allRun.year >= 3
        ? 'tree_celestial'
        : state.allRun.year >= 2 || state.allRun.completedFairs.includes('fair_grand_harvest')
          ? 'tree_golden'
          : 'tree_terroir';
    const treeSize = 54;
    ctx.drawImage(getSpriteCanvas(treeSprite), this.gridX - 10, Math.max(4, this.gridY - 54), treeSize, treeSize);

    // Update Golden Butterfly roaming state
    if (this.butterfly.active) {
      this.butterfly.x += this.butterfly.vx * dt;
      this.butterfly.phase += dt * 4.2;
      this.butterfly.y = this.butterfly.baseY + Math.sin(this.butterfly.phase) * 18;
      if (!reduced && Math.random() < 0.25) {
        this.particles.push({
          x: this.butterfly.x,
          y: this.butterfly.y + 4,
          vx: (Math.random() - 0.5) * 12,
          vy: 10,
          size: 3,
          color: '#fff2b2',
          life: 0.4,
          maxLife: 0.4,
        });
      }
      if (this.butterfly.x > width + 36 || this.butterfly.x < -36) {
        this.butterfly.active = false;
        this.butterfly.cooldown = 40 + Math.random() * 28;
      }
    } else {
      this.butterfly.cooldown -= dt;
      if (this.butterfly.cooldown <= 0 && width > 100) {
        const fromLeft = Math.random() < 0.5;
        this.butterfly.active = true;
        this.butterfly.x = fromLeft ? -18 : width + 18;
        this.butterfly.vx = fromLeft ? 34 : -34;
        this.butterfly.baseY = this.gridY + Math.random() * Math.max(40, this.tileSize * 2.6);
        this.butterfly.y = this.butterfly.baseY;
        this.butterfly.phase = 0;
      }
    }

    // 3. Animated Windmill (top-right) + interactive idle reminder bubble
    const millSize = 56;
    const millX = this.gridX + gridTotal - millSize + 10;
    const millY = Math.max(2, this.gridY - 56);
    this.millRect = { x: millX, y: millY, w: millSize, h: millSize };
    ctx.drawImage(getSpriteCanvas('windmill'), millX, millY, millSize, millSize);
    this.drawWindmillSails(ctx, millX + millSize * 0.5, millY + millSize * 0.42, 22);

    if (canMillAnythingIdle(state)) {
      const bob = reduced ? 0 : Math.sin(this.elapsed * 4.5) * 2.5;
      const bx = millX + millSize - 10;
      const by = millY + 4 + bob;
      ctx.fillStyle = '#3a2618';
      ctx.fillRect(bx - 10, by - 10, 20, 18);
      ctx.fillStyle = '#fff5d6';
      ctx.fillRect(bx - 8, by - 8, 16, 14);
      ctx.fillStyle = '#d97724';
      ctx.font = '900 12px ui-rounded, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', bx, by - 0.5);
    }

    // 4. Wooden fence enclosure around the 4x4 grid
    const pad = 10;
    const fx = this.gridX - pad;
    const fy = this.gridY - pad;
    const fw = gridTotal + pad * 2;
    const fh = gridTotal + pad * 2;

    // Warm soil courtyard inside fence
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(fx, fy, fw, fh);
    ctx.fillStyle = '#825230';
    ctx.fillRect(fx + 3, fy + 3, fw - 6, fh - 6);

    // Fence posts & rails (glows warm gold during an Abundant Wave!)
    ctx.strokeStyle = abundant ? '#d99626' : '#3a2618';
    ctx.lineWidth = abundant ? 5 : 4;
    ctx.strokeRect(fx, fy, fw, fh);
    ctx.strokeStyle = abundant ? '#fff2b2' : '#b88252';
    ctx.lineWidth = 2;
    ctx.strokeRect(fx + 1, fy + 1, fw - 2, fh - 2);

    // Corner posts
    const corners = [
      [fx - 3, fy - 3],
      [fx + fw - 5, fy - 3],
      [fx - 3, fy + fh - 5],
      [fx + fw - 5, fy + fh - 5],
    ];
    for (const [cx, cy] of corners) {
      ctx.fillStyle = '#3a2618';
      ctx.fillRect(cx, cy, 8, 8);
      ctx.fillStyle = '#cfa06b';
      ctx.fillRect(cx + 1, cy + 1, 6, 6);
    }

    // 5. Render each of the 16 plot tiles (wild fallow grass if locked, tilled earth if unlocked)
    const stride = this.tileSize + this.tileGap;
    for (const tile of state.currentRun.tiles) {
      const col = tile.index % GRID_SIZE;
      const row = Math.floor(tile.index / GRID_SIZE);
      const tx = this.gridX + col * stride;
      const ty = this.gridY + row * stride;
      const fxState = this.tileFx[tile.index];

      if (tile.locked) {
        // Untamed meadow grass / fallow patch waiting to be cleared
        ctx.fillStyle = '#537d3b';
        ctx.fillRect(tx, ty, this.tileSize, this.tileSize);
        ctx.fillStyle = '#659648';
        ctx.fillRect(tx + 2, ty + 2, this.tileSize - 4, this.tileSize - 4);
        // Subtle deterministic grass tufts & pebbles
        ctx.fillStyle = '#4e7837';
        const tuftOff = (tile.index * 7) % 10;
        ctx.fillRect(tx + 8 + tuftOff, ty + 12, 3, 6);
        ctx.fillRect(tx + 12 + tuftOff, ty + 14, 3, 4);
        ctx.fillRect(tx + this.tileSize - 16 - (tuftOff >> 1), ty + this.tileSize - 14, 3, 5);
        if (tile.index % 3 === 0) {
          ctx.fillStyle = '#a39988';
          ctx.fillRect(tx + this.tileSize - 14, ty + 10, 5, 4);
        }
        continue;
      }

      // Unlocked tilled soil bed
      ctx.fillStyle = '#4e2f1b';
      ctx.fillRect(tx, ty, this.tileSize, this.tileSize);
      ctx.fillStyle = tile.stage === 'harvested' ? '#664026' : '#7a4d2c';
      ctx.fillRect(tx + 2, ty + 2, this.tileSize - 4, this.tileSize - 4);

      // Subtle furrow lines
      ctx.fillStyle = '#694024';
      const furrowStep = Math.floor((this.tileSize - 8) / 3);
      for (let f = 1; f <= 2; f++) {
        ctx.fillRect(tx + 5, ty + 4 + f * furrowStep, this.tileSize - 10, 2);
      }

      if (tile.stage !== 'harvested') {
        const ratio = tile.growth / tile.maxGrowth;
        const spriteId: SpriteId =
          tile.stage === 'mature' ? tile.cropId : ratio < 0.5 ? 'seed' : 'sprout';

        // Special aura behind mature golden or giant crops
        if (tile.stage === 'mature' && (tile.golden || tile.giant)) {
          const pulse = reduced ? 0.35 : 0.25 + 0.15 * Math.sin(this.elapsed * 5 + tile.index);
          ctx.fillStyle = tile.golden
            ? `rgba(255, 224, 102, ${pulse})`
            : `rgba(160, 235, 115, ${pulse})`;
          ctx.fillRect(tx + 3, ty + 3, this.tileSize - 6, this.tileSize - 6);
        }

        const sway =
          !reduced && tile.stage === 'mature'
            ? Math.sin(this.elapsed * 3 + tile.index * 0.7) * 1.5
            : 0;
        const giantScale = tile.giant && tile.stage === 'mature' ? 1.16 : 1;
        const scaleBoost = (1 + fxState.bounce * 0.14) * giantScale;
        const drawSize = Math.floor((this.tileSize - 8) * scaleBoost);
        const dx = Math.floor(tx + (this.tileSize - drawSize) / 2 + sway);
        const dy = Math.floor(ty + (this.tileSize - drawSize) / 2 - fxState.bounce * 4);

        ctx.drawImage(getSpriteCanvas(spriteId), dx, dy, drawSize, drawSize);

        // Crisp mini badge on mature Giant crops
        if (tile.giant && tile.stage === 'mature') {
          ctx.fillStyle = '#2f541d';
          ctx.fillRect(tx + this.tileSize - 20, ty + 3, 17, 11);
          ctx.font = '800 9px ui-rounded, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#d9ffad';
          ctx.fillText('×3', tx + this.tileSize - 11.5, ty + 9);
        }

        // Hit flash
        if (fxState.flash > 0) {
          ctx.fillStyle = `rgba(255, 255, 255, ${fxState.flash * 0.55})`;
          ctx.fillRect(tx + 3, ty + 3, this.tileSize - 6, this.tileSize - 6);
        }

        // Clean mini bar: blue-green growth bar while growing, amber HP bar when partially harvested
        const barW = this.tileSize - 10;
        const barX = tx + 5;
        const barY = ty + this.tileSize - 7;
        if (tile.stage === 'growing') {
          ctx.fillStyle = '#3a2618';
          ctx.fillRect(barX, barY, barW, 4);
          ctx.fillStyle = '#6ad1e3';
          ctx.fillRect(barX + 1, barY + 1, Math.floor((barW - 2) * Math.min(1, ratio)), 2);
        } else if (tile.hp < tile.maxHp) {
          ctx.fillStyle = '#3a2618';
          ctx.fillRect(barX, barY, barW, 4);
          ctx.fillStyle = '#f4c84b';
          ctx.fillRect(barX + 1, barY + 1, Math.floor((barW - 2) * (tile.hp / tile.maxHp)), 2);
        }
      }
    }

    // 6. Bee Helpers hovering over tiles
    for (const helper of state.currentRun.helpers) {
      const hx = this.gridX + helper.x * stride - this.tileGap / 2;
      const hy =
        this.gridY +
        helper.y * stride -
        this.tileGap / 2 +
        (reduced ? 0 : Math.sin(this.elapsed * 8 + helper.x) * 3);
      const beeSize = Math.floor(this.tileSize * 0.62);
      ctx.drawImage(getSpriteCanvas('bee'), Math.floor(hx - beeSize / 2), Math.floor(hy - beeSize / 2), beeSize, beeSize);
    }

    // 7. Celestial fireflies (Act II / III poetic flair)
    if (state.allRun.year >= 2 && !reduced) {
      ctx.fillStyle = '#fff2b2';
      for (let i = 0; i < 6; i++) {
        const fxP = (width * 0.15) + ((Math.sin(this.elapsed * 0.7 + i * 2.1) + 1) * 0.35 * width);
        const fyP = (height * 0.1) + ((Math.cos(this.elapsed * 0.55 + i * 1.7) + 1) * 0.4 * height);
        ctx.fillRect(Math.floor(fxP), Math.floor(fyP), 3, 3);
      }
    }

    // 7b. Golden Butterfly drifting across the farm (tap to catch!)
    if (this.butterfly.active) {
      const flap = reduced ? 1 : 0.78 + 0.22 * Math.abs(Math.sin(this.elapsed * 14));
      const bw = Math.floor(32 * flap);
      const bh = 32;
      ctx.drawImage(
        getSpriteCanvas('butterfly'),
        Math.floor(this.butterfly.x - bw / 2),
        Math.floor(this.butterfly.y - bh / 2),
        bw,
        bh,
      );
    }

    // 8. Tool overlays (Rain Shower / Scythe Sweep)
    if (this.rainOverlay > 0) {
      ctx.fillStyle = `rgba(94, 194, 242, ${this.rainOverlay * 0.18})`;
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = `rgba(183, 233, 255, ${this.rainOverlay * 0.8})`;
      for (let i = 0; i < 26; i++) {
        const rx = ((i * 53 + this.elapsed * 260) % width);
        const ry = ((i * 37 + this.elapsed * 420) % height);
        ctx.fillRect(rx, ry, 2, 10);
      }
    }

    if (this.slashOverlay > 0) {
      ctx.strokeStyle = `rgba(255, 242, 178, ${this.slashOverlay})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(width / 2, this.gridY + gridTotal / 2, gridTotal * 0.52, -0.4, 2.5);
      ctx.stroke();
    }

    // 9. Pixel particles
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // 10. Crisp floating popups (readable modern sans-serif with dark outline)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of this.texts) {
      const alpha = Math.min(1, (t.life / t.maxLife) * 1.5);
      ctx.globalAlpha = alpha;
      const fontSize = Math.round(14 * t.scale);
      ctx.font = `800 ${fontSize}px ui-rounded, system-ui, sans-serif`;
      ctx.strokeStyle = '#3a2618';
      ctx.lineWidth = 3.5;
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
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
      ctx.fillStyle = '#3a2618';
      ctx.fillRect(-2, 0, 5, radius);
      ctx.fillStyle = '#f5e7cf';
      ctx.fillRect(1, 5, 5, radius - 6);
      ctx.fillStyle = '#b88252';
      ctx.fillRect(-1, 1, 3, radius - 2);
    }

    // Center hub
    ctx.fillStyle = '#3a2618';
    ctx.fillRect(-3, -3, 6, 6);
    ctx.fillStyle = '#e8b14a';
    ctx.fillRect(-2, -2, 4, 4);
    ctx.restore();
  }
}
