import type { ReactNode } from 'react';
import { Check, Lock } from 'lucide-react';

export type UpgradeStripTone = 'emerald' | 'amber' | 'crimson' | 'purple' | 'teal';

interface ToneTheme {
  affordableRow: string;
  unaffordableRow: string;
  iconBox: string;
  insetBg: string;
  titleText: string;
  dashText: string;
  curText: string;
  arrowText: string;
  nextText: string;
  levelText: string;
  tagText: string;
  btnAffordable: string;
  btnDisabled: string;
  maxedRow: string;
  maxedInset: string;
  maxedText: string;
  lockedRow: string;
  lockedInset: string;
  lockedText: string;
  lockedIcon: string;
}

const TONE_MAP: Record<UpgradeStripTone, ToneTheme> = {
  emerald: {
    affordableRow: 'bg-[#466e2d]/95 border-[#8bd45b] shadow-sm',
    unaffordableRow: 'bg-[#364d26]/92 border-[#1b2912]',
    iconBox: 'bg-[#1a2414]/80',
    insetBg: 'bg-[#120e0b]/92',
    titleText: 'text-[#f7f2e8]',
    dashText: 'text-[#948a7a]',
    curText: 'text-[#d8d1c5]',
    arrowText: 'text-[#8bd45b]',
    nextText: 'text-[#b8f58c]',
    levelText: 'text-[#9c9284]',
    tagText: 'text-[#a8a08f]',
    btnAffordable:
      'bg-gradient-to-b from-[#66b842] to-[#458529] border-[#1f3d11] text-white hover:brightness-110 shadow-xs',
    btnDisabled: 'bg-[#4f2723] border-[#26110e] text-[#b38984] cursor-not-allowed',
    maxedRow: 'border-[#253b18] bg-[#2a421d]/80',
    maxedInset: 'bg-[#120e0b]/80',
    maxedText: 'text-[#cbe6b8]',
    lockedRow: 'border-[#1b2912] bg-[#283b1d]/80',
    lockedInset: 'bg-[#120e0b]/90',
    lockedText: 'text-[#c9c0b1]',
    lockedIcon: 'text-[#999082]',
  },
  amber: {
    affordableRow: 'bg-[#7d4914]/95 border-[#ffbe55] shadow-sm',
    unaffordableRow: 'bg-[#4f3013]/92 border-[#261607]',
    iconBox: 'bg-[#1c120a]/85',
    insetBg: 'bg-[#140e09]/92',
    titleText: 'text-[#fff4e0]',
    dashText: 'text-[#a38b70]',
    curText: 'text-[#e6d3b8]',
    arrowText: 'text-[#ffbe55]',
    nextText: 'text-[#ffe399]',
    levelText: 'text-[#a89277]',
    tagText: 'text-[#b8a082]',
    btnAffordable:
      'bg-gradient-to-b from-[#f0a832] to-[#c47412] border-[#522d04] text-[#261202] hover:brightness-110 shadow-xs',
    btnDisabled: 'bg-[#4f2723] border-[#26110e] text-[#b38984] cursor-not-allowed',
    maxedRow: 'border-[#3b2510] bg-[#36220e]/80',
    maxedInset: 'bg-[#140e09]/80',
    maxedText: 'text-[#f0d8b0]',
    lockedRow: 'border-[#261607] bg-[#382310]/80',
    lockedInset: 'bg-[#140e09]/90',
    lockedText: 'text-[#ccb99e]',
    lockedIcon: 'text-[#9e8a70]',
  },
  crimson: {
    affordableRow: 'bg-[#823221]/95 border-[#ff9b82] shadow-sm',
    unaffordableRow: 'bg-[#4f231a]/92 border-[#260e09]',
    iconBox: 'bg-[#1a0e0b]/85',
    insetBg: 'bg-[#140c0a]/92',
    titleText: 'text-[#fff4eb]',
    dashText: 'text-[#a3837a]',
    curText: 'text-[#e3c8c1]',
    arrowText: 'text-[#ff9b82]',
    nextText: 'text-[#ffd2c7]',
    levelText: 'text-[#a88a82]',
    tagText: 'text-[#c4a79f]',
    btnAffordable:
      'bg-gradient-to-b from-[#e06546] to-[#b03c20] border-[#4d1508] text-white hover:brightness-110',
    btnDisabled: 'bg-[#4f2723] border-[#26110e] text-[#b38984] cursor-not-allowed',
    maxedRow: 'border-[#3b1c15] bg-[#361812]/80',
    maxedInset: 'bg-[#140c0a]/80',
    maxedText: 'text-[#f0cfc7]',
    lockedRow: 'border-[#260e09] bg-[#381812]/80',
    lockedInset: 'bg-[#140c0a]/90',
    lockedText: 'text-[#d4b6ad]',
    lockedIcon: 'text-[#a3837a]',
  },
  purple: {
    affordableRow: 'bg-[#5c308c]/95 border-[#c68cff] shadow-sm',
    unaffordableRow: 'bg-[#3d2557]/92 border-[#1f112e]',
    iconBox: 'bg-[#1a0e24]/85',
    insetBg: 'bg-[#140e1a]/92',
    titleText: 'text-[#f7f2fc]',
    dashText: 'text-[#9986ad]',
    curText: 'text-[#d8cae6]',
    arrowText: 'text-[#d39cff]',
    nextText: 'text-[#e6c4ff]',
    levelText: 'text-[#a28eb8]',
    tagText: 'text-[#bca9cf]',
    btnAffordable:
      'bg-gradient-to-b from-[#985bd4] to-[#6d37a3] border-[#30124f] text-white hover:brightness-110',
    btnDisabled: 'bg-[#4f272f] border-[#261116] text-[#b38990] cursor-not-allowed',
    maxedRow: 'border-[#2a183d] bg-[#2e1c42]/80',
    maxedInset: 'bg-[#140e1a]/80',
    maxedText: 'text-[#d9c2f0]',
    lockedRow: 'border-[#1f112e] bg-[#2b1a3d]/80',
    lockedInset: 'bg-[#140e1a]/90',
    lockedText: 'text-[#c9b8db]',
    lockedIcon: 'text-[#9986ad]',
  },
  teal: {
    affordableRow: 'bg-[#266156]/95 border-[#8cf2dd] shadow-sm',
    unaffordableRow: 'bg-[#1c3d37]/92 border-[#0e211e]',
    iconBox: 'bg-[#0e1c19]/85',
    insetBg: 'bg-[#0d1715]/92',
    titleText: 'text-[#f2fffc]',
    dashText: 'text-[#789c95]',
    curText: 'text-[#cbe3de]',
    arrowText: 'text-[#8cf2dd]',
    nextText: 'text-[#c7fff2]',
    levelText: 'text-[#85a8a1]',
    tagText: 'text-[#a5c7c0]',
    btnAffordable:
      'bg-gradient-to-b from-[#45b89d] to-[#27806c] border-[#0f3d32] text-white hover:brightness-110',
    btnDisabled: 'bg-[#4f2723] border-[#26110e] text-[#b38984] cursor-not-allowed',
    maxedRow: 'border-[#16332e] bg-[#162e2a]/80',
    maxedInset: 'bg-[#0d1715]/80',
    maxedText: 'text-[#c7e6df]',
    lockedRow: 'border-[#0e211e] bg-[#152e29]/80',
    lockedInset: 'bg-[#0d1715]/90',
    lockedText: 'text-[#b3d4cd]',
    lockedIcon: 'text-[#789c95]',
  },
};

