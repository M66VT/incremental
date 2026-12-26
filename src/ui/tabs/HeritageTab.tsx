import { useState } from 'react';
import {
  ArrowUpCircle,
  BookOpen,
  Crown,
  FastForward,
  Lock,
  Sparkles,
  TreeDeciduous,
  Trophy,
} from 'lucide-react';
import {
  ASCENSION_RANKS,
  ASCENSION_UNLOCK_WAVE,
  CALENDAR_SEASONS,
  COMPANION_ORDER,
  COMPANIONS,
} from '../../engine/config';
import { formatNumber } from '../../engine/format';
import {
  canAscend,
  getAncestralSeedPreview,
  getAscensionRankBonuses,
  getAstralCritChance,
  getChainScytheChance,
  getCompanionXpRequired,
  getCritChance,
  getEffectiveHighestWave,
  getEligibleAscensionRank,
  getGiantChance,
  getGoldenChance,
  getNextAscensionRankConfig,
  getNextCalendarSeason,
  getOfflineConfig,
  getScythePower,
  getStartingWave,
  getWaveSkipChance,
  getYearRingPreview,
  isCompanionUnlocked,
  willAscensionTriggerNewYear,
} from '../../engine/simulation';
import type { GameState } from '../../engine/types';
import { InfoTip } from '../InfoTip';

interface HeritageTabProps {
  state: GameState;
  onTriggerPrestige: () => void;
  onOpenAlmanac: () => void;
}

