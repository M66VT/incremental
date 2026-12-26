import { useState } from 'react';
import { Lock, Sprout } from 'lucide-react';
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
import { SectionDivider } from '../shared/SectionDivider';
import { SubTabBar } from '../shared/SubTabBar';
import { MaxedUpgradeStrip, UpgradeStrip } from '../shared/UpgradeStrip';
import { useBuyPop } from '../shared/useBuyPop';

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
  const { allRun } = state;
  const reduced = state.settings.reducedMotion;
  const { poppedId, triggerPop } = useBuyPop(reduced);

  const triggerBuy = (id: AlmanacUpgradeId) => {
    onBuyAlmanac(id);
    haptics.special(!reduced);
    triggerPop(id);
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
      <SectionDivider
        lineClassName="bg-[#a675db]/50"
        labelClassName="inline-flex items-center gap-1 text-[11px] font-black text-[#e8d1ff] tabular-nums"
      >
        <Sprout className="w-3.5 h-3.5 text-[#d7a8ff]" />
        {formatNumber(allRun.ancestralSeeds)} Graines
      </SectionDivider>

      <SubTabBar
        tone="purple"
        activeId={String(selectedTier)}
        onChange={(id) => setSelectedTier(Number(id) as AlmanacTier)}
        tabs={TIER_ORDER.map((tier) => ({
          id: String(tier),
          label: TIER_META[tier].label,
          locked: tier > MAX_ACTIVE_ALMANAC_TIER,
        }))}
      />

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
          {activeIds.map((id) => {
            const cfg = ALMANAC_UPGRADES[id];
            const level = allRun.almanacLevels[id];
            const cost = cfg.seedCosts[level];
            const affordable = allRun.ancestralSeeds >= cost;
            const stat = getAlmanacTransition(id, level, cfg.maxLevel);

            return (
              <UpgradeStrip
                key={id}
                tone="purple"
                name={cfg.name}
                cur={stat.cur}
                next={stat.next}
                level={level}
                maxLevel={cfg.maxLevel}
                tag={stat.tag}
                affordable={affordable}
                popped={poppedId === id}
                titlePrefix={
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${CATEGORY_DOT[cfg.category]}`}
                  />
                }
                costSlot={
                  <span
                    className={`inline-flex items-center gap-1 font-bold tabular-nums ${
                      affordable ? 'text-[#e3c7ff]' : 'text-[#c98b94]'
                    }`}
                  >
                    <Sprout className="w-3 h-3 text-[#d7a8ff] shrink-0" />
                    {formatNumber(allRun.ancestralSeeds)}/{formatNumber(cost)}
                  </span>
                }
                onBuy={() => triggerBuy(id)}
              />
            );
          })}

          {maxedIds.map((id) => {
            const cfg = ALMANAC_UPGRADES[id];
            const stat = getAlmanacTransition(id, cfg.maxLevel, cfg.maxLevel);
            return (
              <MaxedUpgradeStrip key={id} tone="purple" name={cfg.name} cur={stat.cur} />
            );
          })}
        </>
      )}
    </div>
  );
}
