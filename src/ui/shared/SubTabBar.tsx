import type { ReactNode } from 'react';
import { Lock } from 'lucide-react';

export type SubTabTone = 'amber' | 'crimson' | 'teal' | 'purple';

export interface SubTabItem<T extends string> {
  id: T;
  label: ReactNode;
  icon?: ReactNode;
  hasBadge?: boolean;
  locked?: boolean;
}

interface SubTabBarProps<T extends string> {
  tabs: SubTabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  tone: SubTabTone;
}

const SUBTAB_TONES: Record<
  SubTabTone,
  {
    active: string;
    activeLocked: string;
    inactive: string;
    gridGap: string;
    height: string;
    textSize: string;
  }
> = {
  amber: {
    active: 'bg-gradient-to-b from-[#d98c2b] to-[#a86214] border-[#ffd88a] text-white shadow-sm',
    activeLocked: 'bg-[#3d2914] border-[#a87c4a] text-[#e6d0b3]',
    inactive: 'bg-[#2e2015]/90 border-[#5c4028] text-[#d9c19c]',
    gridGap: 'gap-1.5',
    height: 'min-h-[36px] border-2 rounded-lg',
    textSize: 'text-xs gap-1.5',
  },
  crimson: {
    active: 'bg-gradient-to-b from-[#d15236] to-[#9c321b] border-[#ffae99] text-white shadow-sm',
    activeLocked: 'bg-[#3d1c15] border-[#a86050] text-[#e6c4bd]',
    inactive: 'bg-[#2e1a15]/90 border-[#5c3228] text-[#e0beb6]',
    gridGap: 'gap-1',
    height: 'min-h-[34px] border-2 rounded-lg',
    textSize: 'text-[11px] gap-1',
  },
  teal: {
    active: 'bg-gradient-to-b from-[#3d8c7d] to-[#266156] border-[#96f0dc] text-white shadow-sm',
    activeLocked: 'bg-[#1a332e] border-[#59998d] text-[#c7e6df]',
    inactive: 'bg-[#1a2b29]/90 border-[#345954] text-[#b8e0da]',
    gridGap: 'gap-1.5',
    height: 'min-h-[34px] border-2 rounded-lg',
    textSize: 'text-xs gap-1.5',
  },
  purple: {
    active: 'bg-[#7b46b5] border-[#d39cff] text-white shadow-xs',
    activeLocked: 'bg-[#3c2b4f] border-[#9678b8] text-[#e0cdf5]',
    inactive: 'bg-[#2a1d38]/90 border-[#4d3369] text-[#b49ec9]',
    gridGap: 'gap-1',
    height: 'min-h-[32px] border rounded-md',
    textSize: 'text-[11px] gap-1',
  },
};

export function SubTabBar<T extends string>({
  tabs,
  activeId,
  onChange,
  tone,
}: SubTabBarProps<T>) {
  const style = SUBTAB_TONES[tone];
  const colsClass = tabs.length === 3 ? 'grid-cols-3' : 'grid-cols-2';

  return (
    <div className={`grid ${colsClass} ${style.gridGap}`}>
      {tabs.map((tab) => {
        const active = activeId === tab.id;
        const toneClasses = active
          ? tab.locked
            ? style.activeLocked
            : style.active
          : style.inactive;

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`relative ${style.height} ${style.textSize} font-black flex items-center justify-center transition active:scale-[0.98] ${toneClasses}`}
          >
            {tab.locked ? <Lock className="w-3 h-3 opacity-80" /> : tab.icon}
            <span>{tab.label}</span>
            {tab.hasBadge && !active && (
              <span className="w-2.5 h-2.5 rounded-full bg-[#5bd446] border border-[#1a0f08]" />
            )}
          </button>
        );
      })}
    </div>
  );
}
