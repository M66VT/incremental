import { CheckCircle2, Compass, Crown, Lock, MapPin, Sparkles } from 'lucide-react';
import {
  CROPS,
  FIELD_ORDER,
  FIELDS,
  MAX_WAVE,
  WAVE_MILESTONES,
} from '../../engine/config';
import {
  getChainScytheChance,
  getCritChance,
  getEffectiveHighestWave,
  getGiantChance,
  getGoldenChance,
  getNextWaveMilestone,
  isWaveMechanicUnlocked,
} from '../../engine/simulation';
import type { GameState } from '../../engine/types';

interface MilestonesScreenProps {
  state: GameState;
  onGoToWave: (wave: number) => void;
}

export function MilestonesScreen({ state, onGoToWave }: MilestonesScreenProps) {
  const { currentRun, allRun } = state;
  const highest = getEffectiveHighestWave(state);
  const nextMilestone = getNextWaveMilestone(state);
  const unlockedCount = WAVE_MILESTONES.filter((m) => isWaveMechanicUnlocked(state, m.id)).length;

  const getLiveStatHint = (id: (typeof WAVE_MILESTONES)[number]['id']): string | null => {
    switch (id) {
      case 'abundant_crit':
        return `Critique actuel : ${Math.round(getCritChance(state) * 100)} % (×2,5 dégâts)`;
      case 'giant_crops':
        return `Chance actuelle : ${Math.round(getGiantChance(state) * 100)} % (×3 récolte)`;
      case 'golden_crops':
        return `Chance actuelle : ${Math.round(getGoldenChance(state) * 100)} % (×4 récolte + or)`;
      case 'chain_scythe':
        return `Chance d’Onde : ${Math.round(getChainScytheChance(state) * 100)} %`;
      case 'sanctuary_100':
        return allRun.sanctuary100Cleared
          ? 'Trophée obtenu : +100 % Graines Ancestrales à vie !'
          : 'Termine une parcelle complète en Vague 100';
      default:
        return null;
    }
  };

  return (
    <div className="space-y-4 pb-4">
      {/* Header summary + Next Milestone Hero */}
      <section className="bg-gradient-to-br from-[#5c422c] to-[#432e1e] border-2 border-[#3a2618] rounded-2xl p-3 text-[#fdf6e7] space-y-2 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#f4c84b]">
            <Compass className="w-4 h-4" />
            <span>Ascension Vagues 1 → {MAX_WAVE}</span>
          </div>
          <span className="text-xs font-black tabular-nums bg-black/25 px-2 py-0.5 rounded-lg">
            Record V.{highest} • {unlockedCount}/{WAVE_MILESTONES.length}
          </span>
        </div>

        {nextMilestone ? (
          <div className="bg-black/20 border border-[#7d5b3e] rounded-xl p-2 space-y-1">
            <div className="flex items-center justify-between text-xs font-extrabold">
              <span className="text-[#ffe28a]">
                V.{nextMilestone.wave} — {nextMilestone.name}
              </span>
              <span className="tabular-nums text-[#d8f5c4]">
                {highest}/{nextMilestone.wave}
              </span>
            </div>
            <div className="text-[11px] text-[#e8d5b5]">{nextMilestone.description}</div>
            <div className="h-2 bg-[#26190f] rounded-full overflow-hidden border border-[#6e4f34]">
              <div
                className="h-full bg-gradient-to-r from-[#6ca64d] to-[#f4c84b] transition-all"
                style={{ width: `${Math.min(100, Math.round((highest / nextMilestone.wave) * 100))}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="bg-[#3d5e27]/60 border border-[#8fd669] rounded-xl p-2.5 flex items-center gap-2 text-xs font-extrabold text-[#e8ffd9]">
            <Crown className="w-5 h-5 text-[#ffe066] shrink-0" />
            <span>
              Toutes les mécaniques jusqu’à la Vague 100 sont débloquées !
              {allRun.sanctuary100Cleared
                ? ' Sanctuaire vaincu !'
                : ' Défie maintenant la Vague 100 !'}
            </span>
          </div>
        )}
      </section>

      {/* Quick Jump across the 6 Terroirs */}
      <section className="space-y-1.5">
        <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6e5034]">
          Terroirs
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {FIELD_ORDER.map((fieldId) => {
            const f = FIELDS[fieldId];
            const crop = CROPS[f.cropId];
            const unlocked = currentRun.maxWaveUnlocked >= f.minWave;
            const active =
              currentRun.currentWave >= f.minWave && currentRun.currentWave <= f.maxWave;
            const targetWave = Math.min(currentRun.maxWaveUnlocked, f.maxWave);
            return (
              <button
                key={fieldId}
                type="button"
                disabled={!unlocked}
                onClick={() => onGoToWave(targetWave)}
                className={`min-h-[48px] rounded-xl border-2 px-2.5 py-1.5 text-left transition active:scale-[0.98] ${
                  active
                    ? 'bg-[#6c9a4b] border-[#3d5e27] text-white shadow-sm'
                    : unlocked
                      ? 'bg-[#fcf5e6] border-[#c9b088] text-[#3a2618] hover:bg-[#fffaf0]'
                      : 'bg-[#e6d7bd] border-[#cbb794] text-[#856e53] cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm border border-[#3a2618] shrink-0"
                      style={{ backgroundColor: crop.color }}
                    />
                    <span className="text-xs font-extrabold truncate">{f.name}</span>
                  </div>
                  {unlocked ? (
                    <MapPin className="w-3.5 h-3.5 shrink-0 opacity-80" />
                  ) : (
                    <Lock className="w-3 h-3 shrink-0 opacity-70" />
                  )}
                </div>
                <div className="text-[10px] opacity-85 mt-0.5 tabular-nums">
                  {unlocked ? `V.${f.minWave}–${f.maxWave} → V.${targetWave}` : `V.${f.minWave}`}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Linear Timeline of all 10 Mechanics */}
      <section className="space-y-1.5">
        <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6e5034]">
          Mécaniques (V.10 → V.100)
        </div>
        <div className="space-y-2">
          {WAVE_MILESTONES.map((m) => {
            const unlocked = isWaveMechanicUnlocked(state, m.id);
            const isNext = nextMilestone?.id === m.id;
            const liveHint = unlocked ? getLiveStatHint(m.id) : null;

            return (
              <div
                key={m.id}
                className={`rounded-xl border-2 p-2.5 transition ${
                  unlocked
                    ? 'bg-[#eef6e6] border-[#7aa859] text-[#284718]'
                    : isNext
                      ? 'bg-[#fff7e2] border-[#d99626] text-[#4e2f12] shadow-sm'
                      : 'bg-[#e9dcc4] border-[#cbb794] text-[#7a6349]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="shrink-0 text-[11px] font-black tabular-nums px-2 py-0.5 rounded-lg text-white shadow-xs"
                      style={{
                        backgroundColor: unlocked || isNext ? m.accentColor : '#9c8669',
                      }}
                    >
                      V.{m.wave}
                    </span>
                    <span className="text-xs font-black leading-tight">{m.name}</span>
                  </div>
                  {unlocked ? (
                    <CheckCircle2 className="w-4 h-4 text-[#3b6e22] shrink-0 mt-0.5" />
                  ) : isNext ? (
                    <Sparkles className="w-4 h-4 text-[#d18223] shrink-0 mt-0.5" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-70" />
                  )}
                </div>

                <p className="text-[11px] leading-snug mt-1 opacity-90">{m.description}</p>

                {liveHint && (
                  <div className="mt-1.5 inline-block text-[10px] font-extrabold bg-white/70 border border-[#8fb870] text-[#2b5218] rounded-md px-2 py-0.5 tabular-nums">
                    {liveHint}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
