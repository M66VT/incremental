import { Coins } from 'lucide-react';
import { formatNumber } from '../../engine/format';
import { getResourceAmount } from '../../engine/simulation';
import type { CostItem, CurrentRunState } from '../../engine/types';
import { getResourceMeta, SHORT_CROP_LABEL } from './resourceMeta';

interface CostItemListProps {
  costs: CostItem[];
  run: CurrentRunState;
  tone?: 'emerald' | 'amber';
  wrap?: boolean;
  shortCropLabels?: boolean;
}

const TONE_CLASSES = {
  emerald: {
    ok: 'text-[#e8f5de]',
    missing: 'text-[#e08b82]',
  },
  amber: {
    ok: 'text-[#fff0d4]',
    missing: 'text-[#c98b84]',
  },
} as const;

export function CostItemList({
  costs,
  run,
  tone = 'emerald',
  wrap = false,
  shortCropLabels = false,
}: CostItemListProps) {
  const colors = TONE_CLASSES[tone];

  return (
    <div
      className={
        wrap
          ? 'flex items-center gap-2 flex-wrap'
          : 'flex items-center gap-2 min-w-0 overflow-hidden'
      }
    >
      {costs.map((c, idx) => {
        if (c.kind === 'coins') {
          const have = run.coins;
          const ok = have >= c.amount;
          return (
            <span
              key={idx}
              className={`inline-flex items-center ${
                wrap ? 'gap-0.5 whitespace-nowrap' : 'gap-1'
              } text-[10px] font-bold tabular-nums leading-none ${
                ok ? colors.ok : colors.missing
              }`}
            >
              <Coins className="w-3 h-3 text-[#f4c84b] shrink-0" />
              <span>
                {formatNumber(have)}/{formatNumber(c.amount)}
              </span>
            </span>
          );
        }

        const have = getResourceAmount(run, c.id);
        const ok = have >= c.amount;
        const meta = getResourceMeta(c.id);
        const shortName =
          shortCropLabels && c.kind === 'crop'
            ? SHORT_CROP_LABEL[c.id]
            : meta.name.split(' ')[0];

        return (
          <span
            key={idx}
            className={`inline-flex items-center gap-1 text-[10px] font-bold tabular-nums leading-none ${
              wrap ? 'whitespace-nowrap' : 'truncate'
            } ${ok ? colors.ok : colors.missing}`}
          >
            <span
              className="w-2.5 h-2.5 rounded-[3px] border border-black/50 shrink-0"
              style={{ backgroundColor: meta.color }}
            />
            <span className={wrap ? undefined : 'truncate'}>
              {formatNumber(have)}/{formatNumber(c.amount)} {shortName}
            </span>
          </span>
        );
      })}
    </div>
  );
}
