import type { BuyMode } from '../engine/types';

interface BuyModeToggleProps {
  mode: BuyMode;
  onChange: (mode: BuyMode) => void;
}

const MODES: ReadonlyArray<{ id: BuyMode; label: string }> = [
  { id: '1', label: '×1' },
  { id: '5', label: '×5' },
  { id: 'max', label: 'Max' },
];

export function BuyModeToggle({ mode, onChange }: BuyModeToggleProps) {
  return (
    <div
      role="group"
      aria-label="Quantité d’achat"
      className="ui-well inline-flex items-center p-0.5 gap-0.5"
    >
      {MODES.map((m) => {
        const active = mode === m.id;
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => onChange(m.id)}
            aria-pressed={active}
            className={`min-h-[28px] px-2.5 rounded-[calc(var(--ui-btn-radius)-3px)] text-[11px] font-black transition active:scale-95 ${
              active
                ? 'bg-gradient-to-b from-[#f2ba49] to-[#c97e1c] text-[#241104] shadow-xs'
                : 'text-[var(--ui-text-sub)] hover:text-[var(--ui-text-main)]'
            }`}
          >
            {m.label}
          </button>
        );
      })}
    </div>
  );
}
