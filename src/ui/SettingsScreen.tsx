import { useState } from 'react';
import { RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { formatNumber } from '../engine/format';
import type { GameState } from '../engine/types';

interface SettingsScreenProps {
  state: GameState;
  onToggleSound: () => void;
  onToggleReducedMotion: () => void;
  onResetSave: () => void;
}

export function SettingsScreen({
  state,
  onToggleSound,
  onToggleReducedMotion,
  onResetSave,
}: SettingsScreenProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="space-y-3 pb-3 text-[#fff4de]">
      {/* Audio & Comfort toggles */}
      <section className="rounded-xl border-2 border-[#5c422c] bg-[#1e140e]/92 p-3 space-y-2">
        <div className="text-[10px] font-black uppercase tracking-wider text-[#e0c49a]">
          Confort &amp; Audio
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          className="w-full min-h-[44px] rounded-lg border border-[#6e4f36] bg-[#2e2017] px-3 flex items-center justify-between text-xs font-extrabold active:scale-[0.99] transition"
        >
          <span className="inline-flex items-center gap-2">
            {state.settings.soundEnabled ? (
              <Volume2 className="w-4 h-4 text-[#ffd24d]" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#a89078]" />
            )}
            <span>Effets sonores</span>
          </span>
          <span
            className={`px-2 py-0.5 rounded text-[10px] font-black ${
              state.settings.soundEnabled
                ? 'bg-[#4f8c32] text-white'
                : 'bg-[#473324] text-[#baa288]'
            }`}
          >
            {state.settings.soundEnabled ? 'ACTIF' : 'COUPÉ'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleReducedMotion}
          className="w-full min-h-[44px] rounded-lg border border-[#6e4f36] bg-[#2e2017] px-3 flex items-center justify-between text-xs font-extrabold active:scale-[0.99] transition"
        >
          <span className="inline-flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#9cd6ff]" />
            <span>Animations réduites</span>
          </span>
          <span
            className={`px-2 py-0.5 rounded text-[10px] font-black ${
              state.settings.reducedMotion
                ? 'bg-[#4f8c32] text-white'
                : 'bg-[#473324] text-[#baa288]'
            }`}
          >
            {state.settings.reducedMotion ? 'ACTIF' : 'NORMAL'}
          </span>
        </button>
      </section>

      {/* Run summary stats */}
      <section className="rounded-xl border-2 border-[#5c422c] bg-[#1e140e]/92 p-3 space-y-2">
        <div className="text-[10px] font-black uppercase tracking-wider text-[#e0c49a]">
          Bilan du Val
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg bg-[#140d08] border border-white/10 p-2">
            <div className="text-[10px] font-bold text-[#b89f82]">Plants récoltés</div>
            <div className="text-sm font-black tabular-nums text-[#ffe699]">
              {formatNumber(state.totalReaped)}
            </div>
          </div>
          <div className="rounded-lg bg-[#140d08] border border-white/10 p-2">
            <div className="text-[10px] font-bold text-[#b89f82]">Meilleur Combo</div>
            <div className="text-sm font-black tabular-nums text-[#ffae66]">
              ×{state.bestCombo}
            </div>
          </div>
          <div className="rounded-lg bg-[#140d08] border border-white/10 p-2">
            <div className="text-[10px] font-bold text-[#b89f82]">Blé total récolté</div>
            <div className="text-sm font-black tabular-nums text-[#ffd866]">
              {formatNumber(state.totalCrops.wheat)}
            </div>
          </div>
          <div className="rounded-lg bg-[#140d08] border border-white/10 p-2">
            <div className="text-[10px] font-bold text-[#b89f82]">Vague max atteinte</div>
            <div className="text-sm font-black tabular-nums text-[#9cf578]">
              Vague {state.maxWaveUnlocked}
            </div>
          </div>
        </div>
      </section>

      {/* Safe Reset */}
      <section className="rounded-xl border-2 border-[#6e2922] bg-[#291310]/92 p-3 space-y-2">
        <div className="text-[10px] font-black uppercase tracking-wider text-[#ffaba3]">
          Zone sensible
        </div>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="w-full min-h-[42px] rounded-lg border-2 border-[#8c3228] bg-[#4a1c17] text-[#ffd9d4] text-xs font-black inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Réinitialiser la partie</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="flex-1 min-h-[42px] rounded-lg border border-[#7a5b40] bg-[#362519] text-xs font-black text-[#f0dec2]"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmReset(false);
                onResetSave();
              }}
              className="flex-1 min-h-[42px] rounded-lg border-2 border-[#ff9b8f] bg-[#b53024] text-xs font-black text-white"
            >
              Confirmer Reset
            </button>
          </div>
        )}
      </section>

      <div className="text-center text-[10px] font-bold text-[#a89075]">
        L’Épi d’Ambre V2 • Sauvegarde v{state.version}
      </div>
    </div>
  );
}
