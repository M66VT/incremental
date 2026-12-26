import { useState } from 'react';
import { Cog, Hammer } from 'lucide-react';
import { haptics } from '../../audio/haptics';
import { GOOD_ORDER, GOODS } from '../../engine/config';
import {
  canMillAnythingIdle,
  hasAnyWorkshopAffordable,
  isFairCompleted,
} from '../../engine/simulation';
import type { GameState, GoodId, WorkshopUpgradeId } from '../../engine/types';
import { SubTabBar } from '../shared/SubTabBar';
import { useBuyPop } from '../shared/useBuyPop';
import { MillAtelierView } from './mill/MillAtelierView';
import { MillCraftView } from './mill/MillCraftView';

interface MillTabProps {
  state: GameState;
  onSelectRecipe: (slotId: number, recipeId: GoodId) => void;
  onQueueBatch: (slotId: number, batches: number) => void;
  onCancelQueue: (slotId: number) => void;
  onToggleAutoLoop: (slotId: number) => void;
  onBuyWorkshop: (id: WorkshopUpgradeId) => void;
}

type MillSubTab = 'craft' | 'atelier';

export function MillTab({
  state,
  onSelectRecipe,
  onQueueBatch,
  onCancelQueue,
  onToggleAutoLoop,
  onBuyWorkshop,
}: MillTabProps) {
  const atelierBadge = hasAnyWorkshopAffordable(state);
  const craftBadge = canMillAnythingIdle(state);
  const [subTab, setSubTab] = useState<MillSubTab>(() =>
    !atelierBadge && craftBadge ? 'craft' : 'atelier',
  );

  const { currentRun, allRun } = state;
  const reduced = state.settings.reducedMotion;
  const { poppedId, triggerPop } = useBuyPop(reduced);
  const unlockedGoods = GOOD_ORDER.filter((id) => isFairCompleted(allRun, GOODS[id].requiresFair));

  const handleBuyWorkshop = (id: WorkshopUpgradeId) => {
    onBuyWorkshop(id);
    haptics.special(!reduced);
    triggerPop(id);
  };

  return (
    <div className="space-y-2 pb-2">
      <SubTabBar
        tone="amber"
        activeId={subTab}
        onChange={setSubTab}
        tabs={[
          {
            id: 'atelier',
            label: 'Atelier Permanent',
            icon: <Hammer className="w-3.5 h-3.5" />,
            hasBadge: atelierBadge,
          },
          {
            id: 'craft',
            label: `Meules (${currentRun.millSlots.length})`,
            icon: (
              <Cog
                className={`w-3.5 h-3.5 ${
                  currentRun.millSlots.some((s) => s.queued > 0) && !reduced ? 'animate-spin' : ''
                }`}
              />
            ),
            hasBadge: craftBadge,
          },
        ]}
      />

      {subTab === 'atelier' ? (
        <MillAtelierView
          state={state}
          unlockedGoods={unlockedGoods}
          poppedId={poppedId}
          onBuyWorkshop={handleBuyWorkshop}
        />
      ) : (
        <MillCraftView
          state={state}
          unlockedGoods={unlockedGoods}
          onSelectRecipe={onSelectRecipe}
          onQueueBatch={onQueueBatch}
          onCancelQueue={onCancelQueue}
          onToggleAutoLoop={onToggleAutoLoop}
        />
      )}
    </div>
  );
}
