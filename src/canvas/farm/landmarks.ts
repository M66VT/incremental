// Farm landmarks (Mother Tree, Windmill + sails + props), companion creatures
// (Night Owl, Mill Fox, Sheepdog), and the roaming Golden Butterfly entity.

import {
  canMillAnythingIdle,
  getButterflyCooldownMultiplier,
  isAmberShakeUnlocked,
  isCompanionUnlocked,
} from '../../engine/simulation';
import type { GameState, SeasonId } from '../../engine/types';
import { getSpriteCanvas, type SpriteId } from '../sprites';
import { drawContactShadow, drawReadyBadge } from './drawPrimitives';
import type { AmbientLeaf, ButterflyState, FarmLayout, Particle } from './types';

export class FarmLandmarks {
  private windmillAngle = 0;
  private leafSpawnTimer = 0.8;
  private millPuffTimer = 0.5;
  private lastButterflyCooldownMult = 1;

  private butterfly: ButterflyState = {
    active: false,
    x: -40,
    y: 120,
    vx: 36,
    baseY: 120,
    phase: 0,
    cooldown: 22,
  };

  public hitTestButterfly(localX: number, localY: number): boolean {
    if (!this.butterfly.active) return false;
    return Math.hypot(localX - this.butterfly.x, localY - this.butterfly.y) <= 42;
  }

  public catchButterfly(): { x: number; y: number } {
    const pos = { x: this.butterfly.x, y: this.butterfly.y };
    this.butterfly.active = false;
    this.butterfly.cooldown = (42 + Math.random() * 25) * this.lastButterflyCooldownMult;
    return pos;
  }

