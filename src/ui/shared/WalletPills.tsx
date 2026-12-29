import { formatNumber } from '../../engine/format';
import type { GameState, MenuScreenId } from '../../engine/types';
import type { Popped } from '../hooks/usePopped';
import { SCREEN_WALLET, WALLET, type Spending } from '../wallet';

interface WalletPillsProps {
  screen: MenuScreenId;
  state: GameState;
  spent: Popped<Spending> | null;
}

/** Resources used by the open menu screen. A purchase shows its cost leaving the matching pill. */
export function WalletPills({ screen, state, spent }: WalletPillsProps) {
  const ids = SCREEN_WALLET[screen].filter((id) => WALLET[id].visible(state));
  const stacked = ids.length > 3; // Two short rows leave room for the title on narrow phones
  return (
    <div
      className={
        stacked
          ? `grid gap-0.5 shrink-0 ${ids.length > 4 ? 'grid-cols-3' : 'grid-cols-2'}`
          : 'flex items-center gap-1 shrink-0'
      }
    >
      {ids.map((id) => {
        const cost = spent?.value[id];
        return (
          <span
            key={id}
            title={WALLET[id].label}
            className={`ui-wallet-pill relative inline-flex items-center gap-1 px-1.5 text-[11px] font-black tabular-nums ${
              stacked ? 'h-[18px]' : 'h-6'
            }`}
          >
            <img
              src={WALLET[id].icon()}
              alt={WALLET[id].label}
              className="w-3.5 h-3.5 pixelated shrink-0"
            />
            <span>{formatNumber(WALLET[id].amount(state))}</span>
            {spent && cost !== undefined && (
              <span
                key={spent.seq}
                aria-hidden="true"
                className="animate-spend pointer-events-none absolute right-1 top-full text-[12px] font-black text-[#ffd98a]"
              >
                −{formatNumber(cost)}
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}
