import type { ReactNode } from 'react';

interface ProgressBarProps {
  percent: number;
  trackClassName?: string;
  fillClassName?: string;
  label?: ReactNode;
  title?: string;
}

export function ProgressBar({
  percent,
  trackClassName = 'h-1.5 bg-black/40 rounded-full overflow-hidden',
  fillClassName = 'h-full bg-[#7be362] transition-all',
  label,
  title,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, percent));

  return (
    <div
      className={`${label ? 'relative ' : ''}${trackClassName}`}
      title={title}
    >
      <div className={fillClassName} style={{ width: `${clamped}%` }} />
      {label}
    </div>
  );
}
