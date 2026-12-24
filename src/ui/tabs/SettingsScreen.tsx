import { Clock, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { formatNumber } from '../../engine/format';
import type { GameState } from '../../engine/types';

interface SettingsScreenProps {
  state: GameState;
  onToggleReducedMotion: () => void;
  onToggleSound: () => void;
  onTimeWarp: (seconds: number) => void;
  onResetSave: () => void;
}

export function SettingsScreen({
  state,
  onToggleReducedMotion,
  onToggleSound,
  onTimeWarp,
  onResetSave,
}: SettingsScreenProps) {
  const { allRun } = state;

  return (
    <div className="space-y-4 pb-4">
      <section className="space-y-2">
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6e5034]">
          Accessibilité &amp; Confort
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          className="w-full min-h-[48px] px-3 rounded-xl border-2 border-[#cbb187] bg-[#fcf5e6] flex items-center justify-between text-xs font-extrabold text-[#3a2618]"
        >
          <span className="flex items-center gap-2">
            {state.settings.soundEnabled ? (
              <Volume2 className="w-4 h-4 text-[#5c9442]" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#8c7558]" />
            )}
            Effets sonores doux (Web Audio)
          </span>
          <span
            className={`px-2.5 py-1 rounded-md ${
              state.settings.soundEnabled
                ? 'bg-[#5c9442] text-white'
                : 'bg-[#d9c7a6] text-[#5c422c]'
            }`}
          >
            {state.settings.soundEnabled ? 'Activé' : 'Coupé'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleReducedMotion}
          className="w-full min-h-[48px] px-3 rounded-xl border-2 border-[#cbb187] bg-[#fcf5e6] flex items-center justify-between text-xs font-extrabold text-[#3a2618]"
        >
          <span>Mouvement réduit (sans secousses)</span>
          <span
            className={`px-2.5 py-1 rounded-md ${
              state.settings.reducedMotion
                ? 'bg-[#5c9442] text-white'
                : 'bg-[#d9c7a6] text-[#5c422c]'
            }`}
          >
            {state.settings.reducedMotion ? 'Activé' : 'Désactivé'}
          </span>
        </button>
      </section>

      <section className="bg-[#fcf5e6] border-2 border-[#cbb187] rounded-xl p-3 space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#5c422c]">
          <Clock className="w-4 h-4" />
          <span>Simulateur de temps (Test équilibrage)</span>
        </div>
        <p className="text-[11px] text-[#7d6245]">
          Simule un retour hors-ligne (abeilles, Moulin, Outils, Dons du Vent et Rosée de repos).
        </p>
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: '+15 min', sec: 15 * 60 },
            { label: '+2 heures', sec: 2 * 3600 },
            { label: '+8 heures', sec: 8 * 3600 },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onTimeWarp(item.sec)}
              className="min-h-[42px] rounded-xl border-2 border-[#367a99] bg-[#e6f4fa] text-[#1d5169] text-xs font-extrabold active:scale-95 transition"
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      <section className="bg-[#fcf5e6] border-2 border-[#cbb187] rounded-xl p-3 text-xs space-y-1">
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6e5034]">
          Statistiques de la ferme
        </div>
        <div className="flex justify-between">
          <span>Récoltes totales</span>
          <strong className="tabular-nums">{formatNumber(allRun.totalLifetimeHarvests)}</strong>
        </div>
        <div className="flex justify-between">
          <span>Coups critiques</span>
          <strong className="tabular-nums">{formatNumber(allRun.totalLifetimeCrits)}</strong>
        </div>
        <div className="flex justify-between">
          <span>Papillons dorés attrapés</span>
          <strong className="tabular-nums">{formatNumber(allRun.totalButterfliesCaught)}</strong>
        </div>
      </section>

      <section className="space-y-2">
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6e5034]">
          Sauvegarde locale
        </div>
        <button
          type="button"
          onClick={onResetSave}
          className="w-full min-h-[44px] rounded-xl border-2 border-[#b54840] bg-[#fae3e1] text-[#8f2d26] text-xs font-extrabold flex items-center justify-center gap-1.5 active:scale-95 transition"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Réinitialiser la partie</span>
        </button>
      </section>
    </div>
  );
}
