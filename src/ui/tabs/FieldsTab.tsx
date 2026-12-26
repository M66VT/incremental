import { useState } from 'react';
import { Check, Coins, Lock, Zap } from 'lucide-react';
import { haptics } from '../../audio/haptics';
import { getBenchUpgradeIconUrl } from '../../canvas/menuIcons';
import {
  BENCH_ORDER,
  BENCH_UPGRADES,
  CROPS,
  GOODS,
  OBELISK_TIERS,
} from '../../engine/config';
import { formatDecimal, formatNumber } from '../../engine/format';
import {
  canAffordCosts,
  getBenchBulkPreview,
  getResourceAmount,
  isBenchUpgradeVisible,
  type BenchBuyMode,
} from '../../engine/simulation';
import type { BenchUpgradeId, CostItem, CropId, GameState, GoodId } from '../../engine/types';

interface FieldsTabProps {
  state: GameState;
  onBuyBench: (id: BenchUpgradeId, mode: BenchBuyMode) => void;
  onBuyAllBench: () => number;
  onToggleAutoBench: () => void;
}

const BUY_MODES: { id: BenchBuyMode; label: string }[] = [
  { id: 1, label: '×1' },
  { id: 5, label: '×5' },
  { id: 'max', label: 'Max' },
];

const SHORT_CROP_LABEL: Record<CropId, string> = {
  wheat: 'Épi',
  apple: 'Pomme',
  berry: 'Mûre',
  pumpkin: 'Courge',
  lavender: 'Lavande',
  starflower: 'Lys',
};

function getBenchStatTransition(
  id: BenchUpgradeId,
  level: number,
  targetLevel: number,
  maxLevel: number,
): {
  cur: string;
  next: string | null;
  tag: string;
} {
  const isMax = level >= maxLevel || targetLevel <= level;
  switch (id) {
    case 'scythe':
      return {
        cur: `+${level * 2}%`,
        next: isMax ? null : `+${targetLevel * 2}%`,
        tag: `Faux ×${formatDecimal(1 + level * 0.02)}`,
      };
    case 'watering':
      return {
        cur: `+${level * 2}%`,
        next: isMax ? null : `+${targetLevel * 2}%`,
        tag: 'Pousse & eau',
      };
    case 'harvest_yield':
      return {
        cur: `+${level * 2}%`,
        next: isMax ? null : `+${targetLevel * 2}%`,
        tag: 'Récolte',
      };
    case 'basket':
      return {
        cur: `${level * 2}%`,
        next: isMax ? null : `${targetLevel * 2}%`,
        tag: 'Double ×2',
      };
    case 'mill_stone':
      return {
        cur: `+${level * 2}%`,
        next: isMax ? null : `+${targetLevel * 2}%`,
        tag: 'Moulin',
      };
    case 'sharp_edge':
      return {
        cur: `+${level}%`,
        next: isMax ? null : `+${targetLevel}%`,
        tag: 'Critique',
      };
    case 'giant_compost':
      return {
        cur: `+${level}%`,
        next: isMax ? null : `+${targetLevel}%`,
        tag: 'Grosses ×3',
      };
    case 'golden_manure':
      return {
        cur: `+${level}%`,
        next: isMax ? null : `+${targetLevel}%`,
        tag: 'Dorées ×4',
      };
    case 'harvest_rhythm':
      return {
        cur: `+${level * 8}%`,
        next: isMax ? null : `+${targetLevel * 8}%`,
        tag: 'Élan',
      };
    case 'chain_edge':
      return {
        cur: `${8 + level * 2}%`,
        next: isMax ? null : `${8 + targetLevel * 2}%`,
        tag: 'Chaîne',
      };
    case 'astral_edge':
      return {
        cur: `${10 + level * 2}%`,
        next: isMax ? null : `${10 + targetLevel * 2}%`,
        tag: 'Astral ×5',
      };
  }
}

