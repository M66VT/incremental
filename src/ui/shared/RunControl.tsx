import { Play, Square } from 'lucide-react';

export type RunStatus = 'running' | 'waiting' | 'stopped';

const STATUS_STYLE: Record<RunStatus, { text: string; dot: string }> = {
  running: { text: 'text-[#1f6118]', dot: 'bg-[#3f9c26]' },
  waiting: { text: 'text-[#8a4a08]', dot: 'bg-[#d9861a]' },
  stopped: { text: 'text-[var(--ui-text-sub)]', dot: 'bg-[#24160d]/35' },
};

/** Current state of an automation. Kept apart from the button so state and action never mix. */
export function RunStatusLabel({ status, label }: { status: RunStatus; label: string }) {
  const style = STATUS_STYLE[status];
  return (
    <span
      className={`inline-flex items-center gap-1 text-[10px] font-black tabular-nums leading-tight ${style.text}`}
    >
      <span aria-hidden="true" className={`w-2 h-2 rounded-full shrink-0 ${style.dot}`} />
      <span>{label}</span>
    </span>
  );
}

interface RunToggleButtonProps {
  active: boolean;
  startLabel: string;
  stopLabel: string;
  /** What is being started or stopped, for screen readers. */
  target: string;
  className?: string;
  onToggle: () => void;
}

/** The label and icon always describe what a tap will do, never the current state. */
export function RunToggleButton({
  active,
  startLabel,
  stopLabel,
  target,
  className = '',
  onToggle,
}: RunToggleButtonProps) {
  const Icon = active ? Square : Play;
  const label = active ? stopLabel : startLabel;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={`${label} : ${target}`}
      className={`ui-btn flex items-center justify-center gap-1 ${
        active ? 'ui-btn-wood' : 'ui-btn-buy'
      } ${className}`}
    >
      <Icon className="w-3 h-3 fill-current shrink-0" aria-hidden="true" />
      <span className="truncate">{label}</span>
    </button>
  );
}
