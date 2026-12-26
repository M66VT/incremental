import { useState } from 'react';
import { Check, Lock, Sprout } from 'lucide-react';
import { haptics } from '../../audio/haptics';
import {
  ALMANAC_ORDER,
  ALMANAC_UPGRADES,
  MAX_ACTIVE_ALMANAC_TIER,
  STARTING_WAVE_TIERS,
} from '../../engine/config';
import { formatNumber } from '../../engine/format';
import { isAlmanacUpgradeVisible } from '../../engine/simulation';
import type {
  AlmanacCategory,
  AlmanacTier,
  AlmanacUpgradeId,
  GameState,
} from '../../engine/types';

interface AlmanacScreenProps {
  state: GameState;
  onBuyAlmanac: (id: AlmanacUpgradeId) => void;
}

const TIER_META: Record<
  AlmanacTier,
  { label: string; title: string; lockedSummary: string }
> = {
  1: {
    label: 'Palier 1',
    title: 'Fondations (Dégâts, Quantité & Pousse)',
    lockedSummary: '',
  },
  2: {
    label: 'Palier 2',
    title: 'Maîtrise des Moissons',
    lockedSummary: 'Brise-Rocher, Grosses ×3, Dorées ×4 & Outre d’Orage — prochainement.',
  },
  3: {
    label: 'Palier 3',
    title: 'Célérité & Vagues',
    lockedSummary: 'Saut +2 vagues, Vague de départ, Raccourci & Souffle d’Aube — prochainement.',
  },
};

const TIER_ORDER: AlmanacTier[] = [1, 2, 3];

const CATEGORY_DOT: Record<AlmanacCategory, string> = {
  speed: 'bg-[#4cc9f0]',
  power: 'bg-[#f06543]',
  economy: 'bg-[#73c95b]',
};

function getAlmanacTransition(
  id: AlmanacUpgradeId,
  lvl: number,
  max: number,
): { cur: string; next: string | null; tag: string } {
  const isMax = lvl >= max;
  switch (id) {
    case 'wave_skip':
      return { cur: `${lvl * 2}%`, next: isMax ? null : `${(lvl + 1) * 2}%`, tag: 'Sauter +2 vagues' };
    case 'wave_momentum':
      return { cur: `-${lvl * 3}%`, next: isMax ? null : `-${(lvl + 1) * 3}%`, tag: 'Récoltes par vague' };
    case 'starting_wave':
      return {
        cur: `Vague ${STARTING_WAVE_TIERS[lvl]}`,
        next: isMax ? null : `Vague ${STARTING_WAVE_TIERS[lvl + 1]}`,
        tag: 'Vague de départ',
      };
    case 'swift_sprout':
      return { cur: `+${lvl * 3}%`, next: isMax ? null : `+${(lvl + 1) * 3}%`, tag: 'Pré-pousse départ' };
    case 'spring_momentum':
      return { cur: `+${lvl}`, next: isMax ? null : `+${lvl + 1}`, tag: 'Faux & Terre départ' };
    case 'ancestral_steel':
      return { cur: `+${lvl * 10}%`, next: isMax ? null : `+${(lvl + 1) * 10}%`, tag: 'Dégâts de la faux' };
    case 'wall_breaker':
      return { cur: `+${lvl * 10}%`, next: isMax ? null : `+${(lvl + 1) * 10}%`, tag: 'Dégâts murs & grosses' };
    case 'season_might':
      return { cur: `+${lvl}%`, next: isMax ? null : `+${lvl + 1}%`, tag: 'Faux par niv. saison' };
    case 'living_spring':
      return { cur: `+${lvl * 8}%`, next: isMax ? null : `+${(lvl + 1) * 8}%`, tag: 'Eau & pousse' };
    case 'critical_scythe':
      return { cur: `+${lvl}%`, next: isMax ? null : `+${lvl + 1}%`, tag: 'Chance Critique' };
    case 'soil_memory':
      return { cur: `+${lvl * 10}%`, next: isMax ? null : `+${(lvl + 1) * 10}%`, tag: 'Quantité récoltée' };
    case 'abundant_soil':
      return { cur: `+${lvl}%`, next: isMax ? null : `+${lvl + 1}%`, tag: 'Grosses récoltes ×3' };
    case 'golden_seeds':
      return { cur: `+${lvl}%`, next: isMax ? null : `+${lvl + 1}%`, tag: 'Parcelles dorées ×4' };
    case 'offline_efficiency':
      return { cur: `${40 + lvl * 6}%`, next: isMax ? null : `${40 + (lvl + 1) * 6}%`, tag: 'Gain hors-ligne' };
    case 'extra_mill_slot':
      return { cur: `${1 + lvl} meule${lvl > 0 ? 's' : ''}`, next: isMax ? null : `${2 + lvl}`, tag: 'Meules au Moulin' };
    case 'tool_reservoir':
      return { cur: `+${lvl * 6}%`, next: isMax ? null : `+${(lvl + 1) * 6}%`, tag: 'Recharge & charges' };
  }
}

