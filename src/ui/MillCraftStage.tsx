import { useEffect, useRef } from 'react';

interface MillCraftStageProps {
  flourActive: boolean;
  flourRunning: boolean;
  flourProgress: number; // 0..1
  breadActive: boolean;
  breadRunning: boolean;
  breadProgress: number; // 0..1
  speedMultiplier: number;
  reducedMotion: boolean;
}

function stationLabel(active: boolean, running: boolean): string {
  return running ? 'En marche' : active ? 'En attente' : 'Arrêt';
}

/**
 * Animated Neo-Pixel Art crafting diorama for the Mill HUD:
 * - Left: Grain hopper + rotating carved millstone + falling wheat + golden flour puff.
 * - Right: Stone baker's oven + crackling embers + rising golden bread loaf + steam wisps.
 */
export function MillCraftStage({
  flourActive,
  flourRunning,
  flourProgress,
  breadActive,
  breadRunning,
  breadProgress,
  speedMultiplier,
  reducedMotion,
}: MillCraftStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({
    flourRunning,
    flourProgress,
    breadRunning,
    breadProgress,
    speedMultiplier,
    reducedMotion,
  });
  propsRef.current = {
    flourRunning,
    flourProgress,
    breadRunning,
    breadProgress,
    speedMultiplier,
    reducedMotion,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 240;
    const H = 82;
    canvas.width = W;
    canvas.height = H;
    ctx.imageSmoothingEnabled = false;

    let rafId = 0;
    let angle = 0;
    let clock = 0;
    let lastTs = performance.now();

    const draw = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      const p = propsRef.current;

      if (!p.reducedMotion) {
        clock += dt;
        if (p.flourRunning) {
          angle += dt * 2.1 * p.speedMultiplier;
        }
      }

      // Warm rustic timber interior backdrop
      ctx.fillStyle = '#2a1a10';
      ctx.fillRect(0, 0, W, H);
      // Horizontal wood planks
      ctx.fillStyle = '#362114';
      for (let y = 0; y < H; y += 14) {
        ctx.fillRect(0, y, W, 12);
      }
      // Stone mill floor
      ctx.fillStyle = '#4f463e';
      ctx.fillRect(0, H - 14, W, 14);
      ctx.fillStyle = '#63594f';
      ctx.fillRect(0, H - 14, W, 2);
      // Center divider beam
      ctx.fillStyle = '#1f120b';
      ctx.fillRect(119, 0, 2, H - 14);

      // ============================================
      // LEFT STATION: MEULE A GRAIN (Wheat -> Flour)
      // ============================================
      const mx = 58;
      const my = 48;

      // Wooden grain hopper above millstone
      ctx.fillStyle = '#7d4a22';
      ctx.beginPath();
      ctx.moveTo(mx - 16, 8);
      ctx.lineTo(mx + 16, 8);
      ctx.lineTo(mx + 7, 22);
      ctx.lineTo(mx - 7, 22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#291408';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Golden wheat pile inside hopper
      ctx.fillStyle = '#f2be42';
      ctx.fillRect(mx - 12, 9, 24, 4);
      ctx.fillStyle = '#ffe894';
      ctx.fillRect(mx - 8, 9, 14, 2);

      // Falling wheat grains into millstone when grinding
      if (p.flourRunning) {
        for (let i = 0; i < 4; i++) {
          const phase = ((clock * 2.6 * p.speedMultiplier + i * 0.25) % 1);
          const gy = Math.round(22 + phase * 12);
          const gx = mx + ((i % 2 === 0 ? -2 : 2) * (i < 2 ? 1 : 0));
          ctx.fillStyle = i % 2 === 0 ? '#ffe478' : '#e6a52e';
          ctx.fillRect(gx, gy, 2, 3);
        }
      }

      // Stone base pedestal
      ctx.fillStyle = '#5c534a';
      ctx.fillRect(mx - 24, my + 10, 48, 10);
      ctx.fillStyle = '#756b60';
      ctx.fillRect(mx - 22, my + 10, 44, 3);

      // Rotating carved millstone
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(angle);
      // Outer stone wheel
      ctx.fillStyle = '#9e9487';
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2b241d';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Inner bevel
      ctx.fillStyle = '#bfb5a6';
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      // Carved stone grooves (4 spokes + diagonal notches)
      ctx.fillStyle = '#756b5e';
      ctx.fillRect(-13, -1.5, 26, 3);
      ctx.fillRect(-1.5, -13, 3, 26);
      // Hub iron bolt
      ctx.fillStyle = '#42362d';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.flourRunning ? '#ffe478' : '#8a7f73';
      ctx.fillRect(-1.5, -1.5, 3, 3);
      ctx.restore();

      // Flour chute + burlap sack on the right of the millstone
      ctx.fillStyle = '#8c5627';
      ctx.fillRect(mx + 14, my + 4, 16, 4);
      // Sack
      ctx.fillStyle = '#d9b578';
      ctx.fillRect(mx + 26, my + 6, 14, 14);
      ctx.fillStyle = '#f5dfb0';
      ctx.fillRect(mx + 28, my + 8, 10, 10);
      // Flour dust puffs bursting into sack when active
      if (p.flourRunning) {
        for (let i = 0; i < 5; i++) {
          const ph = ((clock * 2.2 * p.speedMultiplier + i * 0.2) % 1);
          const fx = Math.round(mx + 24 + ph * 10);
          const fy = Math.round(my + 6 - Math.sin(ph * Math.PI) * 7 + (i % 2) * 2);
          ctx.fillStyle = i % 2 === 0 ? '#fff9e6' : '#f7e4b2';
          ctx.fillRect(fx, fy, 2, 2);
        }
      }

      // Station status badge (left)
      ctx.fillStyle = p.flourRunning ? '#42b850' : '#6e5846';
      ctx.fillRect(8, 8, 6, 6);

      // ============================================
      // RIGHT STATION: FOUR DU MOULIN (Flour -> Bread)
      // ============================================
      const ox = 180;
      const oy = 48;

      // Chimney stack
      ctx.fillStyle = '#695f56';
      ctx.fillRect(ox - 7, 4, 14, 16);
      ctx.fillStyle = '#85796e';
      ctx.fillRect(ox - 5, 4, 10, 14);

      // Rising chimney steam/smoke wisps when baking
      if (p.breadRunning) {
        for (let i = 0; i < 3; i++) {
          const ph = ((clock * 1.4 + i * 0.33) % 1);
          const sy = Math.round(6 - ph * 6);
          const sx = Math.round(ox - 2 + Math.sin(clock * 3 + i) * 3);
          ctx.fillStyle = 'rgba(255, 245, 220, 0.65)';
          ctx.fillRect(sx, Math.max(0, sy), 3, 2);
        }
      }

      // Stone oven dome
      ctx.fillStyle = '#756a60';
      ctx.beginPath();
      ctx.arc(ox, oy + 2, 24, Math.PI, 0);
      ctx.lineTo(ox + 24, oy + 20);
      ctx.lineTo(ox - 24, oy + 20);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#29211b';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Brick highlights on dome
      ctx.fillStyle = '#918579';
      ctx.fillRect(ox - 18, oy - 6, 8, 4);
      ctx.fillRect(ox + 6, oy - 8, 9, 4);
      ctx.fillRect(ox - 8, oy - 14, 10, 4);

      // Oven hearth opening
      ctx.fillStyle = p.breadRunning ? '#4a1808' : '#241712';
      ctx.beginPath();
      ctx.arc(ox, oy + 12, 11, Math.PI, 0);
      ctx.lineTo(ox + 11, oy + 19);
      ctx.lineTo(ox - 11, oy + 19);
      ctx.closePath();
      ctx.fill();

      // Animated fire glow & rising golden bread loaf inside oven
      if (p.breadRunning) {
        const flicker = Math.sin(clock * 14) * 0.15 + 0.85;
        ctx.fillStyle = `rgba(255, 130, 30, ${0.42 * flicker})`;
        ctx.beginPath();
        ctx.arc(ox, oy + 13, 13, Math.PI, 0);
        ctx.fill();

        // Embers along bottom
        for (let i = -8; i <= 8; i += 4) {
          const hot = Math.sin(clock * 10 + i) > 0;
          ctx.fillStyle = hot ? '#ffe066' : '#f25c19';
          ctx.fillRect(ox + i, oy + 16, 3, 2);
        }

        // Golden loaf puffing up with breadProgress!
        const rise = Math.round(p.breadProgress * 3);
        ctx.fillStyle = '#d98424';
        ctx.fillRect(ox - 7, oy + 11 - rise, 14, 5 + rise);
        ctx.fillStyle = '#f7c552';
        ctx.fillRect(ox - 5, oy + 10 - rise, 10, 3);
      } else {
        // Resting cold loaf silhouette / dim hearth
        ctx.fillStyle = '#523b2c';
        ctx.fillRect(ox - 5, oy + 13, 10, 4);
      }

      // Station status badge (right)
      ctx.fillStyle = p.breadRunning ? '#f59c24' : '#6e5846';
      ctx.fillRect(128, 8, 6, 6);

      if (!p.reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion]);

  return (
    <div className="relative rounded-xl overflow-hidden border-2 border-[#3b2210] bg-[#24160d] shadow-inner">
      <canvas
        ref={canvasRef}
        className="w-full h-[88px] block pixelated"
        aria-label="Animation du Moulin : Meule à Grain et Four à Pain"
      />
      <div className="pointer-events-none absolute inset-x-0 top-1 flex justify-between px-4 text-[9px] font-black uppercase tracking-wider drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
        <span className={flourRunning ? 'text-[#aef598]' : 'text-[#bfa895]'}>
          Meule • {stationLabel(flourActive, flourRunning)}
        </span>
        <span className={breadRunning ? 'text-[#ffd878]' : 'text-[#bfa895]'}>
          Four • {stationLabel(breadActive, breadRunning)}
        </span>
      </div>
    </div>
  );
}
