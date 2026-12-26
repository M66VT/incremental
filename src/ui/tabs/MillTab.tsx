import { useState } from 'react';
import { Check, Cog, Coins, Hammer, Lock, RefreshCw, X } from 'lucide-react';
import { haptics } from '../../audio/haptics';
import { getWorkshopUpgradeIconUrl } from '../../canvas/menuIcons';
import {
  CROPS,
  FAIRS,
  GOOD_ORDER,
  GOODS,
  PLOT_SIZE_TIERS,
  WORKSHOP_ORDER,
  WORKSHOP_UPGRADES,
} from '../../engine/config';
import { formatDuration, formatNumber } from '../../engine/format';
import {
  canAffordCosts,
  canMillAnythingIdle,
  getMillQueueCap,
  getMillSpeedMultiplier,
  getResourceAmount,
  hasAnyWorkshopAffordable,
  isFairCompleted,
  isWorkshopUpgradeVisible,
} from '../../engine/simulation';
import type {
  CostItem,
  CropId,
  GameState,
  GoodId,
  WorkshopCategory,
  WorkshopUpgradeId,
} from '../../engine/types';

interface MillTabProps {
  state: GameState;
  onSelectRecipe: (slotId: number, recipeId: GoodId) => void;
  onQueueBatch: (slotId: number, batches: number) => void;
  onCancelQueue: (slotId: number) => void;
  onToggleAutoLoop: (slotId: number) => void;
  onBuyWorkshop: (id: WorkshopUpgradeId) => void;
}

type MillSubTab = 'craft' | 'atelier';
type AtelierFilter = 'all' | WorkshopCategory;

const ATELIER_FILTERS: { id: AtelierFilter; label: string }[] = [
  { id: 'all', label: 'Tous' },
  { id: 'structure', label: 'Domaine' },
  { id: 'power', label: 'Puissance' },
  { id: 'qol', label: 'Auto' },
];

function getResourceName(id: CropId | GoodId): string {
  if (id in CROPS) return CROPS[id as CropId].name;
  return GOODS[id as GoodId].name;
}

const ZONE_TIER_LABELS = ['1 case', 'Croix', '3×3', '4×4'] as const;

