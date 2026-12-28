import { useState } from 'react';
import { RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { formatNumber } from '../engine/format';
import type { GameState } from '../engine/types';
import { SaveTransferSection } from './SaveTransferSection';

interface SettingsScreenProps {
  state: GameState;
  onToggleSound: () => void;
  onToggleReducedMotion: () => void;
  onImportSave: (raw: string) => boolean;
  onResetSave: () => void;
}

export function SettingsScreen({
  state,
  onToggleSound,
  onToggleReducedMotion,
  onImportSave,
  onResetSave,
}: SettingsScreenProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="space-y-3 pb-4">
      <section className="ui-card p-3 space-y-2">
        <div className="text-[10px] font-black uppercase tracking-wider text-[var(--ui-text-sub)]">
          Confort &amp; Audio
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          className="ui-well w-full min-h-[46px] px-3 flex items-center justify-between text-xs font-extrabold text-[var(--ui-text-main)] active:scale-[0.99] transition"
        >
          <span className="inline-flex items-center gap-2">
            {state.settings.soundEnabled ? (
              <Volume2 className="w-4 h-4 text-[#d68c1c]" />
            ) : (
              <VolumeX className="w-4 h-4 text-[var(--ui-text-muted)]" />
            )}
            <span>Effets sonores</span>
          </span>
          <span
            className={`px-2.5 py-1 rounded text-[10px] font-black ${
              state.settings.soundEnabled
                ? 'bg-[#4f8c32] text-white'
                : 'bg-black/25 text-[var(--ui-text-main)]'
            }`}
          >
            {state.settings.soundEnabled ? 'ACTIF' : 'COUPÉ'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleReducedMotion}
          className="ui-well w-full min-h-[46px] px-3 flex items-center justify-between text-xs font-extrabold text-[var(--ui-text-main)] active:scale-[0.99] transition"
        >
          <span className="inline-flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#6ba8e5]" />
            <span>Animations</span>
          </span>
          <span
            className={`px-2.5 py-1 rounded text-[10px] font-black ${
              state.settings.reducedMotion
                ? 'bg-black/25 text-[var(--ui-text-main)]'
                : 'bg-[#4f8c32] text-white'
            }`}
          >
            {state.settings.reducedMotion ? 'RÉDUITES' : 'COMPLÈTES'}
          </span>
        </button>
      </section>

      <section className="ui-card p-3 space-y-2">
        <div className="text-[10px] font-black uppercase tracking-wider text-[var(--ui-text-sub)]">
          Carnet du Val
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="ui-well p-2">
            <div className="text-[10px] font-bold text-[var(--ui-text-sub)]">Plants récoltés</div>
            <div className="text-sm font-black tabular-nums text-[var(--ui-text-main)]">
              {formatNumber(state.totalReaped)}
            </div>
          </div>
          <div className="ui-well p-2">
            <div className="text-[10px] font-bold text-[var(--ui-text-sub)]">Meilleur Combo</div>
            <div className="text-sm font-black tabular-nums text-[#d67b1c]">
              ×{state.bestCombo}
            </div>
          </div>
          <div className="ui-well p-2">
            <div className="text-[10px] font-bold text-[var(--ui-text-sub)]">Blé total récolté</div>
            <div className="text-sm font-black tabular-nums text-[var(--ui-text-main)]">
              {formatNumber(state.totalCrops.wheat)}
            </div>
          </div>
          <div className="ui-well p-2">
            <div className="text-[10px] font-bold text-[var(--ui-text-sub)]">Vague max</div>
            <div className="text-sm font-black tabular-nums text-[var(--ui-text-gain)]">
              Vague {state.maxWaveUnlocked}
            </div>
          </div>
        </div>
      </section>

      <SaveTransferSection state={state} onImportSave={onImportSave} />

      <section className="ui-card p-3 space-y-2">
        <div className="text-[10px] font-black uppercase tracking-wider text-[var(--ui-text-short)]">
          Zone sensible
        </div>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="ui-btn ui-btn-danger w-full min-h-[44px] text-xs inline-flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Réinitialiser la partie</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="ui-btn ui-btn-wood flex-1 min-h-[44px] text-xs"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmReset(false);
                onResetSave();
              }}
              className="ui-btn ui-btn-danger flex-1 min-h-[44px] text-xs"
            >
              Tout effacer
            </button>
          </div>
        )}
      </section>

      <div className="text-center text-[10px] font-bold text-[var(--ui-text-sub)]">
        L’Épi d’Ambre V2 • Sauvegarde v{state.version}
      </div>
    </div>
  );
}
