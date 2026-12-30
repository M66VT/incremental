/** Particle, ring and floating-text primitives shared by the field and the boss arena. */
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  w: number;
  h: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface Ring {
  x: number;
  y: number;
  maxRadius: number;
  color: string;
  lineWidth: number;
  life: number;
  maxLife: number;
}

interface DriftingText {
  x: number;
  y: number;
  vx: number;
  vy: number;
  drag: number; // smooth exponential deceleration (no jerky bounce)
  life: number;
}

/** Ages every item and drops the expired ones. */
export function stepLifetimes(items: Array<{ life: number }>, dt: number): void {
  for (let i = items.length - 1; i >= 0; i--) {
    items[i].life -= dt;
    if (items[i].life <= 0) items.splice(i, 1);
  }
}

export function stepParticles(particles: Particle[], dt: number): void {
  stepLifetimes(particles, dt);
  for (const p of particles) {
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vrot * dt;
  }
}

/** Smooth ease-out glide for floating numbers. */
export function stepDriftingTexts(texts: DriftingText[], dt: number): void {
  stepLifetimes(texts, dt);
  for (const t of texts) {
    const damp = Math.exp(-t.drag * dt);
    t.vx *= damp;
    t.vy *= damp;
    t.x += t.vx * dt;
    t.y += t.vy * dt;
  }
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  if (particles.length === 0) return;
  ctx.save();
  for (const p of particles) {
    ctx.globalAlpha = Math.min(1, (p.life / p.maxLife) * 1.4);
    ctx.fillStyle = p.color;
    // Turned back by hand: one save per particle costs more than the drawing itself
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.rotate(-p.rot);
    ctx.translate(-p.x, -p.y);
  }
  ctx.restore();
}
