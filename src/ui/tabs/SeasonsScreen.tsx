import { useState } from 'react';
import {
  Calendar,
  Check,
  CircleDot,
  Flame,
  Flower2,
  Gem,
  Leaf,
  Snowflake,
  Sparkles,
  Sun,
} from 'lucide-react';
import { haptics } from '../../audio/haptics';
import {
  CALENDAR_SEASON_ORDER,
  CALENDAR_SEASONS,
  YEAR_UPGRADE_ORDER,
  YEAR_UPGRADES,
} from '../../engine/config';
import { formatNumber } from '../../engine/format';
import {
  getNextCalendarSeason,
  getSolsticeAmberPreview,
  getYearRingPreview,
  hasAnyYearUpgradeAffordable,
  willAscensionTriggerNewYear,
} from '../../engine/simulation';
import type { CalendarSeasonId, GameState, YearUpgradeId } from '../../engine/types';
import { InfoTip } from '../InfoTip';

interface SeasonsScreenProps {
  state: GameState;
  onBuyYearUpgrade: (id: YearUpgradeId) => void;
  onSelectPreferredSeason: (season: CalendarSeasonId | null) => void;
}

type SeasonsSubTab = 'cycle' | 'years';

function SeasonGlyph({ id, className = 'w-4 h-4' }: { id: CalendarSeasonId; className?: string }) {
  switch (id) {
    case 'spring':
      return <Flower2 className={className} />;
    case 'summer':
      return <Sun className={className} />;
    case 'autumn':
      return <Leaf className={className} />;
    case 'winter':
      return <Snowflake className={className} />;
  }
}

function getYearUpgradeTransition(
  id: YearUpgradeId,
  lvl: number,
  max: number,
): { cur: string; next: string | null; tag: string } {
  const isMax = lvl >= max;
  switch (id) {
    case 'eternal_rings':
      return { cur: `+${lvl * 6}%`, next: isMax ? null : `+${(lvl + 1) * 6}%`, tag: 'Faux & récolte à vie' };
    case 'solstice_vault':
      return { cur: `+${lvl * 2} ✦`, next: isMax ? null : `+${(lvl + 1) * 2} ✦`, tag: 'Ambre & Graines Nouvel An' };
    case 'spring_bloom':
      return { cur: `+${lvl * 4}%`, next: isMax ? null : `+${(lvl + 1) * 4}%`, tag: 'Bonus du Printemps' };
    case 'summer_solstice':
      return { cur: `+${lvl * 5}%`, next: isMax ? null : `+${(lvl + 1) * 5}%`, tag: 'Bonus de l’Été' };
    case 'autumn_cellar':
      return { cur: `+${lvl * 5}%`, next: isMax ? null : `+${(lvl + 1) * 5}%`, tag: 'Bonus de l’Automne' };
    case 'winter_hearth':
      return { cur: `+${lvl * 5}%`, next: isMax ? null : `+${(lvl + 1) * 5}%`, tag: 'Abri & gains Hiver' };
    case 'radiant_seasons':
      return { cur: `+${lvl * 5}%`, next: isMax ? null : `+${(lvl + 1) * 5}%`, tag: 'Saison Radieuse ×1,5' };
    case 'calendar_mastery':
      return { cur: lvl > 0 ? 'Libre' : 'Auto', next: isMax ? null : 'Libre', tag: 'Choisir la saison' };
  }
}