function getWorkshopStatTransition(
  id: WorkshopUpgradeId,
  level: number,
  maxLevel: number,
): { cur: string; next: string | null; tag: string } {
  const isMax = level >= maxLevel;
  switch (id) {
    case 'plot_size':
      return {
        cur: `${PLOT_SIZE_TIERS[level]} cases`,
        next: isMax ? null : `${PLOT_SIZE_TIERS[level + 1]}`,
        tag: 'Taille du champ',
      };
    case 'apiary_hives':
      return {
        cur: `${level} abeille${level > 1 ? 's' : ''}`,
        next: isMax ? null : `${level + 1}`,
        tag: 'Récolte & eau auto',
      };
    case 'mill_silos':
      return {
        cur: `${10 + level * 6} max`,
        next: isMax ? null : `${10 + (level + 1) * 6}`,
        tag: 'File & vitesse Moulin',
      };
    case 'cross_scythe':
      return {
        cur: ZONE_TIER_LABELS[Math.min(3, level)],
        next: isMax ? null : ZONE_TIER_LABELS[Math.min(3, level + 1)],
        tag: 'Fauche de zone',
      };
    case 'area_watering':
      return {
        cur: ZONE_TIER_LABELS[Math.min(3, level)],
        next: isMax ? null : ZONE_TIER_LABELS[Math.min(3, level + 1)],
        tag: 'Arrosage de zone',
      };
    case 'miller_craft':
      return {
        cur: `${(level * 1.5).toFixed(1)}%`,
        next: isMax ? null : `${((level + 1) * 1.5).toFixed(1)}%`,
        tag: 'Double fournée',
      };
    case 'market_scale':
      return {
        cur: `+${level * 4}%`,
        next: isMax ? null : `+${(level + 1) * 4}%`,
        tag: 'Prix ventes & contrats',
      };
    case 'special_resonance':
      return {
        cur: `×${(3 + level * 0.12).toFixed(2)}`,
        next: isMax ? null : `×${(3 + (level + 1) * 0.12).toFixed(2)}`,
        tag: 'Gain Grosses & Dorées',
      };
    case 'giant_fertilizer':
      return {
        cur: `+${level}%`,
        next: isMax ? null : `+${level + 1}%`,
        tag: 'Grosses ×3 (permanent)',
      };
    case 'golden_pollen':
      return {
        cur: `+${level}%`,
        next: isMax ? null : `+${level + 1}%`,
        tag: 'Dorées ×4 (permanent)',
      };
    case 'amber_sap':
      return {
        cur: `+${(level * 0.15).toFixed(2)}%`,
        next: isMax ? null : `+${((level + 1) * 0.15).toFixed(2)}%`,
        tag: 'Drop Ambre récolte',
      };
    case 'auto_mill_loop':
      return {
        cur: level > 0 ? 'Actif' : 'Inactif',
        next: isMax ? null : 'Actif',
        tag: 'Relance auto meules',
      };
    case 'auto_sprinkler':
      return {
        cur: level === 0 ? 'Inactif' : `${Math.max(8, 35 - (level - 1) * 3)}s`,
        next: isMax ? null : `${Math.max(8, 35 - level * 3)}s`,
        tag: '1 plant mûr auto',
      };
    case 'auto_bench':
      return {
        cur: level > 0 ? 'Actif' : 'Inactif',
        next: isMax ? null : 'Actif',
        tag: 'Achats auto Établi',
      };
    case 'merchant_bell':
      return {
        cur: `-${Math.round((1 - Math.pow(0.92, level)) * 100)}%`,
        next: isMax ? null : `-${Math.round((1 - Math.pow(0.92, level + 1)) * 100)}%`,
        tag: 'Délai marché',
      };
    case 'butterfly_wings':
      return {
        cur: `+${level * 5}%`,
        next: isMax ? null : `+${(level + 1) * 5}%`,
        tag: 'Papillons & Ambre ✦',
      };
  }
}

