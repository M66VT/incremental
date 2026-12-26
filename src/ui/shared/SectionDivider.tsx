import type { ReactNode } from 'react';

interface SectionDividerProps {
  children: ReactNode;
  lineClassName?: string;
  labelClassName?: string;
  className?: string;
}

export function SectionDivider({
  children,
  lineClassName = 'bg-white/15',
  labelClassName = 'text-[11px] font-black text-[#f2eef7]',
  className = 'py-0.5',
}: SectionDividerProps) {
  return (
    <div className={`flex items-center gap-2 px-1 ${className}`}>
      <div className={`h-[2px] flex-1 rounded-full ${lineClassName}`} />
      <span className={labelClassName}>{children}</span>
      <div className={`h-[2px] flex-1 rounded-full ${lineClassName}`} />
    </div>
  );
}
