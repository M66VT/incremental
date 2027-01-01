import { getPearlIconUrl } from '../../canvas/menuIcons';
import { formatNumber } from '../../engine/format';
import { canPayPearlLock, getPearlLockPrice } from '../../engine/simulation';
import type { GameState, PearlLockId } from '../../engine/types';

interface PearlOpenButtonProps {
  target: string;
  price: number;
  affordable: boolean;
  className: string;
  onOpen: () => void;
}

/** Pearls open it once and for all. */
export function PearlOpenButton({ target, price, affordable, className, onOpen }: PearlOpenButtonProps) {
  return (
    <button
      type="button"
      disabled={!affordable}
      onClick={onOpen}
      aria-label={`Ouvrir : ${target}, ${price} Perles`}
      className={`ui-btn text-[11px] flex items-center justify-center gap-1 tabular-nums ${className} ${
        affordable ? 'ui-btn-pearl' : 'ui-btn-muted'
      }`}
    >
      <span>Ouvrir</span>
      <img src={getPearlIconUrl()} alt="" aria-hidden="true" className="w-4 h-4 pixelated" />
      <span>{formatNumber(price)}</span>
    </button>
  );
}

interface PearlLockRowProps {
  state: GameState;
  id: PearlLockId;
  name: string;
  effect?: string;
  iconUrl: string;
  onOpen: (id: PearlLockId) => boolean;
}

/** Stands in for an upgrade that still waits for Pearls. */
export function PearlLockRow({ state, id, name, effect, iconUrl, onOpen }: PearlLockRowProps) {
  const price = getPearlLockPrice(state, id);
  if (price === null) return null;
  return (
    <div className="ui-card px-2.5 py-2 flex items-center gap-2.5">
      <img src={iconUrl} alt="" aria-hidden="true" className="w-7 h-7 pixelated shrink-0" />
      <div className="flex-1 min-w-0 leading-[1.3]">
        <div className="truncate text-[11.5px] font-black text-[var(--ui-text-main)]">{name}</div>
        {effect && <div className="text-[10px] font-bold text-[var(--ui-text-sub)]">{effect}</div>}
      </div>
      <PearlOpenButton
        target={name}
        price={price}
        affordable={canPayPearlLock(state, id)}
        className="h-10 px-2.5 shrink-0"
        onOpen={() => onOpen(id)}
      />
    </div>
  );
}