function renderWorkshopCost(state: GameState, c: CostItem, idx: number) {
  if (c.kind === 'coins') {
    const have = state.currentRun.coins;
    const ok = have >= c.amount;
    return (
      <span
        key={idx}
        className={`inline-flex items-center gap-1 text-[10px] font-bold tabular-nums leading-none ${
          ok ? 'text-[#fff0d4]' : 'text-[#c98b84]'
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
    const meta = c.kind === 'crop' ? CROPS[c.id as CropId] : GOODS[c.id as GoodId];
    const shortName = meta.name.split(' ')[0];
    return (
      <span
        key={idx}
        className={`inline-flex items-center gap-1 text-[10px] font-bold tabular-nums leading-none truncate ${
          ok ? 'text-[#fff0d4]' : 'text-[#c98b84]'
        }`}
      >
        <span
          className="w-2.5 h-2.5 rounded-[3px] border border-black/50 shrink-0"
          style={{ backgroundColor: meta.color }}
        />
        <span className="truncate">
          {formatNumber(have)}/{formatNumber(c.amount)} {shortName}
        </span>
      </span>
    );
  }
  return null;
}

export function MillTab({
  state,
  onSelectRecipe,
  onQueueBatch,
  onCancelQueue,
  onToggleAutoLoop,
  onBuyWorkshop,
}: MillTabProps) {
  const atelierBadge = hasAnyWorkshopAffordable(state);
  const craftBadge = canMillAnythingIdle(state);
  const [subTab, setSubTab] = useState<MillSubTab>(() =>
    !atelierBadge && craftBadge ? 'craft' : 'atelier',
  );
  const [filter, setFilter] = useState<AtelierFilter>('all');
  const [poppedId, setPoppedId] = useState<string | null>(null);

  const { currentRun, allRun } = state;
  const reduced = state.settings.reducedMotion;
  const unlockedGoods = GOOD_ORDER.filter((id) => isFairCompleted(allRun, GOODS[id].requiresFair));
  const queueCap = getMillQueueCap(allRun);
  const speed = getMillSpeedMultiplier(state);
  const canAutoLoop = allRun.workshopLevels.auto_mill_loop > 0;

  const triggerWorkshopBuy = (id: WorkshopUpgradeId) => {
    onBuyWorkshop(id);
    haptics.special(!reduced);
    if (!reduced) {
      setPoppedId(id);
      window.setTimeout(() => setPoppedId((cur) => (cur === id ? null : cur)), 280);
    }
  };

  // Atelier lists
  const visibleWorkshop = WORKSHOP_ORDER.filter(
    (id) =>
      isWorkshopUpgradeVisible(state, id) &&
      (filter === 'all' || WORKSHOP_UPGRADES[id].category === filter),
  );
  const lockedWorkshop = WORKSHOP_ORDER.filter(
    (id) =>
      !isWorkshopUpgradeVisible(state, id) &&
      (filter === 'all' || WORKSHOP_UPGRADES[id].category === filter),
  );
  const activeWorkshop = visibleWorkshop.filter(
    (id) => allRun.workshopLevels[id] < WORKSHOP_UPGRADES[id].maxLevel,
  );
  const maxedWorkshop = visibleWorkshop.filter(
    (id) => allRun.workshopLevels[id] >= WORKSHOP_UPGRADES[id].maxLevel,
  );

  return (
    <div className="space-y-2 pb-2">
      {/* 2-Tab Switcher: Atelier Permanent vs Meules (Craft) */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setSubTab('atelier')}
          className={`relative min-h-[36px] rounded-lg border-2 text-xs font-black flex items-center justify-center gap-1.5 transition active:scale-[0.98] ${
            subTab === 'atelier'
              ? 'bg-gradient-to-b from-[#d98c2b] to-[#a86214] border-[#ffd88a] text-white shadow-sm'
              : 'bg-[#2e2015]/90 border-[#5c4028] text-[#d9c19c]'
          }`}
        >
          <Hammer className="w-3.5 h-3.5" />
          <span>Atelier Permanent</span>
          {atelierBadge && subTab !== 'atelier' && (
            <span className="w-2.5 h-2.5 rounded-full bg-[#5bd446] border border-[#1a0f08]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setSubTab('craft')}
          className={`relative min-h-[36px] rounded-lg border-2 text-xs font-black flex items-center justify-center gap-1.5 transition active:scale-[0.98] ${
            subTab === 'craft'
              ? 'bg-gradient-to-b from-[#d98c2b] to-[#a86214] border-[#ffd88a] text-white shadow-sm'
              : 'bg-[#2e2015]/90 border-[#5c4028] text-[#d9c19c]'
          }`}
        >
          <Cog
            className={`w-3.5 h-3.5 ${
              currentRun.millSlots.some((s) => s.queued > 0) && !reduced ? 'animate-spin' : ''
            }`}
          />
          <span>Meules ({currentRun.millSlots.length})</span>
          {craftBadge && subTab !== 'craft' && (
            <span className="w-2.5 h-2.5 rounded-full bg-[#5bd446] border border-[#1a0f08]" />
          )}
        </button>
      </div>

      {subTab === 'atelier' ? (
        <div className="space-y-1.5">
          {/* Compact stock bar of crafted Mill goods */}
          <div className="flex flex-wrap items-center gap-1 bg-[#17100a]/85 border border-[#5c4028]/70 rounded-lg px-2 py-1">
            {unlockedGoods.map((goodId) => {
              const g = GOODS[goodId];
              return (
                <span
                  key={goodId}
                  className="inline-flex items-center gap-1 bg-[#2b1e13] border border-[#4f3824] rounded px-1.5 py-0.5 text-[10px] font-bold text-[#f7e7cc] tabular-nums"
                >
                  <span
                    className="w-2 h-2 rounded-[2px] shrink-0"
                    style={{ backgroundColor: g.color }}
                  />
                  <span>{g.name.split(' ')[0]}</span>
                  <strong className="text-[#ffd88a]">{formatNumber(currentRun.goods[goodId])}</strong>
                </span>
              );
            })}
          </div>

          {/* Filter pills */}
          <div className="grid grid-cols-4 gap-1">
            {ATELIER_FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`min-h-[28px] rounded-md border text-[10px] font-extrabold transition ${
                    active
                      ? 'bg-[#b86d1c] border-[#ffd275] text-white'
                      : 'bg-[#291c12]/90 border-[#523924] text-[#cfb691]'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          {/* Slim single-line permanent Workshop strips */}
          {activeWorkshop.map((id) => {
            const cfg = WORKSHOP_UPGRADES[id];
            const level = allRun.workshopLevels[id];
            const costs = cfg.costs[level];
            const affordable = canAffordCosts(currentRun, costs);
            const stat = getWorkshopStatTransition(id, level, cfg.maxLevel);

            return (
              <div
                key={id}
                className={`rounded-lg border-2 p-1 flex items-center gap-1.5 transition ${
                  poppedId === id ? 'animate-buy-pop' : ''
                } ${
                  affordable
                    ? 'bg-[#7d4914]/95 border-[#ffbe55] shadow-sm'
                    : 'bg-[#4f3013]/92 border-[#261607]'
                }`}
              >
                <div className="w-9 h-9 shrink-0 rounded-md bg-[#1c120a]/85 border border-black/40 flex items-center justify-center">
                  <img
                    src={getWorkshopUpgradeIconUrl(id)}
                    alt=""
                    aria-hidden="true"
                    className="w-7 h-7 pixelated"
                  />
                </div>

                <div className="flex-1 min-w-0 bg-[#140e09]/92 border border-black/60 rounded px-2 py-1 space-y-1">
                  <div className="flex items-center justify-between gap-1.5 leading-none">
                    <div className="text-[11px] font-extrabold text-[#fff4e0] truncate">
                      <span>{cfg.name}</span>
                      <span className="text-[#a38b70] mx-1">-</span>
                      <span className="tabular-nums text-[#e6d3b8]">{stat.cur}</span>
                      {stat.next && (
                        <>
                          <span className="text-[#ffbe55] mx-1">&gt;</span>
                          <span className="tabular-nums text-[#ffe399]">{stat.next}</span>
                        </>
                      )}
                    </div>
                    <span className="shrink-0 text-[9px] font-bold tabular-nums text-[#a89277]">
                      {level}/{cfg.maxLevel}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 overflow-hidden">
                    <div className="flex items-center gap-2 min-w-0 overflow-hidden">
                      {costs.map((c, idx) => renderWorkshopCost(state, c, idx))}
                    </div>
                    <span className="shrink-0 text-[9px] font-semibold text-[#b8a082] truncate">
                      {stat.tag}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!affordable}
                  onClick={() => triggerWorkshopBuy(id)}
                  className={`w-[64px] h-[42px] shrink-0 rounded-md border-2 border-b-[3px] text-[11px] font-black transition active:translate-y-0.5 active:border-b-2 active:scale-95 ${
                    affordable
                      ? 'bg-gradient-to-b from-[#f0a832] to-[#c47412] border-[#522d04] text-[#261202] hover:brightness-110 shadow-xs'
                      : 'bg-[#4f2723] border-[#26110e] text-[#b38984] cursor-not-allowed'
                  }`}
                >
                  Acheter
                </button>
              </div>
            );
          })}

          {maxedWorkshop.map((id) => {
            const cfg = WORKSHOP_UPGRADES[id];
            const stat = getWorkshopStatTransition(id, cfg.maxLevel, cfg.maxLevel);
            return (
              <div
                key={id}
                className="rounded-lg border-2 border-[#3b2510] bg-[#36220e]/80 px-1.5 py-1 flex items-center gap-1.5 opacity-85"
              >
                <img
                  src={getWorkshopUpgradeIconUrl(id)}
                  alt=""
                  aria-hidden="true"
                  className="w-6 h-6 pixelated shrink-0"
                />
                <div className="flex-1 min-w-0 bg-[#140e09]/80 rounded px-2 py-1 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#f0d8b0] truncate">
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

          {lockedWorkshop.slice(0, 3).map((id) => {
            const cfg = WORKSHOP_UPGRADES[id];
            const reqParts: string[] = [];
            if (cfg.minLevel && allRun.playerLevel < cfg.minLevel) {
              reqParts.push(`Niv. ${cfg.minLevel}`);
            }
            if (cfg.requiresFair && !isFairCompleted(allRun, cfg.requiresFair)) {
              reqParts.push(FAIRS[cfg.requiresFair].name);
            }
            if (
              cfg.minWave &&
              Math.max(currentRun.maxWaveUnlocked, allRun.highestWaveEver) < cfg.minWave
            ) {
              reqParts.push(`Vague ${cfg.minWave}`);
            }
            const unlockLabel =
              reqParts.length > 0 ? `Débloqué : ${reqParts.join(' • ')}` : `Débloqué Niv. ${cfg.minLevel ?? 1}`;
            return (
              <div
                key={id}
                className="rounded-lg border-2 border-[#261607] bg-[#382310]/80 px-2 py-1.5"
              >
                <div className="bg-[#140e09]/90 border border-black/50 rounded py-1.5 px-3 flex items-center justify-center gap-1.5 text-[11px] font-bold text-[#ccb99e]">
                  <Lock className="w-3 h-3 text-[#9e8a70]" />
                  <span>{unlockLabel}</span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Meules (Craft) View */
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1 text-[11px] font-extrabold text-[#f2dfb8]">
            <span>
              Réserves permanentes ({unlockedGoods.length}/{GOOD_ORDER.length})
            </span>
            <span className="tabular-nums text-[#ffd275]">Vitesse ×{speed.toFixed(2)}</span>
          </div>
          <div className="bg-[#291b10]/85 border border-[#7a522a]/70 rounded-lg px-2.5 py-1 text-[10px] font-bold text-[#e6cca4] text-center">
            Stocks moulus & fournées en cours conservés à chaque Ascension
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {unlockedGoods.map((goodId) => {
              const g = GOODS[goodId];
              return (
                <div
                  key={goodId}
                  className="bg-[#fcf5e6] border-2 border-[#cbb187] rounded-xl px-2.5 py-1.5 flex items-center justify-between"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-3 h-3 rounded-sm border border-[#3a2618] shrink-0"
                      style={{ backgroundColor: g.color }}
                    />
                    <span className="text-xs font-extrabold text-[#3a2618] truncate">{g.name}</span>
                  </div>
                  <span className="text-sm font-black tabular-nums text-[#4e341e]">
                    {formatNumber(currentRun.goods[goodId])}
                  </span>
                </div>
              );
            })}
          </div>

          {currentRun.millSlots.map((slot) => {
            const recipe = slot.recipeId ? GOODS[slot.recipeId] : null;
            const inputStock = recipe ? getResourceAmount(currentRun, recipe.inputId) : 0;
            const maxAffordable = recipe ? Math.floor(inputStock / recipe.inputAmount) : 0;
            const space = Math.max(0, queueCap - slot.queued);
            const canAdd = Math.min(maxAffordable, space);
            const pct =
              recipe && slot.queued > 0 ? Math.min(1, slot.progress / recipe.craftSeconds) : 0;
            const recipeSpeed = recipe ? getMillSpeedMultiplier(state, recipe.id) : speed;
            const remainingSeconds =
              recipe && slot.queued > 0 ? (recipe.craftSeconds - slot.progress) / recipeSpeed : 0;

            return (
              <div
                key={slot.id}
                className="bg-[#fcf5e6] border-2 border-[#cbb187] rounded-xl p-2.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Cog
                      className={`w-4 h-4 text-[#8c5918] ${
                        slot.queued > 0 && !reduced ? 'animate-spin' : ''
                      }`}
                    />
                    <span className="text-xs font-extrabold text-[#3a2618]">
                      Meule #{slot.id + 1}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {canAutoLoop && (
                      <button
                        type="button"
                        onClick={() => onToggleAutoLoop(slot.id)}
                        className={`px-2 py-0.5 rounded-lg border text-[11px] font-extrabold flex items-center gap-1 transition ${
                          slot.autoLoop
                            ? 'bg-[#5c9442] border-[#396127] text-white'
                            : 'bg-[#efe2c8] border-[#cbb187] text-[#5c422c]'
                        }`}
                      >
                        <RefreshCw className="w-3 h-3" />
                        Auto
                      </button>
                    )}
                    <span className="text-[11px] font-extrabold tabular-nums bg-[#efe2c8] rounded-md px-1.5 py-0.5 text-[#5c422c]">
                      File {slot.queued}/{queueCap}
                    </span>
                    {slot.queued > 0 && (
                      <button
                        type="button"
                        onClick={() => onCancelQueue(slot.id)}
                        title="Annuler la file et récupérer les ingrédients"
                        aria-label={`Annuler la file de la meule ${slot.id + 1}`}
                        className="w-6 h-6 rounded-md border border-[#b86d5c] bg-[#f7ded9] hover:bg-[#f2cac2] text-[#7d2414] flex items-center justify-center active:scale-95 transition"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Recipe selector pills */}
                <div className="flex flex-wrap gap-1.5">
                  {unlockedGoods.map((goodId) => {
                    const g = GOODS[goodId];
                    const selected = slot.recipeId === goodId;
                    const readyToCraft =
                      getResourceAmount(currentRun, g.inputId) >= g.inputAmount;
                    return (
                      <button
                        key={goodId}
                        type="button"
                        onClick={() => onSelectRecipe(slot.id, goodId)}
                        className={`relative min-h-[30px] px-2.5 rounded-lg border-2 text-xs font-extrabold transition ${
                          selected
                            ? 'bg-[#6c9a4b] border-[#3d5e27] text-white'
                            : 'bg-[#f5ead4] border-[#d2bc95] text-[#4e341e] hover:bg-[#fffaf0]'
                        }`}
                      >
                        {g.name}
                        {readyToCraft && !selected && (
                          <span className="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-[#5c9442] align-middle" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {recipe && (
                  <>
                    <div className="flex items-center justify-between text-[11px] text-[#6e5034] tabular-nums">
                      <span>
                        <strong className="text-[#3a2618]">
                          {recipe.inputAmount} {getResourceName(recipe.inputId)}
                        </strong>{' '}
                        • {formatNumber(inputStock)} dispo
                      </span>
                      <span className="font-bold">
                        {slot.queued > 0
                          ? formatDuration(remainingSeconds)
                          : formatDuration(recipe.craftSeconds / recipeSpeed)}
                      </span>
                    </div>

                    <div className="h-2.5 bg-[#e5d4b3] rounded-full overflow-hidden border border-[#bfa57a]">
                      <div
                        className="h-full bg-[#d98a36] transition-all duration-150"
                        style={{ width: `${Math.round(pct * 100)}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={canAdd < 1}
                        onClick={() => onQueueBatch(slot.id, 1)}
                        className="min-h-[40px] rounded-xl border-2 border-[#396127] bg-[#5c9442] text-white text-xs font-extrabold disabled:bg-[#e3d4b8] disabled:border-[#c4b08e] disabled:text-[#8c7558] active:scale-95 transition"
                      >
                        Lancer +1
                      </button>
                      <button
                        type="button"
                        disabled={canAdd < 1}
                        onClick={() => onQueueBatch(slot.id, canAdd)}
                        className="min-h-[40px] rounded-xl border-2 border-[#8c5918] bg-[#e09f3e] text-[#2b1a0c] text-xs font-extrabold disabled:bg-[#e3d4b8] disabled:border-[#c4b08e] disabled:text-[#8c7558] active:scale-95 transition"
                      >
                        Remplir (+{canAdd})
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
