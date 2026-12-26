import { useState } from 'react';
import { BookOpen, FastForward, Lock, Sparkles } from 'lucide-react';
import { ASCENSION_UNLOCK_WAVE, CALENDAR_SEASONS } from '../../../engine/config';
import { formatNumber } from '../../../engine/format';
import {
  canAscend,
  getAncestralSeedPreview,
  getEligibleAscensionRank,
  getNextCalendarSeason,
  getStartingWave,
  getWaveSkipChance,
  getYearRingPreview,
  willAscensionTriggerNewYear,
} from '../../../engine/simulation';
import type { GameState } from '../../../engine/types';
import { InfoTip } from '../../InfoTip';
import { ConfirmActionPanel } from '../../shared/ConfirmActionPanel';

interface AscensionPortalCardProps {
  state: GameState;
  onTriggerPrestige: () => void;
  onOpenAlmanac: () => void;
}

export function AscensionPortalCard({
  state,
  onTriggerPrestige,
  onOpenAlmanac,
}: AscensionPortalCardProps) {
  const [confirmAscend, setConfirmAscend] = useState(false);
  const { currentRun, allRun } = state;

  const unlocked = canAscend(state);
  const seedPreview = getAncestralSeedPreview(state);
  const eligibleRank = getEligibleAscensionRank(state);
  const willRankUp = eligibleRank > allRun.ascensionRank;

  const startWave = getStartingWave(allRun);
  const waveSkipPct = Math.round(getWaveSkipChance(state) * 100);
  const quotaRedPct = Math.min(55, allRun.almanacLevels.wave_momentum * 3);
  const nextSeasonCfg = CALENDAR_SEASONS[getNextCalendarSeason(allRun)];
  const willTriggerNewYear = willAscensionTriggerNewYear(allRun);
  const ringsPreview = getYearRingPreview(state);

  return (
    <section className="bg-[#f7edd9] border-2 border-[#9e74b8] rounded-2xl p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-sm font-black text-[#472959]">
          <Sparkles className="w-4 h-4 text-[#8c52b3]" />
          <span>Ascension • An {allRun.year}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-extrabold text-[#6b4885] tabular-nums">
            #{allRun.totalAscensions}
          </span>
          <InfoTip
            title="Ascension"
            tips={[
              'Redémarre les vagues, l’or, les récoltes brutes, l’Établi et les Contrats pour récolter des Graines d’Ascension et monter de Rang.',
              'Moulin (Atelier, stocks moulus & fournées en cours), Rangs, Foires, Ambre ✦, Almanach, Saisons, Herbier et Compagnons sont conservés à vie.',
            ]}
          />
        </div>
      </div>

      {/* Speed / Wave Reduction preview */}
      <div className="grid grid-cols-3 gap-1.5 text-center">
        <div className="bg-[#fcf5e6] border border-[#d6c09a] rounded-xl py-1.5 px-1">
          <div className="text-[9px] font-bold text-[#7d6245]">Vague départ</div>
          <div className="text-xs font-black text-[#3a2618] tabular-nums">Vague {startWave}</div>
        </div>
        <div className="bg-[#fcf5e6] border border-[#d6c09a] rounded-xl py-1.5 px-1">
          <div className="text-[9px] font-bold text-[#7d6245]">Saut +2 vagues</div>
          <div className="text-xs font-black text-[#2a6b82] tabular-nums">{waveSkipPct}%</div>
        </div>
        <div className="bg-[#fcf5e6] border border-[#d6c09a] rounded-xl py-1.5 px-1">
          <div className="text-[9px] font-bold text-[#7d6245]">Récoltes / vague</div>
          <div className="text-xs font-black text-[#3b6e22] tabular-nums">-{quotaRedPct}%</div>
        </div>
      </div>

      {/* Clear, zero-jargon preview of what this Ascension gives */}
      {unlocked && (seedPreview > 0 || willRankUp) && (
        <div className="bg-[#efe0fa] border border-[#c39ce0] rounded-xl px-2.5 py-2 space-y-1 text-[11px] font-bold text-[#3f2057]">
          <div className="flex items-center justify-between">
            <span>Graines gagnées (Almanach)</span>
            <span className="font-black text-[#6a289e] tabular-nums">
              +{formatNumber(seedPreview)} Graines
            </span>
          </div>
          {willRankUp && (
            <div className="flex items-center justify-between text-[#2a5c18]">
              <span>Nouveau Rang d’Ascension</span>
              <span className="font-black">Rang {eligibleRank} (bonus à vie)</span>
            </div>
          )}
          <div className="flex items-center justify-between text-[#5c3d75]">
            <span>Prochaine saison</span>
            <span className="font-black">
              {nextSeasonCfg.name}
              {willTriggerNewYear ? ` • An ${allRun.year + 1} (+${ringsPreview} Anneaux)` : ''}
            </span>
          </div>
        </div>
      )}

      {unlocked ? (
        !confirmAscend ? (
          <button
            type="button"
            disabled={seedPreview <= 0 && !willRankUp}
            onClick={() => setConfirmAscend(true)}
            className={`w-full min-h-[44px] rounded-xl border-2 border-b-4 border-[#452061] bg-gradient-to-b from-[#8b55b8] to-[#6d3b96] text-white text-xs font-black shadow-sm disabled:opacity-45 active:translate-y-0.5 active:border-b-2 transition ${
              (seedPreview > 0 || willRankUp) && !state.settings.reducedMotion
                ? 'btn-shimmer'
                : ''
            }`}
          >
            Lancer l’Ascension
          </button>
        ) : (
          <ConfirmActionPanel
            tone="purple"
            prompt={`Redémarrer à la Vague ${startWave} (${nextSeasonCfg.name}) pour +${formatNumber(seedPreview)} Graines ?`}
            confirmLabel="Confirmer ★"
            onCancel={() => setConfirmAscend(false)}
            onConfirm={() => {
              setConfirmAscend(false);
              onTriggerPrestige();
            }}
          />
        )
      ) : (
        <div className="flex items-center justify-between bg-[#ebe1cf] border border-[#cbb794] rounded-xl px-3 py-2 text-xs font-bold text-[#6e5034]">
          <span className="flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            Débloqué à la Vague {ASCENSION_UNLOCK_WAVE}
          </span>
          <span className="tabular-nums">
            Vague {currentRun.maxWaveUnlocked}/{ASCENSION_UNLOCK_WAVE}
          </span>
        </div>
      )}

      <button
        type="button"
        onClick={onOpenAlmanac}
        className="w-full min-h-[40px] rounded-xl border-2 border-[#9e74b8] bg-[#fcf5e6] hover:bg-white text-[#472959] text-xs font-extrabold flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
      >
        <BookOpen className="w-4 h-4" />
        <span>Almanach</span>
        <FastForward className="w-3.5 h-3.5" />
      </button>
    </section>
  );
}