  public renderTopLandmarks(
    ctx: CanvasRenderingContext2D,
    layout: FarmLayout,
    state: GameState,
    seasonId: SeasonId,
    dt: number,
    elapsed: number,
    treeShake: number,
    reduced: boolean,
    onSpawnLeaf: (leaf: AmbientLeaf) => void,
    onSpawnParticle: (p: Particle) => void,
  ): void {
    const millActive = state.currentRun.millSlots.some((s) => s.queued > 0);
    const millSpinSpeed = millActive ? 2.2 : 0.45;
    if (!reduced) {
      this.windmillAngle += dt * millSpinSpeed;
    }

    // 1. Mother Tree (top-left landmark, 32x32 sprite with contact shadow & aura)
    const treeSprite: SpriteId =
      state.allRun.year >= 3 || state.allRun.sanctuary100Cleared || seasonId === 'starlight'
        ? 'tree_celestial'
        : state.allRun.year >= 2 || state.allRun.completedFairs.includes('fair_grand_harvest')
          ? 'tree_golden'
          : 'tree_terroir';
    const treeShakeOff =
      treeShake > 0 && !reduced
        ? Math.sin(elapsed * 52) * 3.5 * Math.min(1, treeShake / 0.42)
        : 0;
    const treeX = layout.treeRect.x + Math.round(treeShakeOff);
    const treeY = layout.treeRect.y;
    const treeSize = layout.treeRect.w;

    const treeAura = ctx.createRadialGradient(
      treeX + treeSize * 0.5,
      treeY + treeSize * 0.36,
      6,
      treeX + treeSize * 0.5,
      treeY + treeSize * 0.36,
      36,
    );
    treeAura.addColorStop(
      0,
      treeSprite === 'tree_celestial'
        ? 'rgba(130, 232, 255, 0.32)'
        : treeSprite === 'tree_golden'
          ? 'rgba(255, 206, 82, 0.36)'
          : 'rgba(255, 224, 130, 0.22)',
    );
    treeAura.addColorStop(1, 'rgba(255, 224, 130, 0)');
    ctx.fillStyle = treeAura;
    ctx.beginPath();
    ctx.arc(treeX + treeSize * 0.5, treeY + treeSize * 0.36, 36, 0, Math.PI * 2);
    ctx.fill();
    drawContactShadow(ctx, treeX + treeSize * 0.5, treeY + treeSize - 6, 26, 7);
    ctx.drawImage(getSpriteCanvas(treeSprite), treeX, treeY, treeSize, treeSize);

    // Gentle falling leaves drifting down from the Mother Tree
    if (!reduced) {
      this.leafSpawnTimer -= dt;
      if (this.leafSpawnTimer <= 0) {
        this.leafSpawnTimer = 1.4 + Math.random() * 1.6;
        const leafCol =
          treeSprite === 'tree_celestial'
            ? '#9cf5ff'
            : treeSprite === 'tree_golden'
              ? '#ffd24d'
              : '#8cd45b';
        onSpawnLeaf({
          x: treeX + 16 + Math.random() * 40,
          y: treeY + 26 + Math.random() * 16,
          vx: 8 + Math.random() * 10,
          vy: 14 + Math.random() * 10,
          phase: Math.random() * Math.PI * 2,
          color: leafCol,
          life: 2.8,
          maxLife: 2.8,
        });
      }
    }

    // Glowing Solar Amber Shake ready badge above the Mother Tree
    if (isAmberShakeUnlocked(state.allRun) && state.allRun.tools.amber_shake.charges > 0) {
      const bob = reduced ? 0 : Math.sin(elapsed * 4.2) * 2.5;
      drawReadyBadge(ctx, {
        x: treeX + 12,
        y: treeY + 8 + bob,
        width: 22,
        height: 18,
        outerColor: '#4f2405',
        innerColor: '#ffd047',
        textColor: '#4f2405',
        font: '900 11px ui-rounded, system-ui, sans-serif',
        label: '✦',
      });
    }

    // Night Owl Companion perched on the Mother Tree when unlocked
    if (isCompanionUnlocked(state.allRun, 'night_owl')) {
      const owlBob = reduced ? 0 : Math.sin(elapsed * 2.2) * 1.2;
      ctx.drawImage(
        getSpriteCanvas('night_owl'),
        treeX + 42,
        Math.floor(treeY + 8 + owlBob),
        24,
        24,
      );
    }

    // 2. Animated Windmill (top-right landmark, 32x32 sprite + glowing window + sails)
    const { x: millX, y: millY, w: millSize } = layout.millRect;
    drawContactShadow(ctx, millX + millSize * 0.5, millY + millSize - 5, 24, 7);
    ctx.drawImage(
      getSpriteCanvas(millActive ? 'windmill_active' : 'windmill'),
      millX,
      millY,
      millSize,
      millSize,
    );
    if (millActive) {
      // Soft cozy lantern glow around active windmill window + gentle flour puffs
      const glow = 0.22 + (reduced ? 0 : 0.08 * Math.sin(elapsed * 4));
      ctx.fillStyle = `rgba(255, 232, 120, ${glow})`;
      ctx.beginPath();
      ctx.arc(millX + millSize * 0.5, millY + millSize * 0.53, 14, 0, Math.PI * 2);
      ctx.fill();

      if (!reduced) {
        this.millPuffTimer -= dt;
        if (this.millPuffTimer <= 0) {
          this.millPuffTimer = 0.55;
          onSpawnParticle({
            x: millX + millSize * 0.5 + (Math.random() - 0.5) * 8,
            y: millY + 12,
            vx: 8 + Math.random() * 10,
            vy: -16 - Math.random() * 10,
            size: 4,
            color: '#fff6e0',
            life: 0.9,
            maxLife: 0.9,
            gravity: -6,
          });
        }
      }
    }
    this.drawWindmillSails(ctx, millX + millSize * 0.5, millY + millSize * 0.36, 25);

    // Artisanal flour barrel & tied grain sack resting beside the mill plinth
    const bxProp = millX + millSize - 10;
    const byProp = millY + millSize - 15;
    ctx.fillStyle = '#2a170f';
    ctx.fillRect(bxProp - 1, byProp - 1, 10, 12);
    ctx.fillStyle = '#8c5228';
    ctx.fillRect(bxProp, byProp, 8, 10);
    ctx.fillStyle = '#b8723d';
    ctx.fillRect(bxProp + 1, byProp + 1, 3, 8);
    ctx.fillStyle = '#52341c';
    ctx.fillRect(bxProp, byProp + 2, 8, 1);
    ctx.fillRect(bxProp, byProp + 7, 8, 1);
    // Warm burlap grain sack
    ctx.fillStyle = '#2a170f';
    ctx.fillRect(bxProp - 9, byProp + 2, 8, 9);
    ctx.fillStyle = '#d4b47c';
    ctx.fillRect(bxProp - 8, byProp + 3, 6, 7);
    ctx.fillStyle = '#f0d8a8';
    ctx.fillRect(bxProp - 7, byProp + 3, 3, 5);
    ctx.fillStyle = '#a34c2a';
    ctx.fillRect(bxProp - 7, byProp + 4, 4, 1);

    // Mill Fox Companion curled near the windmill when unlocked
    if (isCompanionUnlocked(state.allRun, 'mill_fox')) {
      const foxBob = reduced ? 0 : Math.sin(elapsed * 3.1) * 1.1;
      const fxPos = millX - 18;
      const fyPos = millY + millSize - 24;
      drawContactShadow(ctx, fxPos + 12, fyPos + 22, 9, 3);
      ctx.drawImage(getSpriteCanvas('mill_fox'), fxPos, Math.floor(fyPos + foxBob), 24, 24);
    }

    // Idle windmill ready badge
    if (canMillAnythingIdle(state)) {
      const bob = reduced ? 0 : Math.sin(elapsed * 4.5) * 2.5;
      drawReadyBadge(ctx, {
        x: millX + millSize - 8,
        y: millY + 6 + bob,
        width: 20,
        height: 18,
        outerColor: '#3a2618',
        innerColor: '#fff5d6',
        textColor: '#d97724',
        font: '900 12px ui-rounded, system-ui, sans-serif',
        label: '!',
      });
    }
  }