export function SeasonsScreen({
  state,
  onBuyYearUpgrade,
  onSelectPreferredSeason,
}: SeasonsScreenProps) {
  const [subTab, setSubTab] = useState<SeasonsSubTab>('cycle');
  const [poppedId, setPoppedId] = useState<string | null>(null);
  const { allRun } = state;
  const reduced = state.settings.reducedMotion;

  const currentCfg = CALENDAR_SEASONS[allRun.calendarSeason];
  const nextSeason = getNextCalendarSeason(allRun);
  const nextCfg = CALENDAR_SEASONS[nextSeason];
  const willTriggerNewYear = willAscensionTriggerNewYear(allRun);
  const seasonStepInYear = Math.min(4, allRun.seasonsCompletedThisYear + 1);
  const ringsPreview = getYearRingPreview(state);
  const amberPreview = getSolsticeAmberPreview(allRun);
  const canPickSeason = allRun.yearUpgradeLevels.calendar_mastery > 0;
  const yearBadge = hasAnyYearUpgradeAffordable(state);
  const yearPassivePct = Math.max(0, allRun.year - 1) * 4;

  const activeUpgrades = YEAR_UPGRADE_ORDER.filter(
    (id) => allRun.yearUpgradeLevels[id] < YEAR_UPGRADES[id].maxLevel,
  );
  const maxedUpgrades = YEAR_UPGRADE_ORDER.filter(
    (id) => allRun.yearUpgradeLevels[id] >= YEAR_UPGRADES[id].maxLevel,
  );

  const triggerBuy = (id: YearUpgradeId) => {
    onBuyYearUpgrade(id);
    haptics.special(!reduced);
    if (!reduced) {
      setPoppedId(id);
      window.setTimeout(() => setPoppedId((cur) => (cur === id ? null : cur)), 280);
    }
  };

  return (
    <div className="space-y-2 pb-2">
      {/* 2-Tab Switcher: Cycle | Années ◎ */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setSubTab('cycle')}
          className={`min-h-[34px] rounded-lg border-2 text-xs font-black flex items-center justify-center gap-1.5 transition active:scale-[0.98] ${
            subTab === 'cycle'
              ? 'bg-gradient-to-b from-[#3d8c7d] to-[#266156] border-[#96f0dc] text-white shadow-sm'
              : 'bg-[#1a2b29]/90 border-[#345954] text-[#b8e0da]'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Cycle • An {allRun.year}</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('years')}
          className={`relative min-h-[34px] rounded-lg border-2 text-xs font-black flex items-center justify-center gap-1.5 transition active:scale-[0.98] ${
            subTab === 'years'
              ? 'bg-gradient-to-b from-[#3d8c7d] to-[#266156] border-[#96f0dc] text-white shadow-sm'
              : 'bg-[#1a2b29]/90 border-[#345954] text-[#b8e0da]'
          }`}
        >
          <CircleDot className="w-3.5 h-3.5 text-[#ffd86b]" />
          <span className="tabular-nums">Années ({formatNumber(allRun.yearRings)} ◎)</span>
          {yearBadge && subTab !== 'years' && (
            <span className="w-2.5 h-2.5 rounded-full bg-[#5bd446] border border-[#1a0f08]" />
          )}
        </button>
      </div>

      {subTab === 'cycle' ? (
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
                <div key={i} className="text-[11px] font-bold text-[#f7efe0] leading-snug flex items-start gap-1.5">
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
                    {isCurrent ? 'Actuelle' : isNext ? 'Suivante' : sid === 'winter' ? 'Solstice' : ''}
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
      ) : (
        /* TAB 2: YEAR UPGRADES (Slim single-line Obelisk strips bought with Anneaux ◎!) */
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 px-1 py-0.5">
            <div className="h-[2px] flex-1 bg-[#66c2b0]/50 rounded-full" />
            <span className="inline-flex items-center gap-1 text-[11px] font-black text-[#c7fff2] tabular-nums">
              <CircleDot className="w-3.5 h-3.5 text-[#ffd86b]" />
              {formatNumber(allRun.yearRings)} Anneaux d’Année ◎
            </span>
            <div className="h-[2px] flex-1 bg-[#66c2b0]/50 rounded-full" />
          </div>

          {activeUpgrades.map((id) => {
            const cfg = YEAR_UPGRADES[id];
            const level = allRun.yearUpgradeLevels[id];
            const cost = cfg.ringCosts[level];
            const affordable = allRun.yearRings >= cost;
            const stat = getYearUpgradeTransition(id, level, cfg.maxLevel);

            return (
              <div
                key={id}
                className={`rounded-lg border-2 p-1 flex items-center gap-1.5 transition ${
                  poppedId === id ? 'animate-buy-pop' : ''
                } ${
                  affordable
                    ? 'bg-[#266156]/95 border-[#8cf2dd] shadow-sm'
                    : 'bg-[#1c3d37]/92 border-[#0e211e]'
                }`}
              >
                <div className="flex-1 min-w-0 bg-[#0d1715]/92 border border-black/60 rounded px-2 py-1 space-y-1">
                  <div className="flex items-center justify-between gap-1.5 leading-none">
                    <div className="text-[11px] font-extrabold text-[#f2fffc] truncate">
                      <span>{cfg.name}</span>
                      <span className="text-[#789c95] mx-1">-</span>
                      <span className="tabular-nums text-[#cbe3de]">{stat.cur}</span>
                      {stat.next && (
                        <>
                          <span className="text-[#8cf2dd] mx-1">&gt;</span>
                          <span className="tabular-nums text-[#c7fff2]">{stat.next}</span>
                        </>
                      )}
                    </div>
                    <span className="shrink-0 text-[9px] font-bold tabular-nums text-[#85a8a1]">
                      {level}/{cfg.maxLevel}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[10px] leading-none">
                    <span
                      className={`inline-flex items-center gap-1 font-bold tabular-nums ${
                        affordable ? 'text-[#ffe68a]' : 'text-[#c98b84]'
                      }`}
                    >
                      <CircleDot className="w-3 h-3 text-[#ffd86b] shrink-0" />
                      {formatNumber(allRun.yearRings)}/{formatNumber(cost)} ◎
                    </span>
                    <span className="text-[9px] font-semibold text-[#a5c7c0] truncate">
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
                      ? 'bg-gradient-to-b from-[#45b89d] to-[#27806c] border-[#0f3d32] text-white hover:brightness-110'
                      : 'bg-[#4f2723] border-[#26110e] text-[#b38984] cursor-not-allowed'
                  }`}
                >
                  Acheter
                </button>
              </div>
            );
          })}

          {maxedUpgrades.map((id) => {
            const cfg = YEAR_UPGRADES[id];
            const stat = getYearUpgradeTransition(id, cfg.maxLevel, cfg.maxLevel);
            return (
              <div
                key={id}
                className="rounded-lg border-2 border-[#16332e] bg-[#162e2a]/80 px-1.5 py-1 opacity-85"
              >
                <div className="bg-[#0d1715]/80 rounded px-2 py-1 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#c7e6df] truncate">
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
        </div>
      )}
    </div>
  );
}