interface UpgradeStripProps {
  tone: UpgradeStripTone;
  name: string;
  cur: string;
  next: string | null;
  level: number;
  maxLevel: number;
  tag: string;
  affordable: boolean;
  popped?: boolean;
  iconSlot?: ReactNode;
  titlePrefix?: ReactNode;
  costSlot: ReactNode;
  buttonLabel?: string;
  wrapCosts?: boolean;
  onBuy: () => void;
}

export function UpgradeStrip({
  tone,
  name,
  cur,
  next,
  level,
  maxLevel,
  tag,
  affordable,
  popped = false,
  iconSlot,
  titlePrefix,
  costSlot,
  buttonLabel = 'Acheter',
  wrapCosts = false,
  onBuy,
}: UpgradeStripProps) {
  const theme = TONE_MAP[tone];

  return (
    <div
      className={`rounded-lg border-2 p-1 flex items-center gap-1.5 transition ${
        popped ? 'animate-buy-pop' : ''
      } ${affordable ? theme.affordableRow : theme.unaffordableRow}`}
    >
      {iconSlot && (
        <div
          className={`w-9 h-9 shrink-0 rounded-md ${theme.iconBox} border border-black/40 flex items-center justify-center`}
        >
          {iconSlot}
        </div>
      )}

      <div
        className={`flex-1 min-w-0 ${theme.insetBg} border border-black/60 rounded px-2 py-1 space-y-1`}
      >
        <div className="flex items-center justify-between gap-1.5 leading-none">
          <div
            className={`flex items-center gap-1.5 min-w-0 text-[11px] font-extrabold ${theme.titleText} truncate`}
          >
            {titlePrefix}
            <span className="truncate">
              <span>{name}</span>
              <span className={`${theme.dashText} mx-1`}>-</span>
              <span className={`tabular-nums ${theme.curText}`}>{cur}</span>
              {next && (
                <>
                  <span className={`${theme.arrowText} mx-1`}>&gt;</span>
                  <span className={`tabular-nums ${theme.nextText}`}>{next}</span>
                </>
              )}
            </span>
          </div>
          <span className={`shrink-0 text-[9px] font-bold tabular-nums ${theme.levelText}`}>
            {level}/{maxLevel}
          </span>
        </div>

        <div
          className={
            wrapCosts
              ? 'flex items-center justify-between gap-1.5 flex-wrap'
              : 'flex items-center justify-between gap-2 text-[10px] leading-none overflow-hidden'
          }
        >
          {costSlot}
          <span
            className={`shrink-0 text-[9px] font-semibold ${theme.tagText} ${
              wrapCosts ? 'whitespace-nowrap' : 'truncate'
            }`}
          >
            {tag}
          </span>
        </div>
      </div>

      <button
        type="button"
        disabled={!affordable}
        onClick={onBuy}
        aria-label={`${buttonLabel} ${name}`}
        className={`w-[64px] min-h-[42px] shrink-0 rounded-md border-2 border-b-[3px] text-[11px] font-black transition active:translate-y-0.5 active:border-b-2 active:scale-95 ${
          affordable ? theme.btnAffordable : theme.btnDisabled
        }`}
      >
        {buttonLabel}
      </button>
    </div>
  );
}

