import { Cog, RefreshCw } from 'lucide-react';
import { CROPS, GOODS } from '../../engine/config';
import { formatDuration, formatNumber } from '../../engine/format';
import {
  getMillQueueCap,
  getMillSpeedMultiplier,
  getResourceAmount,
  isFairCompleted,
} from '../../engine/simulation';
import type { CropId, GameState, GoodId } from '../../engine/types';

interface MillTabProps {
  state: GameState;
  onSelectRecipe: (slotId: number, recipeId: GoodId) => void;
  onQueueBatch: (slotId: number, batches: number) => void;
  onToggleAutoLoop: (slotId: number) => void;
}

const GOOD_ORDER: GoodId[] = ['flour', 'bread', 'cider', 'jam'];

function getResourceName(id: CropId | GoodId): string {
  if (id in CROPS) return CROPS[id as CropId].name;
  return GOODS[id as GoodId].name;
}

export function MillTab({
  state,
  onSelectRecipe,
  onQueueBatch,
  onToggleAutoLoop,
}: MillTabProps) {
  const { currentRun, allRun } = state;
  const unlockedGoods = GOOD_ORDER.filter((id) => isFairCompleted(allRun, GOODS[id].requiresFair));
  const queueCap = getMillQueueCap(currentRun);
  const speed = getMillSpeedMultiplier(state);
  const canAutoLoop = allRun.almanacLevels.auto_mill_loop > 0;

  return (
    <div className="space-y-3 pb-3">
      {/* Stock of processed goods */}
      <section aria-label="Réserves du Moulin">
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6e5034] mb-1.5">
          Réserves transformées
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
      </section>

      {/* Mill Slots */}
      <section aria-label="Meules du Moulin" className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6e5034]">
            Atelier du Moulin ({currentRun.millSlots.length} meule{currentRun.millSlots.length > 1 ? 's' : ''})
          </span>
          <span className="text-[11px] font-bold text-[#7d6245] tabular-nums">
            Vitesse ×{speed.toFixed(2)}
          </span>
        </div>

        {currentRun.millSlots.map((slot) => {
          const recipe = slot.recipeId ? GOODS[slot.recipeId] : null;
          const inputStock = recipe ? getResourceAmount(currentRun, recipe.inputId) : 0;
          const maxAffordable = recipe ? Math.floor(inputStock / recipe.inputAmount) : 0;
          const space = Math.max(0, queueCap - slot.queued);
          const canAdd = Math.min(maxAffordable, space);
          const pct = recipe && slot.queued > 0 ? Math.min(1, slot.progress / recipe.craftSeconds) : 0;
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
                      slot.queued > 0 && !state.settings.reducedMotion ? 'animate-spin' : ''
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
                </div>
              </div>

              {/* Recipe selector pills */}
              <div className="flex flex-wrap gap-1.5">
                {unlockedGoods.map((goodId) => {
                  const g = GOODS[goodId];
                  const selected = slot.recipeId === goodId;
                  return (
                    <button
                      key={goodId}
                      type="button"
                      onClick={() => onSelectRecipe(slot.id, goodId)}
                      className={`min-h-[34px] px-2.5 rounded-lg border-2 text-xs font-extrabold transition ${
                        selected
                          ? 'bg-[#6c9a4b] border-[#3d5e27] text-white'
                          : 'bg-[#f5ead4] border-[#d2bc95] text-[#4e341e] hover:bg-[#fffaf0]'
                      }`}
                    >
                      {g.name}
                    </button>
                  );
                })}
              </div>

              {recipe && (
                <>
                  <div className="flex items-center justify-between text-[11px] text-[#6e5034]">
                    <span>
                      Coût :{' '}
                      <strong className="text-[#3a2618]">
                        {recipe.inputAmount} {getResourceName(recipe.inputId)}
                      </strong>{' '}
                      (dispo : {formatNumber(inputStock)})
                    </span>
                    <span className="tabular-nums font-bold">
                      {slot.queued > 0
                        ? formatDuration(remainingSeconds)
                        : formatDuration(recipe.craftSeconds / recipeSpeed)}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="h-2.5 bg-[#e5d4b3] rounded-full overflow-hidden border border-[#bfa57a]">
                    <div
                      className="h-full bg-[#d98a36] transition-all duration-150"
                      style={{ width: `${Math.round(pct * 100)}%` }}
                    />
                  </div>

                  {/* Queue controls */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={canAdd < 1}
                      onClick={() => onQueueBatch(slot.id, 1)}
                      className="min-h-[42px] rounded-xl border-2 border-[#396127] bg-[#5c9442] text-white text-xs font-extrabold disabled:bg-[#e3d4b8] disabled:border-[#c4b08e] disabled:text-[#8c7558] active:scale-95 transition"
                    >
                      Lancer +1
                    </button>
                    <button
                      type="button"
                      disabled={canAdd < 1}
                      onClick={() => onQueueBatch(slot.id, canAdd)}
                      className="min-h-[42px] rounded-xl border-2 border-[#8c5918] bg-[#e09f3e] text-[#2b1a0c] text-xs font-extrabold disabled:bg-[#e3d4b8] disabled:border-[#c4b08e] disabled:text-[#8c7558] active:scale-95 transition"
                    >
                      Remplir (+{canAdd})
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
