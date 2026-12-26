import { Cog, RefreshCw, X } from 'lucide-react';
import { GOOD_ORDER, GOODS } from '../../../engine/config';
import { formatDuration, formatNumber } from '../../../engine/format';
import {
  getMillQueueCap,
  getMillSpeedMultiplier,
  getResourceAmount,
} from '../../../engine/simulation';
import type { GameState, GoodId } from '../../../engine/types';
import { ProgressBar } from '../../shared/ProgressBar';
import { getResourceMeta } from '../../shared/resourceMeta';

interface MillCraftViewProps {
  state: GameState;
  unlockedGoods: GoodId[];
  onSelectRecipe: (slotId: number, recipeId: GoodId) => void;
  onQueueBatch: (slotId: number, batches: number) => void;
  onCancelQueue: (slotId: number) => void;
  onToggleAutoLoop: (slotId: number) => void;
}

export function MillCraftView({
  state,
  unlockedGoods,
  onSelectRecipe,
  onQueueBatch,
  onCancelQueue,
  onToggleAutoLoop,
}: MillCraftViewProps) {
  const { currentRun, allRun } = state;
  const reduced = state.settings.reducedMotion;
  const queueCap = getMillQueueCap(allRun);
  const speed = getMillSpeedMultiplier(state);
  const canAutoLoop = allRun.workshopLevels.auto_mill_loop > 0;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between px-1 text-[11px] font-extrabold text-[#f2dfb8]">
        <span>
          Réserves permanentes ({unlockedGoods.length}/{GOOD_ORDER.length})
        </span>
        <span className="tabular-nums text-[#ffd275]">Vitesse ×{speed.toFixed(2)}</span>
      </div>
      <div className="bg-[#291b10]/85 border border-[#7a522a]/70 rounded-lg px-2.5 py-1 text-[10px] font-bold text-[#e6cca4] text-center">
        Stocks moulus &amp; fournées en cours conservés à chaque Ascension
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {unlockedGoods.map((goodId) => {
          const g = GOODS[goodId];
          return (
            <div
              key={goodId}
              className="bg-[#fcf5e6] border-2 border-[#cbb187] rounded-xl px-2.5 py-1.5 flex items-center justify-between"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="w-3 h-3 rounded-sm border border-[#3a2618] shrink-0"
                  style={{ backgroundColor: g.color }}
                />
                <span className="text-xs font-extrabold text-[#3a2618] truncate">{g.name}</span>
              </div>
              <span className="text-sm font-black tabular-nums text-[#4e341e]">
                {formatNumber(currentRun.goods[goodId])}
              </span>
            </div>
          );
        })}
      </div>

      {currentRun.millSlots.map((slot) => {
        const recipe = slot.recipeId ? GOODS[slot.recipeId] : null;
        const inputStock = recipe ? getResourceAmount(currentRun, recipe.inputId) : 0;
        const maxAffordable = recipe ? Math.floor(inputStock / recipe.inputAmount) : 0;
        const space = Math.max(0, queueCap - slot.queued);
        const canAdd = Math.min(maxAffordable, space);
        const pct =
          recipe && slot.queued > 0 ? Math.min(1, slot.progress / recipe.craftSeconds) : 0;
        const recipeSpeed = recipe ? getMillSpeedMultiplier(state, recipe.id) : speed;
        const remainingSeconds =
          recipe && slot.queued > 0 ? (recipe.craftSeconds - slot.progress) / recipeSpeed : 0;

        return (
          <div
            key={slot.id}
            className="bg-[#fcf5e6] border-2 border-[#cbb187] rounded-xl p-2.5 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Cog
                  className={`w-4 h-4 text-[#8c5918] ${
                    slot.queued > 0 && !reduced ? 'animate-spin' : ''
                  }`}
                />
                <span className="text-xs font-extrabold text-[#3a2618]">
                  Meule #{slot.id + 1}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {canAutoLoop && (
                  <button
                    type="button"
                    onClick={() => onToggleAutoLoop(slot.id)}
                    className={`px-2 py-0.5 rounded-lg border text-[11px] font-extrabold flex items-center gap-1 transition ${
                      slot.autoLoop
                        ? 'bg-[#5c9442] border-[#396127] text-white'
                        : 'bg-[#efe2c8] border-[#cbb187] text-[#5c422c]'
                    }`}
                  >
                    <RefreshCw className="w-3 h-3" />
                    Auto
                  </button>
                )}
                <span className="text-[11px] font-extrabold tabular-nums bg-[#efe2c8] rounded-md px-1.5 py-0.5 text-[#5c422c]">
                  File {slot.queued}/{queueCap}
                </span>
                {slot.queued > 0 && (
                  <button
                    type="button"
                    onClick={() => onCancelQueue(slot.id)}
                    title="Annuler la file et récupérer les ingrédients"
                    aria-label={`Annuler la file de la meule ${slot.id + 1}`}
                    className="w-6 h-6 rounded-md border border-[#b86d5c] bg-[#f7ded9] hover:bg-[#f2cac2] text-[#7d2414] flex items-center justify-center active:scale-95 transition"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Recipe selector pills */}
            <div className="flex flex-wrap gap-1.5">
              {unlockedGoods.map((goodId) => {
                const g = GOODS[goodId];
                const selected = slot.recipeId === goodId;
                const readyToCraft =
                  getResourceAmount(currentRun, g.inputId) >= g.inputAmount;
                return (
                  <button
                    key={goodId}
                    type="button"
                    onClick={() => onSelectRecipe(slot.id, goodId)}
                    className={`relative min-h-[30px] px-2.5 rounded-lg border-2 text-xs font-extrabold transition ${
                      selected
                        ? 'bg-[#6c9a4b] border-[#3d5e27] text-white'
                        : 'bg-[#f5ead4] border-[#d2bc95] text-[#4e341e] hover:bg-[#fffaf0]'
                    }`}
                  >
                    {g.name}
                    {readyToCraft && !selected && (
                      <span className="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-[#5c9442] align-middle" />
                    )}
                  </button>
                );
              })}
            </div>

            {recipe && (
              <>
                <div className="flex items-center justify-between text-[11px] text-[#6e5034] tabular-nums">
                  <span>
                    <strong className="text-[#3a2618]">
                      {recipe.inputAmount} {getResourceMeta(recipe.inputId).name}
                    </strong>{' '}
                    • {formatNumber(inputStock)} dispo
                  </span>
                  <span className="font-bold">
                    {slot.queued > 0
                      ? formatDuration(remainingSeconds)
                      : formatDuration(recipe.craftSeconds / recipeSpeed)}
                  </span>
                </div>

                <ProgressBar
                  percent={Math.round(pct * 100)}
                  trackClassName="h-2.5 bg-[#e5d4b3] rounded-full overflow-hidden border border-[#bfa57a]"
                  fillClassName="h-full bg-[#d98a36] transition-all duration-150"
                />

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={canAdd < 1}
                    onClick={() => onQueueBatch(slot.id, 1)}
                    className="min-h-[40px] rounded-xl border-2 border-[#396127] bg-[#5c9442] text-white text-xs font-extrabold disabled:bg-[#e3d4b8] disabled:border-[#c4b08e] disabled:text-[#8c7558] active:scale-95 transition"
                  >
                    Lancer +1
                  </button>
                  <button
                    type="button"
                    disabled={canAdd < 1}
                    onClick={() => onQueueBatch(slot.id, canAdd)}
                    className="min-h-[40px] rounded-xl border-2 border-[#8c5918] bg-[#e09f3e] text-[#2b1a0c] text-xs font-extrabold disabled:bg-[#e3d4b8] disabled:border-[#c4b08e] disabled:text-[#8c7558] active:scale-95 transition"
                  >
                    Remplir (+{canAdd})
                  </button>
                </div>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