function renderCostItem(state: GameState, c: CostItem, idx: number) {
  if (c.kind === 'coins') {
    const have = state.currentRun.coins;
    const ok = have >= c.amount;
    return (
      <span
        key={idx}
        className={`inline-flex items-center gap-0.5 text-[10px] font-bold tabular-nums leading-none whitespace-nowrap ${
          ok ? 'text-[#e8f5de]' : 'text-[#e08b82]'
        }`}
      >
        <Coins className="w-3 h-3 text-[#f4c84b] shrink-0" />
        <span>
          {formatNumber(have)}/{formatNumber(c.amount)}
        </span>
      </span>
    );
  }
  if (c.id) {
    const have = getResourceAmount(state.currentRun, c.id);
    const ok = have >= c.amount;
    const isCrop = c.kind === 'crop';
    const meta = isCrop ? CROPS[c.id as CropId] : GOODS[c.id as GoodId];
    const shortName = isCrop ? SHORT_CROP_LABEL[c.id as CropId] : meta.name.split(' ')[0];
    return (
      <span
        key={idx}
        className={`inline-flex items-center gap-1 text-[10px] font-bold tabular-nums leading-none whitespace-nowrap ${
          ok ? 'text-[#e8f5de]' : 'text-[#e08b82]'
        }`}
      >
        <span
          className="w-2.5 h-2.5 rounded-[3px] border border-black/50 shrink-0"
          style={{ backgroundColor: meta.color }}
        />
        <span>
          {formatNumber(have)}/{formatNumber(c.amount)} {shortName}
        </span>
      </span>
    );
  }
  return null;
}

