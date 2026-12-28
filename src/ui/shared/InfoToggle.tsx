interface InfoToggleProps {
  open: boolean;
  onToggle: () => void;
  label?: string;
}

/**
 * Compact "!" toggle button so screens stay zero-blabla by default
 * while keeping optional explanations 1 tap away.
 */
export function InfoToggle({ open, onToggle, label = 'Infos' }: InfoToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-label={label}
      title={label}
      className={`w-6 h-6 rounded-[2px] border-2 border-[#24160d] text-[11px] font-black leading-none flex items-center justify-center shrink-0 active:scale-90 transition ${
        open
          ? 'bg-[#24160d] text-[#e4d1af]'
          : 'bg-[var(--ui-well-bg)] text-[#24160d] hover:brightness-95'
      }`}
    >
      !
    </button>
  );
}