  public renderSheepdog(
    ctx: CanvasRenderingContext2D,
    layout: FarmLayout,
    state: GameState,
    elapsed: number,
    reduced: boolean,
  ): void {
    if (!isCompanionUnlocked(state.allRun, 'sheepdog')) return;
    const { fenceRect, height } = layout;
    const dogBounce = reduced ? 0 : Math.abs(Math.sin(elapsed * 3.6)) * 2;
    const dx = Math.max(4, fenceRect.x - 4);
    const dy = Math.min(height - 54, fenceRect.y + fenceRect.h + 2);
    drawContactShadow(ctx, dx + 13, dy + 22, 9, 3);
    ctx.drawImage(getSpriteCanvas('sheepdog'), dx, Math.floor(dy - dogBounce), 26, 26);
  }

  public updateAndRenderButterfly(
    ctx: CanvasRenderingContext2D,
    layout: FarmLayout,
    state: GameState,
    dt: number,
    elapsed: number,
    reduced: boolean,
    onSpawnParticle: (p: Particle) => void,
  ): void {
    this.lastButterflyCooldownMult = getButterflyCooldownMultiplier(state.allRun);
    if (state.allRun.obeliskLevel < 3) {
      this.butterfly.active = false;
      return;
    }

    if (this.butterfly.active) {
      this.butterfly.x += this.butterfly.vx * dt;
      this.butterfly.phase += dt * 4.2;
      this.butterfly.y = this.butterfly.baseY + Math.sin(this.butterfly.phase) * 18;
      if (!reduced && Math.random() < Math.min(1, dt * 15)) {
        onSpawnParticle({
          x: this.butterfly.x,
          y: this.butterfly.y + 4,
          vx: (Math.random() - 0.5) * 12,
          vy: 10,
          size: 3,
          color: '#fff2b2',
          life: 0.4,
          maxLife: 0.4,
          gravity: 25,
        });
      }
      if (this.butterfly.x > layout.width + 36 || this.butterfly.x < -36) {
        this.butterfly.active = false;
        this.butterfly.cooldown = (40 + Math.random() * 28) * this.lastButterflyCooldownMult;
      } else {
        const flap = reduced ? 1 : 0.78 + 0.22 * Math.abs(Math.sin(elapsed * 14));
        const bw = Math.floor(34 * flap);
        const bh = 34;
        drawContactShadow(ctx, this.butterfly.x, this.butterfly.y + 18, 8, 3);
        ctx.drawImage(
          getSpriteCanvas('butterfly'),
          Math.floor(this.butterfly.x - bw / 2),
          Math.floor(this.butterfly.y - bh / 2),
          bw,
          bh,
        );
      }
    } else {
      this.butterfly.cooldown -= dt;
      if (this.butterfly.cooldown <= 0 && layout.width > 100) {
        const fromLeft = Math.random() < 0.5;
        this.butterfly.active = true;
        this.butterfly.x = fromLeft ? -18 : layout.width + 18;
        this.butterfly.vx = fromLeft ? 34 : -34;
        this.butterfly.baseY =
          layout.gridY + Math.random() * Math.max(40, layout.tileSize * 2.6);
        this.butterfly.y = this.butterfly.baseY;
        this.butterfly.phase = 0;
      }
    }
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
      // Dark outline & wooden arm
      ctx.fillStyle = '#332014';
      ctx.fillRect(-2, 0, 5, radius + 1);
      // Cream canvas sail with warm shadow lattice
      ctx.fillStyle = '#f7ebd4';
      ctx.fillRect(2, 5, 6, radius - 6);
      ctx.fillStyle = '#dec9a4';
      ctx.fillRect(6, 5, 2, radius - 6);
      // Crossbars on sail
      ctx.fillStyle = '#8f5b34';
      ctx.fillRect(2, 10, 6, 1);
      ctx.fillRect(2, 16, 6, 1);
      ctx.fillRect(-1, 1, 3, radius - 1);
    }

    // Center brass/wood hub
    ctx.fillStyle = '#332014';
    ctx.fillRect(-4, -4, 8, 8);
    ctx.fillStyle = '#e8b14a';
    ctx.fillRect(-3, -3, 6, 6);
    ctx.fillStyle = '#fff2b2';
    ctx.fillRect(-2, -2, 2, 2);
    ctx.restore();
  }
}