export function HeritageTab({
  state,
  onTriggerPrestige,
  onOpenAlmanac,
}: HeritageTabProps) {
  const [confirmAscend, setConfirmAscend] = useState(false);
  const { currentRun, allRun } = state;

  const unlocked = canAscend(state);
  const seedPreview = getAncestralSeedPreview(state);
  const rankBonuses = getAscensionRankBonuses(allRun);
  const nextRank = getNextAscensionRankConfig(allRun);
  const eligibleRank = getEligibleAscensionRank(state);
  const willRankUp = eligibleRank > allRun.ascensionRank;
  const highestWave = getEffectiveHighestWave(state);
  const currentRankTitle =
    allRun.ascensionRank > 0
      ? ASCENSION_RANKS[allRun.ascensionRank - 1]?.title ?? `Rang ${allRun.ascensionRank}`
      : 'Moissonneur du Val';

  const startWave = getStartingWave(allRun);
  const waveSkipPct = Math.round(getWaveSkipChance(state) * 100);
  const quotaRedPct = Math.min(55, allRun.almanacLevels.wave_momentum * 3);
  const nextSeasonCfg = CALENDAR_SEASONS[getNextCalendarSeason(allRun)];
  const willTriggerNewYear = willAscensionTriggerNewYear(allRun);
  const ringsPreview = getYearRingPreview(state);

  const offlineCfg = getOfflineConfig(allRun);
  const goldenPct = Math.round(getGoldenChance(state) * 100);
  const giantPct = Math.round(getGiantChance(state) * 100);
  const critPct = Math.round(getCritChance(state) * 100);
  const astralPct = Math.round(getAstralCritChance(state) * 100);
  const chainPct = Math.round(getChainScytheChance(state) * 100);
  const scythePower = getScythePower(state);

  const treeStageLabel =
    allRun.year >= 3 || allRun.sanctuary100Cleared
      ? 'Arbre-Lanterne céleste (Acte III)'
      : allRun.year >= 2
        ? 'Arbre d’automne doré (Acte II)'
        : 'Pommier du terroir (Acte I)';

  return (
    <div className="space-y-3 pb-4">
      {/* Sanctuary 100 Trophy Banner */}
      {allRun.sanctuary100Cleared && (
        <section className="bg-gradient-to-r from-[#223e5e] to-[#442c66] border-2 border-[#7ef0ff] rounded-xl p-3 text-[#e6fbff] flex items-center gap-2.5 shadow-sm">
          <Trophy className="w-6 h-6 text-[#ffe066] shrink-0" />
          <div>
            <div className="text-xs font-black uppercase tracking-wider text-[#ffe066]">
              Maître des 100 Vagues
            </div>
            <p className="text-[11px] opacity-95">
              Sanctuaire de la Vague 100 vaincu — bonus permanent <strong>×2 Graines d’Ascension</strong> !
            </p>
          </div>
        </section>
      )}

      {/* 1. Obelisk-Style Ascension Rank Card */}
      <section className="bg-gradient-to-br from-[#352966] via-[#2b2254] to-[#1e173d] border-2 border-[#7b6bd4] rounded-2xl p-3.5 text-[#f4f2ff] space-y-2.5 shadow-md">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[#b8c4ff]">
              <ArrowUpCircle className="w-3.5 h-3.5 text-[#ffe066]" />
              <span>Rang d’Ascension {allRun.ascensionRank} / {ASCENSION_RANKS.length}</span>
            </div>
            <div className="text-base font-black leading-tight mt-0.5 text-[#fff7d6]">
              {currentRankTitle}
            </div>
          </div>
          <span className="text-xs font-black tabular-nums bg-white/15 border border-[#b78bd4] text-[#f5e6ff] rounded-xl px-2.5 py-1">
            {formatNumber(allRun.ancestralSeeds)} Graines
          </span>
        </div>

        {/* Active permanent rank multipliers */}
        <div className="grid grid-cols-4 gap-1.5 text-center">
          <div className="bg-black/25 rounded-lg py-1 px-1">
            <div className="text-[9px] text-[#c7c2eb] font-bold">Faux</div>
            <div className="text-xs font-black text-[#ffe066] tabular-nums">
              +{Math.round(rankBonuses.powerBonus * 100)}%
            </div>
          </div>
          <div className="bg-black/25 rounded-lg py-1 px-1">
            <div className="text-[9px] text-[#c7c2eb] font-bold">Récolte</div>
            <div className="text-xs font-black text-[#a8f08f] tabular-nums">
              +{Math.round(rankBonuses.yieldBonus * 100)}%
            </div>
          </div>
          <div className="bg-black/25 rounded-lg py-1 px-1">
            <div className="text-[9px] text-[#c7c2eb] font-bold">Vitesse</div>
            <div className="text-xs font-black text-[#8ef0ff] tabular-nums">
              +{Math.round(rankBonuses.speedBonus * 100)}%
            </div>
          </div>
          <div className="bg-black/25 rounded-lg py-1 px-1">
            <div className="text-[9px] text-[#c7c2eb] font-bold">Saut +2</div>
            <div className="text-xs font-black text-[#e0b8ff] tabular-nums">
              +{Math.round(rankBonuses.bonusWaveSkip * 100)}%
            </div>
          </div>
        </div>

        {/* Next Rank objective */}
        {nextRank && (
          <div className="bg-black/25 border border-white/15 rounded-xl p-2 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-extrabold">
              <span className={willRankUp ? 'text-[#8ff578]' : 'text-[#d8d4f7]'}>
                {willRankUp
                  ? `★ Rang ${eligibleRank} prêt (+Faux, Récolte & Vitesse)`
                  : `Rang ${nextRank.rank} : atteindre la Vague ${nextRank.requiredWave}`}
              </span>
              <span className="tabular-nums text-[#ffe066]">
                {highestWave}/{nextRank.requiredWave}
              </span>
            </div>
            <div className="h-1.5 bg-black/40 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all ${willRankUp ? 'bg-[#6ee354]' : 'bg-[#9478e8]'}`}
                style={{
                  width: `${Math.min(100, Math.round((highestWave / nextRank.requiredWave) * 100))}%`,
                }}
              />
            </div>
          </div>
        )}
      </section>

      {/* 2. Ascension Portal & Speed Summary */}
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
            <div className="bg-[#efe0fa] border border-[#b78bd4] rounded-xl p-2 space-y-2">
              <div className="text-[11px] font-extrabold text-[#472959] text-center">
                Redémarrer à la Vague {startWave} ({nextSeasonCfg.name}) pour +{formatNumber(seedPreview)} Graines ?
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmAscend(false)}
                  className="min-h-[38px] rounded-xl border-2 border-[#cbb187] bg-[#fcf5e6] text-[#3a2618] text-xs font-extrabold"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmAscend(false);
                    onTriggerPrestige();
                  }}
                  className="min-h-[38px] rounded-xl border-2 border-[#452061] bg-[#7e4da6] text-white text-xs font-black"
                >
                  Confirmer ★
                </button>
              </div>
            </div>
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

      {/* 3. Persistent Companions */}
      <section className="space-y-2">
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6e5034]">
          Compagnons permanents
        </div>
        {COMPANION_ORDER.map((id) => {
          const cfg = COMPANIONS[id];
          const compUnlocked = isCompanionUnlocked(allRun, id);
          const comp = allRun.companions[id];
          const req = getCompanionXpRequired(comp.level);
          const pct = Math.min(1, comp.xp / req);

          if (!compUnlocked) {
            return (
              <div
                key={id}
                className="bg-[#e6d7bd] border-2 border-[#cbb794] rounded-xl p-2.5 flex items-center gap-2 text-xs text-[#7a6349]"
              >
                <Lock className="w-4 h-4 shrink-0" />
                <div>
                  <span className="font-extrabold">{cfg.name}</span> — {cfg.unlockHint}
                </div>
              </div>
            );
          }

          return (
            <div
              key={id}
              className="bg-[#fcf5e6] border-2 border-[#cbb187] rounded-xl p-2.5 space-y-1"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#3a2618]">
                  <Crown className="w-4 h-4 text-[#d99626]" />
                  <span>{cfg.name}</span>
                </div>
                <span className="text-xs font-black text-[#5c9442] tabular-nums">
                  Niv. {comp.level}
                </span>
              </div>
              <div className="text-[11px] font-bold text-[#4e341e]">{cfg.bonusPerLevelLabel}</div>
              <div className="h-1.5 bg-[#e5d4b3] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#d99626] transition-all"
                  style={{ width: `${Math.round(pct * 100)}%` }}
                />
              </div>
              <div className="text-[10px] text-[#7d6245] tabular-nums">
                XP : {formatNumber(comp.xp)} / {formatNumber(req)}
              </div>
            </div>
          );
        })}
      </section>

      {/* 4. Mother Tree & Live Stats */}
      <section className="bg-[#fcf5e6] border-2 border-[#cbb187] rounded-xl p-3 space-y-1.5">
        <div className="flex items-center gap-1.5 text-sm font-extrabold text-[#3a2618]">
          <TreeDeciduous className="w-4 h-4 text-[#5c9442]" />
          <span>Arbre-Mère • {treeStageLabel}</span>
        </div>
        <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
          <div className="bg-[#f2e6cf] rounded-lg px-2.5 py-1.5">
            <div className="text-[10px] font-bold text-[#7d6245]">Puissance Faux / Crit</div>
            <div className="font-black text-[#3a2618] tabular-nums">
              {formatNumber(scythePower)} • {critPct}%
            </div>
          </div>
          <div className="bg-[#f2e6cf] rounded-lg px-2.5 py-1.5">
            <div className="text-[10px] font-bold text-[#7d6245]">Grosses ×3 / Dorées ×4</div>
            <div className="font-black text-[#3a2618] tabular-nums">
              {giantPct}% / {goldenPct}%
            </div>
          </div>
          <div className="bg-[#f2e6cf] rounded-lg px-2.5 py-1.5">
            <div className="text-[10px] font-bold text-[#7d6245]">Chaîne / Astral ×5</div>
            <div className="font-black text-[#3a2618] tabular-nums">
              {chainPct}% / {astralPct}%
            </div>
          </div>
          <div className="bg-[#f2e6cf] rounded-lg px-2.5 py-1.5">
            <div className="text-[10px] font-bold text-[#7d6245]">Rendement hors-ligne</div>
            <div className="font-black text-[#3a2618] tabular-nums">
              {Math.round(offlineCfg.efficiency * 100)} % ({offlineCfg.maxSeconds / 3600}h)
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
