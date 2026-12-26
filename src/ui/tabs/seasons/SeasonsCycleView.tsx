import { CircleDot, Flame, Gem, Sparkles } from 'lucide-react';
import { CALENDAR_SEASON_ORDER, CALENDAR_SEASONS } from '../../../engine/config';
import {
  getNextCalendarSeason,
  getSolsticeAmberPreview,
  getYearRingPreview,
  willAscensionTriggerNewYear,
} from '../../../engine/simulation';
import type { CalendarSeasonId, GameState } from '../../../engine/types';
import { InfoTip } from '../../InfoTip';
import { SeasonGlyph } from '../../shared/resourceMeta';

interface SeasonsCycleViewProps {
  state: GameState;
  onSelectPreferredSeason: (season: CalendarSeasonId | null) => void;
}

export function SeasonsCycleView({
  state,
  onSelectPreferredSeason,
}: SeasonsCycleViewProps) {
  const { allRun } = state;
  const currentCfg = CALENDAR_SEASONS[allRun.calendarSeason];
  const nextSeason = getNextCalendarSeason(allRun);
  const nextCfg = CALENDAR_SEASONS[nextSeason];
  const willTriggerNewYear = willAscensionTriggerNewYear(allRun);
  const seasonStepInYear = Math.min(4, allRun.seasonsCompletedThisYear + 1);
  const ringsPreview = getYearRingPreview(state);
  const amberPreview = getSolsticeAmberPreview(allRun);
  const canPickSeason = allRun.yearUpgradeLevels.calendar_mastery > 0;
  const yearPassivePct = Math.max(0, allRun.year - 1) * 4;

  return (
    <div className="space-y-2">
      {/* Active Season Hero Card */}
      <section
        style={{
          backgroundColor: `${currentCfg.bgTint}ee`,
          borderColor: allRun.isRadiantSeason ? '#ffd447' : currentCfg.accentColor,
        }}
        className="border-2 rounded-xl p-2.5 text-[#fff7eb] space-y-2 shadow-md"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              style={{ color: currentCfg.accentColor }}
              className="w-8 h-8 rounded-lg bg-black/35 border border-white/15 flex items-center justify-center shrink-0"
            >
              <SeasonGlyph id={currentCfg.id} className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-black truncate">{currentCfg.name}</span>
                {allRun.isRadiantSeason && (
                  <span className="text-[9px] font-black bg-[#ffd447] text-[#2b1502] px-1.5 py-0.5 rounded-full inline-flex items-center gap-0.5">
                    <Sparkles className="w-2.5 h-2.5" />
                    RADIEUSE ×1,5
                  </span>
                )}
              </div>
              <div className="text-[10px] font-bold opacity-85 truncate">
                {currentCfg.title} • An {allRun.year}
              </div>
            </div>
          </div>

          <InfoTip
            tone="dark"
            title="Saisons & Années"
            tips={[
              'Chaque Ascension fait avancer d’une saison : Printemps → Été → Automne → Hiver.',
              'Terminer l’Hiver après 4 saisons complètes déclenche le Solstice (Nouvelle Année) : +Anneaux ◎, +Ambre ✦ et +4 % Faux/Récolte/Graines à vie.',
              'Dépense tes Anneaux ◎ dans l’onglet Années pour renforcer chaque saison !',
            ]}
          />
        </div>

        <div className="bg-black/30 border border-white/10 rounded-lg px-2.5 py-1.5 space-y-1">
          {currentCfg.bullets.map((b, i) => (
            <div
              key={i}
              className="text-[11px] font-bold text-[#f7efe0] leading-snug flex items-start gap-1.5"
            >
              <span style={{ color: currentCfg.accentColor }}>•</span>
              <span>{b}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 4-Season Cycle Wheel Strip */}
      <div className="grid grid-cols-4 gap-1">
        {CALENDAR_SEASON_ORDER.map((sid) => {
          const cfg = CALENDAR_SEASONS[sid];
          const isCurrent = allRun.calendarSeason === sid;
          const isNext = nextSeason === sid;
          return (
            <div
              key={sid}
              style={{
                borderColor: isCurrent ? cfg.accentColor : undefined,
              }}
              className={`rounded-lg border-2 px-1.5 py-1.5 flex flex-col items-center gap-0.5 text-center ${
                isCurrent
                  ? 'bg-[#1c1612]/95 text-white shadow-xs'
                  : 'bg-[#17120e]/80 border-[#382e26] text-[#a89c8e]'
              }`}
            >
              <span style={{ color: cfg.accentColor }}>
                <SeasonGlyph id={sid} className="w-4 h-4" />
              </span>
              <span className="text-[10px] font-black leading-none">{cfg.shortName}</span>
              <span className="text-[8px] font-bold opacity-80 leading-none">
                {isCurrent
                  ? 'Actuelle'
                  : isNext
                    ? 'Suivante'
                    : sid === 'winter'
                      ? 'Solstice'
                      : ''}
              </span>
            </div>
          );
        })}
      </div>

      {/* Next Solstice / New Year Banner */}
      <section className="bg-[#1f2938]/92 border-2 border-[#5c86ba] rounded-xl px-2.5 py-2 text-[#e6f2ff] space-y-1">
        <div className="flex items-center justify-between text-[11px] font-black">
          <span className="inline-flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-[#ffd24d]" />
            <span>
              {willTriggerNewYear
                ? `Prochaine Ascension → An ${allRun.year + 1} !`
                : `Saison ${seasonStepInYear}/4 • Suivante : ${nextCfg.name}`}
            </span>
          </span>
          {yearPassivePct > 0 && (
            <span className="text-[10px] text-[#9be874] tabular-nums">
              An {allRun.year} : +{yearPassivePct}% global
            </span>
          )}
        </div>
        <div className="flex items-center justify-between text-[10px] font-bold text-[#bfd8f5] tabular-nums">
          <span>Solstice (fin Hiver) :</span>
          <span className="inline-flex items-center gap-2">
            <span className="inline-flex items-center gap-0.5 text-[#ffe066]">
              <CircleDot className="w-3 h-3" />+{ringsPreview} ◎
            </span>
            <span className="inline-flex items-center gap-0.5 text-[#ffc947]">
              <Gem className="w-3 h-3" />+{amberPreview} ✦
            </span>
          </span>
        </div>
      </section>

      {/* Calendar Mastery Selector (unlocked via Year Upgrade) */}
      {canPickSeason && (
        <section className="bg-[#1b2421]/92 border-2 border-[#4ea692] rounded-xl p-2 space-y-1.5">
          <div className="text-[10px] font-black uppercase tracking-wider text-[#96f0dc]">
            Maîtrise du Temps — Prochaine Saison
          </div>
          <div className="grid grid-cols-5 gap-1">
            <button
              type="button"
              onClick={() => onSelectPreferredSeason(null)}
              className={`min-h-[30px] rounded-md border text-[10px] font-extrabold transition ${
                allRun.preferredNextSeason === null
                  ? 'bg-[#3d8c7d] border-[#96f0dc] text-white'
                  : 'bg-[#121a18] border-[#334f49] text-[#99bdb5]'
              }`}
            >
              Auto
            </button>
            {CALENDAR_SEASON_ORDER.map((sid) => {
              const cfg = CALENDAR_SEASONS[sid];
              const active = allRun.preferredNextSeason === sid;
              const blockedWinterRepeat = allRun.calendarSeason === 'winter' && sid === 'winter';
              return (
                <button
                  key={sid}
                  type="button"
                  disabled={blockedWinterRepeat}
                  title={
                    blockedWinterRepeat
                      ? 'Impossible d’enchaîner deux Hivers consécutifs'
                      : `Choisir ${cfg.name} pour la prochaine Ascension`
                  }
                  onClick={() => onSelectPreferredSeason(sid)}
                  className={`min-h-[30px] rounded-md border text-[10px] font-extrabold transition disabled:opacity-40 disabled:cursor-not-allowed ${
                    active
                      ? 'bg-[#3d8c7d] border-[#96f0dc] text-white'
                      : 'bg-[#121a18] border-[#334f49] text-[#99bdb5]'
                  }`}
                >
                  {cfg.shortName}
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