export function AlmanacScreen({ state, onBuyAlmanac }: AlmanacScreenProps) {
  const [selectedTier, setSelectedTier] = useState<AlmanacTier>(1);
  const [poppedId, setPoppedId] = useState<string | null>(null);
  const { allRun } = state;
  const reduced = state.settings.reducedMotion;

  const triggerBuy = (id: AlmanacUpgradeId) => {
    onBuyAlmanac(id);
    haptics.special(!reduced);
    if (!reduced) {
      setPoppedId(id);
      window.setTimeout(() => setPoppedId((cur) => (cur === id ? null : cur)), 280);
    }
  };

  const tierLocked = selectedTier > MAX_ACTIVE_ALMANAC_TIER;
  const tierIds = ALMANAC_ORDER.filter((id) => ALMANAC_UPGRADES[id].tier === selectedTier);
  const visibleIds = tierIds.filter((id) => isAlmanacUpgradeVisible(state, id));

  const activeIds = visibleIds.filter(
    (id) => allRun.almanacLevels[id] < ALMANAC_UPGRADES[id].maxLevel,
  );
  const maxedIds = visibleIds.filter(
    (id) => allRun.almanacLevels[id] >= ALMANAC_UPGRADES[id].maxLevel,
  );

  return (
    <div className="space-y-1.5 pb-2">
      {/* Centered divider with live Seed balance */}
      <div className="flex items-center gap-2 px-1 py-0.5">
        <div className="h-[2px] flex-1 bg-[#a675db]/50 rounded-full" />
        <span className="inline-flex items-center gap-1 text-[11px] font-black text-[#e8d1ff] tabular-nums">
          <Sprout className="w-3.5 h-3.5 text-[#d7a8ff]" />
          {formatNumber(allRun.ancestralSeeds)} Graines
        </span>
        <div className="h-[2px] flex-1 bg-[#a675db]/50 rounded-full" />
      </div>

      {/* Ascension Tier Switcher: Palier 1 active, Palier 2 & 3 locked for now */}
      <div className="grid grid-cols-3 gap-1">
        {TIER_ORDER.map((tier) => {
          const active = selectedTier === tier;
          const locked = tier > MAX_ACTIVE_ALMANAC_TIER;
          return (
            <button
              key={tier}
              type="button"
              onClick={() => setSelectedTier(tier)}
              className={`min-h-[32px] rounded-md border text-[11px] font-black flex items-center justify-center gap-1 transition ${
                active
                  ? locked
                    ? 'bg-[#3c2b4f] border-[#9678b8] text-[#e0cdf5]'
                    : 'bg-[#7b46b5] border-[#d39cff] text-white shadow-xs'
                  : 'bg-[#2a1d38]/90 border-[#4d3369] text-[#b49ec9]'
              }`}
            >
              {locked && <Lock className="w-3 h-3 opacity-80" />}
              <span>{TIER_META[tier].label}</span>
            </button>
          );
        })}
      </div>

      <div className="text-[10px] font-extrabold text-center text-[#cbb6de] pb-0.5">
        {TIER_META[selectedTier].title}
      </div>

      {tierLocked && visibleIds.length === 0 ? (
        <div className="rounded-xl border-2 border-[#3b2554] bg-[#211530]/90 p-4 text-center space-y-2">
          <div className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#382352] border border-[#7c56a8] text-[#d7b5ff]">
            <Lock className="w-4 h-4" />
          </div>
          <div className="text-xs font-black text-[#f0e0ff]">
            {TIER_META[selectedTier].label} verrouillé pour l’instant
          </div>
          <p className="text-[11px] font-semibold text-[#c5b1d9] leading-snug">
            {TIER_META[selectedTier].lockedSummary}
          </p>
        </div>
      ) : (
        <>
          {/* Slim single-line Obelisk-style upgrade strips */}
          {activeIds.map((id) => {
            const cfg = ALMANAC_UPGRADES[id];
            const level = allRun.almanacLevels[id];
            const cost = cfg.seedCosts[level];
            const affordable = allRun.ancestralSeeds >= cost;
            const stat = getAlmanacTransition(id, level, cfg.maxLevel);

            return (
              <div
                key={id}
                className={`rounded-lg border-2 p-1 flex items-center gap-1.5 transition ${
                  poppedId === id ? 'animate-buy-pop' : ''
                } ${
                  affordable
                    ? 'bg-[#5c308c]/95 border-[#c68cff] shadow-sm'
                    : 'bg-[#3d2557]/92 border-[#1f112e]'
                }`}
              >
                <div className="flex-1 min-w-0 bg-[#140e1a]/92 border border-black/60 rounded px-2 py-1 space-y-1">
                  <div className="flex items-center justify-between gap-1.5 leading-none">
                    <div className="flex items-center gap-1.5 min-w-0 text-[11px] font-extrabold text-[#f7f2fc] truncate">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${CATEGORY_DOT[cfg.category]}`}
                      />
                      <span className="truncate">
                        {cfg.name}
                        <span className="text-[#9986ad] mx-1">-</span>
                        <span className="tabular-nums text-[#d8cae6]">{stat.cur}</span>
                        {stat.next && (
                          <>
                            <span className="text-[#d39cff] mx-1">&gt;</span>
                            <span className="tabular-nums text-[#e6c4ff]">{stat.next}</span>
                          </>
                        )}
                      </span>
                    </div>
                    <span className="shrink-0 text-[9px] font-bold tabular-nums text-[#a28eb8]">
                      {level}/{cfg.maxLevel}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[10px] leading-none">
                    <span
                      className={`inline-flex items-center gap-1 font-bold tabular-nums ${
                        affordable ? 'text-[#e3c7ff]' : 'text-[#c98b94]'
                      }`}
                    >
                      <Sprout className="w-3 h-3 text-[#d7a8ff] shrink-0" />
                      {formatNumber(allRun.ancestralSeeds)}/{formatNumber(cost)}
                    </span>
                    <span className="text-[9px] font-semibold text-[#bca9cf] truncate">
                      {stat.tag}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!affordable}
                  onClick={() => triggerBuy(id)}
                  className={`w-[64px] h-[42px] shrink-0 rounded-md border-2 border-b-[3px] text-[11px] font-black transition active:translate-y-0.5 active:border-b-2 active:scale-95 ${
                    affordable
                      ? 'bg-gradient-to-b from-[#985bd4] to-[#6d37a3] border-[#30124f] text-white hover:brightness-110'
                      : 'bg-[#4f272f] border-[#261116] text-[#b38990] cursor-not-allowed'
                  }`}
                >
                  Acheter
                </button>
              </div>
            );
          })}

          {maxedIds.map((id) => {
            const cfg = ALMANAC_UPGRADES[id];
            const stat = getAlmanacTransition(id, cfg.maxLevel, cfg.maxLevel);
            return (
              <div
                key={id}
                className="rounded-lg border-2 border-[#2a183d] bg-[#2e1c42]/80 px-1.5 py-1 flex items-center gap-1.5 opacity-85"
              >
                <div className="flex-1 min-w-0 bg-[#140e1a]/80 rounded px-2 py-1 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#d9c2f0] truncate">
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
        </>
      )}
    </div>
  );
}
