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
      className="inline-flex items-center rounded-md border-2 border-[#29170b] bg-[#1a100a] p-0.5 gap-0.5 shadow-xs"
    >
      {MODES.map((m) => {
        const active = mode === m.id;
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => onChange(m.id)}
            aria-pressed={active}
            className={`px-2 py-0.5 rounded text-[10px] font-black transition active:scale-95 ${
              active
                ? 'bg-gradient-to-b from-[#f2ba49] to-[#c97e1c] text-[#241104] shadow-xs'
                : 'text-[#d9c3a5] hover:text-[#fff3dc]'
            }`}
          >
            {m.label}
          </button>
        );
      })}
    </div>
  );
}
