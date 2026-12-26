import { Zap } from 'lucide-react';

interface StickyActionBarProps {
  showAuto?: boolean;
  autoEnabled?: boolean;
  onToggleAuto?: () => void;
  showAction?: boolean;
  actionLabel: string;
  actionDisabled: boolean;
  actionTone?: 'crimson' | 'emerald';
  onAction: () => void;
}

const ACTION_TONES = {
  crimson:
    'bg-gradient-to-b from-[#d9503b] to-[#a82d1c] border-[#4d1109] text-[#fff6eb] hover:brightness-110',
  emerald:
    'bg-gradient-to-b from-[#66b842] to-[#458529] border-[#1f3d11] text-white hover:brightness-110',
} as const;

export function StickyActionBar({
  showAuto = false,
  autoEnabled = false,
  onToggleAuto,
  showAction = true,
  actionLabel,
  actionDisabled,
  actionTone = 'emerald',
  onAction,
}: StickyActionBarProps) {
  return (
    <div className="sticky bottom-0 pt-1 flex items-center justify-between gap-2 pointer-events-none">
      {showAuto && onToggleAuto ? (
        <button
          type="button"
          onClick={onToggleAuto}
          className={`pointer-events-auto h-9 px-3 rounded-lg border-2 border-b-[4px] text-[11px] font-black inline-flex items-center gap-1.5 shadow-lg transition active:translate-y-0.5 active:border-b-2 active:scale-95 ${
            autoEnabled
              ? 'bg-gradient-to-b from-[#5eb53d] to-[#3f8225] border-[#1c3d10] text-white'
              : 'bg-[#362b23]/95 border-[#1a1410] text-[#b8a99a]'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          <span>Auto : {autoEnabled ? 'ON' : 'OFF'}</span>
        </button>
      ) : (
        <span />
      )}

      {showAction && (
        <button
          type="button"
          disabled={actionDisabled}
          onClick={onAction}
          className={`pointer-events-auto h-9 px-3.5 rounded-lg border-2 border-b-[4px] text-xs font-black tracking-tight shadow-lg transition active:translate-y-0.5 active:border-b-2 active:scale-95 ${
            !actionDisabled
              ? ACTION_TONES[actionTone]
              : 'bg-[#3d2621]/90 border-[#1f120f] text-[#99827b] cursor-not-allowed'
          }`}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
