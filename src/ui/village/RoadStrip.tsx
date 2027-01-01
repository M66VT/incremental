import { useRef } from 'react';
import { getVillageMaterialIconUrl } from '../../canvas/menuIcons';
import { ROAD_H, ROAD_W, drawRoad } from '../../canvas/village/road';
import { VILLAGE_MATERIAL_ORDER } from '../../engine/config';
import { formatDuration, formatNumber } from '../../engine/format';
import { hasDelivery } from '../../engine/simulation';
import type { GameState, VillageMaterialId } from '../../engine/types';
import { useCanvasLoop } from '../hooks/useCanvasLoop';

const BURST_MS = 450;

interface RoadStripProps {
  state: GameState;
  onTapGlint: () => boolean;
  onUnload: () => void;
}

function Materials({ amounts }: { amounts: Record<VillageMaterialId, number> }) {
  return VILLAGE_MATERIAL_ORDER.filter((id) => amounts[id] >= 1).map((id) => (
    <span key={id} className="inline-flex items-center gap-0.5">
      <img src={getVillageMaterialIconUrl(id)} alt="" aria-hidden="true" className="w-4 h-4 pixelated" />
      <span>{formatNumber(Math.floor(amounts[id]))}</span>
    </span>
  ));
}

/** The convoy at work on the Road. A glint shows now and then: tapping it strikes hard. */
export function RoadStrip({ state, onTapGlint, onUnload }: RoadStripProps) {
  const burstAt = useRef(-Infinity);
  const canvasRef = useCanvasLoop((ctx, clock) => {
    const burst = Math.max(0, 1 - (performance.now() - burstAt.current) / BURST_MS);
    drawRoad(ctx, { state, clock, burst: state.settings.reducedMotion ? 0 : burst });
  }, state.settings.reducedMotion);
  const { road, delivery } = state.village;

  return (
    <div className="space-y-1.5">
      <div className="relative">
        <button
          type="button"
          aria-label="Frapper l’éclat sur la Route"
          onClick={() => {
            if (onTapGlint()) burstAt.current = performance.now();
          }}
          className="block w-full"
        >
          <canvas ref={canvasRef} width={ROAD_W} height={ROAD_H} className="ui-scene block w-full pixelated" />
        </button>
        <span className="pointer-events-none absolute left-1.5 top-1.5 ui-wallet-pill px-1.5 h-5 inline-flex items-center gap-1 text-[10.5px] font-black tabular-nums">
          Étape {road.stage}
          <span className="opacity-70">/ {road.bestStage}</span>
        </span>
        <span className="pointer-events-none absolute right-1.5 top-1.5 ui-wallet-pill px-1.5 h-5 inline-flex items-center gap-1.5 text-[10.5px] font-black tabular-nums">
          <Materials amounts={road.load} />
          <span className="opacity-70">{formatDuration(road.supplies)}</span>
        </span>
      </div>
      {hasDelivery(state) && (
        <button
          type="button"
          onClick={onUnload}
          className="ui-btn ui-btn-buy w-full h-10 text-xs flex items-center justify-center gap-2 tabular-nums"
        >
          <span>Décharger</span>
          <Materials amounts={delivery} />
        </button>
      )}
    </div>
  );
}