interface MaxedUpgradeStripProps {
  tone: UpgradeStripTone;
  name: string;
  cur: string;
  iconSlot?: ReactNode;
}

export function MaxedUpgradeStrip({ tone, name, cur, iconSlot }: MaxedUpgradeStripProps) {
  const theme = TONE_MAP[tone];

  return (
    <div
      className={`rounded-lg border-2 ${theme.maxedRow} px-1.5 py-1 flex items-center gap-1.5 opacity-85`}
    >
      {iconSlot}
      <div
        className={`flex-1 min-w-0 ${theme.maxedInset} rounded px-2 py-1 flex items-center justify-between gap-2`}
      >
        <span className={`text-[11px] font-bold ${theme.maxedText} truncate`}>
          {name} - {cur}
        </span>
        <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-[#8bd45b] shrink-0">
          <Check className="w-3 h-3" />
          MAX
        </span>
      </div>
    </div>
  );
}

interface LockedTeaserStripProps {
  tone: UpgradeStripTone;
  label: string;
}

export function LockedTeaserStrip({ tone, label }: LockedTeaserStripProps) {
  const theme = TONE_MAP[tone];

  return (
    <div className={`rounded-lg border-2 ${theme.lockedRow} px-2 py-1.5`}>
      <div
        className={`${theme.lockedInset} border border-black/50 rounded py-1.5 px-3 flex items-center justify-center gap-1.5 text-[11px] font-bold ${theme.lockedText}`}
      >
        <Lock className={`w-3 h-3 ${theme.lockedIcon}`} />
        <span>{label}</span>
      </div>
    </div>
  );
}