export function FieldsTab({
  state,
  onBuyBench,
  onBuyAllBench,
  onToggleAutoBench,
}: FieldsTabProps) {
  const [buyMode, setBuyMode] = useState<BenchBuyMode>(1);
  const [poppedId, setPoppedId] = useState<string | null>(null);
  const { currentRun, allRun } = state;
  const reduced = state.settings.reducedMotion;

  const triggerBuy = (id: BenchUpgradeId) => {
    onBuyBench(id, buyMode);
    haptics.tap(!reduced);
    if (!reduced) {
      setPoppedId(id);
      window.setTimeout(() => setPoppedId((cur) => (cur === id ? null : cur)), 220);
    }
  };

  const visibleIds = BENCH_ORDER.filter((id) => isBenchUpgradeVisible(state, id));
  const lockedIds = BENCH_ORDER.filter((id) => !isBenchUpgradeVisible(state, id));
  const activeIds = visibleIds.filter(
    (id) => (currentRun.benchLevels[id] ?? 0) < BENCH_UPGRADES[id].maxLevel,
  );
  const maxedIds = visibleIds.filter(
    (id) => (currentRun.benchLevels[id] ?? 0) >= BENCH_UPGRADES[id].maxLevel,
  );

  const anyAffordable = activeIds.some((id) => {
    const lvl = currentRun.benchLevels[id] ?? 0;
    return canAffordCosts(currentRun, BENCH_UPGRADES[id].costs[lvl]);
  });

  const hasAutoBench = allRun.workshopLevels.auto_bench > 0;

  const handleBuyAll = () => {
    const count = onBuyAllBench();
    if (count > 0) {
      haptics.special(!reduced);
    }
  };

  return (
    <div className="min-h-full flex flex-col justify-between gap-2 pb-1">
      <div className="space-y-1.5">
        {/* Obelisk-style header divider + compact x1 / x5 / Max selector */}
        <div className="flex items-center justify-between gap-2 px-0.5 py-0.5">
          <span className="text-[11px] font-black tracking-wide text-[#d4f2b8] tabular-nums">
            Établi • Niv.{allRun.playerLevel} ({visibleIds.length}/{BENCH_ORDER.length})
          </span>
          <div className="inline-flex items-center gap-0.5 bg-[#120e0b]/90 border border-[#4a6934] rounded-md p-0.5">
            {BUY_MODES.map((m) => {
              const active = buyMode === m.id;
              return (
                <button
                  key={String(m.id)}
                  type="button"
                  onClick={() => setBuyMode(m.id)}
                  className={`px-2 py-0.5 rounded text-[10px] font-black transition ${
                    active
                      ? 'bg-[#63b03f] text-white shadow-xs'
                      : 'text-[#b6c9a8] hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active slim single-line seasonal upgrade strips */}
        {activeIds.map((id) => {
          const cfg = BENCH_UPGRADES[id];
          const level = Math.max(0, Math.min(cfg.maxLevel, currentRun.benchLevels[id] ?? 0));
          const preview = getBenchBulkPreview(state, id, buyMode);
          const stat = getBenchStatTransition(id, level, preview.targetLevel, cfg.maxLevel);
          const btnLabel =
            buyMode === 1
              ? 'Acheter'
              : preview.affordable
                ? `+${preview.steps}`
                : buyMode === 'max'
                  ? 'Max'
                  : `+${preview.steps}`;

          return (
            <div
              key={id}
              className={`rounded-lg border-2 p-1 flex items-center gap-1.5 transition ${
                poppedId === id ? 'animate-buy-pop' : ''
              } ${
                preview.affordable
                  ? 'bg-[#466e2d]/95 border-[#8bd45b] shadow-sm'
                  : 'bg-[#364d26]/92 border-[#1b2912]'
              }`}
            >
              {/* Left pixel-art icon */}
              <div className="w-9 h-9 shrink-0 rounded-md bg-[#1a2414]/80 border border-black/40 flex items-center justify-center">
                <img
                  src={getBenchUpgradeIconUrl(id)}
                  alt=""
                  aria-hidden="true"
                  className="w-7 h-7 pixelated"
                />
              </div>

              {/* Center dark inset strip: Name - cur > next + full visible costs (never clipped!) */}
              <div className="flex-1 min-w-0 bg-[#120e0b]/92 border border-black/60 rounded px-2 py-1 space-y-1">
                <div className="flex items-center justify-between gap-1.5 leading-none">
                  <div className="text-[11px] font-extrabold text-[#f7f2e8] truncate">
                    <span>{cfg.name}</span>
                    <span className="text-[#948a7a] mx-1">-</span>
                    <span className="tabular-nums text-[#d8d1c5]">{stat.cur}</span>
                    {stat.next && (
                      <>
                        <span className="text-[#8bd45b] mx-1">&gt;</span>
                        <span className="tabular-nums text-[#b8f58c]">{stat.next}</span>
                      </>
                    )}
                  </div>
                  <span className="shrink-0 text-[9px] font-bold tabular-nums text-[#9c9284]">
                    {level}/{cfg.maxLevel}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-1.5 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    {preview.totalCosts.map((c, idx) => renderCostItem(state, c, idx))}
                  </div>
                  <span className="text-[9px] font-semibold text-[#a8a08f] whitespace-nowrap">
                    {stat.tag}
                  </span>
                </div>
              </div>

              {/* Right compact Buy button */}
              <button
                type="button"
                disabled={!preview.affordable}
                onClick={() => triggerBuy(id)}
                className={`w-[64px] min-h-[42px] shrink-0 rounded-md border-2 border-b-[3px] text-[11px] font-black transition active:translate-y-0.5 active:border-b-2 active:scale-95 ${
                  preview.affordable
                    ? 'bg-gradient-to-b from-[#66b842] to-[#458529] border-[#1f3d11] text-white hover:brightness-110 shadow-xs'
                    : 'bg-[#4f2723] border-[#26110e] text-[#b38984] cursor-not-allowed'
                }`}
              >
                {btnLabel}
              </button>
            </div>
          );
        })}

        {/* Maxed upgrades as ultra-slim compact bars */}
        {maxedIds.map((id) => {
          const cfg = BENCH_UPGRADES[id];
          const stat = getBenchStatTransition(id, cfg.maxLevel, cfg.maxLevel, cfg.maxLevel);
          return (
            <div
              key={id}
              className="rounded-lg border-2 border-[#253b18] bg-[#2a421d]/80 px-1.5 py-1 flex items-center gap-1.5 opacity-85"
            >
              <img
                src={getBenchUpgradeIconUrl(id)}
                alt=""
                aria-hidden="true"
                className="w-6 h-6 pixelated shrink-0"
              />
              <div className="flex-1 min-w-0 bg-[#120e0b]/80 rounded px-2 py-1 flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#cbe6b8] truncate">
                  {cfg.name} - {stat.cur}
                </span>
                <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-[#8bd45b] shrink-0">
                  <Check className="w-3 h-3" />
                  MAX
                </span>
              </div>
            </div>
          );
        })}

        {/* Next 3 locked upgrades (Obelisk-style clean level teaser bars) */}
        {lockedIds.slice(0, 3).map((id) => {
          const cfg = BENCH_UPGRADES[id];
          const reqParts: string[] = [];
          if (cfg.minObelisk && allRun.obeliskLevel < cfg.minObelisk) {
            const bossName = OBELISK_TIERS[cfg.minObelisk - 1]?.name ?? `Boss #${cfg.minObelisk}`;
            reqParts.push(`Boss #${cfg.minObelisk} (${bossName})`);
          }
          if (cfg.minLevel && allRun.playerLevel < cfg.minLevel) {
            reqParts.push(`Niv. ${cfg.minLevel}`);
          }
          if (cfg.minWave && Math.max(currentRun.maxWaveUnlocked, allRun.highestWaveEver) < cfg.minWave) {
            reqParts.push(`Vague ${cfg.minWave}`);
          }
          const unlockLabel =
            reqParts.length > 0 ? `Débloqué : ${reqParts.join(' • ')}` : `Débloqué Niv. ${cfg.minLevel ?? 1}`;
          return (
            <div
              key={id}
              className="rounded-lg border-2 border-[#1b2912] bg-[#283b1d]/80 px-2 py-1.5"
            >
              <div className="bg-[#120e0b]/90 border border-black/50 rounded py-1.5 px-3 flex items-center justify-center gap-1.5 text-[11px] font-bold text-[#c9c0b1]">
                <Lock className="w-3 h-3 text-[#999082]" />
                <span>{unlockLabel}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom floating controls: Auto-Établi toggle (when unlocked) + Buy All */}
      {(activeIds.length > 0 || hasAutoBench) && (
        <div className="sticky bottom-0 pt-1 flex items-center justify-between gap-2 pointer-events-none">
          {hasAutoBench ? (
            <button
              type="button"
              onClick={onToggleAutoBench}
              className={`pointer-events-auto h-9 px-3 rounded-lg border-2 border-b-[4px] text-[11px] font-black inline-flex items-center gap-1.5 shadow-lg transition active:translate-y-0.5 active:border-b-2 active:scale-95 ${
                allRun.autoBenchEnabled
                  ? 'bg-gradient-to-b from-[#5eb53d] to-[#3f8225] border-[#1c3d10] text-white'
                  : 'bg-[#362b23]/95 border-[#1a1410] text-[#b8a99a]'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Auto : {allRun.autoBenchEnabled ? 'ON' : 'OFF'}</span>
            </button>
          ) : (
            <span />
          )}

          {activeIds.length > 0 && (
            <button
              type="button"
              disabled={!anyAffordable}
              onClick={handleBuyAll}
              className={`pointer-events-auto h-9 px-3.5 rounded-lg border-2 border-b-[4px] text-xs font-black tracking-tight shadow-lg transition active:translate-y-0.5 active:border-b-2 active:scale-95 ${
                anyAffordable
                  ? 'bg-gradient-to-b from-[#d9503b] to-[#a82d1c] border-[#4d1109] text-[#fff6eb] hover:brightness-110'
                  : 'bg-[#3d2621]/90 border-[#1f120f] text-[#99827b] cursor-not-allowed'
              }`}
            >
              Tout acheter
            </button>
          )}
        </div>
      )}
    </div>
  );
}
