import { getActiveItemIconUrl } from '../canvas/menuIcons';
import { ACTIVE_ITEM_ORDER, ACTIVE_ITEMS } from '../engine/config';
import { formatCountdown } from '../engine/format';
import {
  canActivateItem,
  getItemDurationSeconds,
  getItemStock,
  isItemActive,
  isSatchelUnlocked,
} from '../engine/simulation';
import type { ActiveItemId, GameState } from '../engine/types';

interface ActiveItemRailProps {
  state: GameState;
  onActivateItem: (id: ActiveItemId) => void;
}

/**
 * Compact horizontal bar of consumable items directly at thumb reach at the bottom of the Farm.
 * Only shows items in stock or currently active.
 */
export function ActiveItemRail({ state, onActivateItem }: ActiveItemRailProps) {
  if (!isSatchelUnlocked(state)) return null;

  const ownedItems = ACTIVE_ITEM_ORDER.filter(
    (id) => getItemStock(state, id) > 0 || isItemActive(state, id),
  );
  if (ownedItems.length === 0) return null;

  const reduced = state.settings.reducedMotion;

  return (
    <aside
      aria-label="Objets consommables"
      className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-1.5 py-1 rounded-xl bg-[#26160c]/82 border border-[#6e4526]/80 backdrop-blur-[1px] shadow-lg"
    >
      {ownedItems.map((id) => {
        const cfg = ACTIVE_ITEMS[id];
        const active = isItemActive(state, id);
        const ready = canActivateItem(state, id);
        const stock = getItemStock(state, id);
        const activeLeft = Math.ceil(state.itemActiveTimers[id]);
        const progress = active
          ? Math.max(0, Math.min(1, state.itemActiveTimers[id] / getItemDurationSeconds(state, id)))
          : 0;

        return (
          <button
            key={id}
            type="button"
            disabled={!ready}
            onClick={() => onActivateItem(id)}
            aria-label={
              active
                ? `${cfg.name} actif (${formatCountdown(activeLeft)}), stock ×${stock}`
                : `Utiliser ${cfg.name} (×${stock})`
            }
            title={
              active
                ? `${cfg.name} — ${formatCountdown(activeLeft)} restant${ready ? ' (cliquer pour prolonger)' : ''}`
                : `${cfg.name} (×${stock}) — ${cfg.description}`
            }
            className={`ui-btn relative w-[44px] h-[44px] p-1 flex flex-col items-center justify-center gap-0.5 leading-none disabled:opacity-55 ${
              active
                ? 'ui-btn-amber ring-2 ring-[#fff2a6]'
                : ready
                  ? `ui-btn-buy ${reduced ? '' : 'animate-badge-ring'}`
                  : 'ui-btn-wood'
            }`}
          >
            {stock > 0 && active && (
              <span className="absolute -top-1.5 -right-1.5 px-1 rounded bg-[#236132] border border-[#8cf578] text-[8px] font-black text-[#e8ffea] tabular-nums leading-tight">
                ×{stock}
              </span>
            )}

            <img
              src={getActiveItemIconUrl(id)}
              alt=""
              aria-hidden="true"
              className="w-6 h-6 pixelated drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]"
            />

            <span className="text-[8.5px] font-black tabular-nums">
              {active ? formatCountdown(activeLeft) : `×${stock}`}
            </span>

            {active && (
              <div className="w-full h-[3px] rounded-full bg-black/50 overflow-hidden">
                <div
                  className="h-full bg-[#fff2a6] transition-all duration-150"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
            )}
          </button>
        );
      })}
    </aside>
  );
}
