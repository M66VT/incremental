import { useState } from 'react';
import { Clock, Copy, Download, Keyboard, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { formatNumber } from '../../engine/format';
import { serializeState } from '../../engine/save';
import type { GameState } from '../../engine/types';

interface SettingsScreenProps {
  state: GameState;
  onToggleReducedMotion: () => void;
  onToggleSound: () => void;
  onTimeWarp: (seconds: number) => void;
  onImportSave: (raw: string) => boolean;
  onResetSave: () => void;
}

export function SettingsScreen({
  state,
  onToggleReducedMotion,
  onToggleSound,
  onTimeWarp,
  onImportSave,
  onResetSave,
}: SettingsScreenProps) {
  const { allRun } = state;
  const [confirmReset, setConfirmReset] = useState(false);
  const [importText, setImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleCopyExport = async () => {
    const raw = serializeState(state);
    try {
      await navigator.clipboard.writeText(raw);
      setStatusMsg('Copié !');
    } catch {
      setImportText(raw);
      setStatusMsg('Affiché ci-dessous.');
    }
  };

  const handleImport = () => {
    if (!importText.trim()) return;
    const ok = onImportSave(importText.trim());
    setStatusMsg(ok ? 'Importé !' : 'JSON invalide.');
    if (ok) setImportText('');
  };

  return (
    <div className="space-y-3 pb-4">
      {/* Compact 2-Column Toggles */}
      <section className="space-y-1.5">
        <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6e5034]">
          Confort
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onToggleSound}
            className="min-h-[44px] px-2.5 rounded-xl border-2 border-[#cbb187] bg-[#fcf5e6] flex items-center justify-between gap-1 text-xs font-extrabold text-[#3a2618] active:scale-95 transition"
          >
            <span className="flex items-center gap-1.5">
              {state.settings.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#5c9442]" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#8c7558]" />
              )}
              Audio
            </span>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-md ${
                state.settings.soundEnabled
                  ? 'bg-[#5c9442] text-white'
                  : 'bg-[#d9c7a6] text-[#5c422c]'
              }`}
            >
              {state.settings.soundEnabled ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleReducedMotion}
            className="min-h-[44px] px-2.5 rounded-xl border-2 border-[#cbb187] bg-[#fcf5e6] flex items-center justify-between gap-1 text-xs font-extrabold text-[#3a2618] active:scale-95 transition"
          >
            <span className="truncate">Anim. réduites</span>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-md shrink-0 ${
                state.settings.reducedMotion
                  ? 'bg-[#5c9442] text-white'
                  : 'bg-[#d9c7a6] text-[#5c422c]'
              }`}
            >
              {state.settings.reducedMotion ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </section>

      {/* Dev-only Time Warp */}
      {import.meta.env.DEV && (
        <section className="bg-[#fcf5e6] border-2 border-[#cbb187] rounded-xl p-2.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#5c422c]">
            <Clock className="w-3.5 h-3.5" />
            <span>Test hors-ligne (Dev)</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { label: '+15 min', sec: 15 * 60 },
              { label: '+2h', sec: 2 * 3600 },
              { label: '+8h', sec: 8 * 3600 },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => onTimeWarp(item.sec)}
                className="min-h-[36px] rounded-xl border-2 border-[#367a99] bg-[#e6f4fa] text-[#1d5169] text-xs font-extrabold active:scale-95 transition"
              >
                {item.label}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Desktop Keyboard Shortcuts legend */}
      <section className="hidden sm:block bg-[#fcf5e6] border border-[#cbb187] rounded-xl p-2.5 space-y-1">
        <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#6e5034]">
          <Keyboard className="w-3.5 h-3.5" />
          <span>Raccourcis clavier</span>
        </div>
        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px] text-[#5c422c]">
          <div><strong>↑ / ↓</strong> : Changer de vague</div>
          <div><strong>1 / 2</strong> : Outils actifs</div>
          <div><strong>M</strong> : Ouvrir / Fermer Menu</div>
          <div><strong>Échap</strong> : Retour / Fermer</div>
          <div><strong>A</strong> : Avance Auto / Fixe</div>
          <div><strong>Z</strong> : Zone de clic</div>
        </div>
      </section>

      {/* Compact 2-Column Stats */}
      <section className="space-y-1.5">
        <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6e5034]">
          Statistiques
        </div>
        <div className="grid grid-cols-2 gap-1.5 text-xs">
          <div className="bg-[#fcf5e6] border border-[#cbb187] rounded-xl px-2.5 py-1.5 flex justify-between">
            <span className="text-[#6e5034]">Record</span>
            <strong className="tabular-nums">V.{allRun.highestWaveEver}/100</strong>
          </div>
          <div className="bg-[#fcf5e6] border border-[#cbb187] rounded-xl px-2.5 py-1.5 flex justify-between">
            <span className="text-[#6e5034]">Récoltes</span>
            <strong className="tabular-nums">{formatNumber(allRun.totalLifetimeHarvests)}</strong>
          </div>
          <div className="bg-[#fcf5e6] border border-[#cbb187] rounded-xl px-2.5 py-1.5 flex justify-between">
            <span className="text-[#6e5034]">×3 / ★</span>
            <strong className="tabular-nums">
              {formatNumber(allRun.totalLifetimeGiants)}/{formatNumber(allRun.totalLifetimeGoldens)}
            </strong>
          </div>
          <div className="bg-[#fcf5e6] border border-[#cbb187] rounded-xl px-2.5 py-1.5 flex justify-between">
            <span className="text-[#6e5034]">Crits</span>
            <strong className="tabular-nums">{formatNumber(allRun.totalLifetimeCrits)}</strong>
          </div>
        </div>
      </section>

      {/* Compact Save Management */}
      <section className="bg-[#fcf5e6] border-2 border-[#cbb187] rounded-xl p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#6e5034]">
            Sauvegarde
          </span>
          {statusMsg && <span className="text-[10px] font-bold text-[#3f6b2a]">{statusMsg}</span>}
        </div>

        <div className="flex gap-1.5">
          <input
            type="text"
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="JSON..."
            aria-label="Coller un JSON de sauvegarde"
            className="flex-1 min-w-0 rounded-lg border border-[#cbb187] bg-white px-2 py-1 text-xs text-[#3a2618]"
          />
          <button
            type="button"
            onClick={handleImport}
            disabled={!importText.trim()}
            className="shrink-0 min-h-[34px] px-2.5 rounded-lg border-2 border-[#396127] bg-[#5c9442] text-white text-xs font-extrabold disabled:opacity-40 flex items-center gap-1 active:scale-95 transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Import</span>
          </button>
        </div>

        {!confirmReset ? (
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => void handleCopyExport()}
              className="min-h-[36px] rounded-lg border-2 border-[#7d5b3e] bg-[#efe2c8] text-[#3a2618] text-xs font-extrabold flex items-center justify-center gap-1 active:scale-95 transition"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[36px] rounded-lg border-2 border-[#b54840] bg-[#fae3e1] text-[#8f2d26] text-xs font-extrabold flex items-center justify-center gap-1 active:scale-95 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="min-h-[36px] rounded-lg border-2 border-[#cbb187] bg-[#efe2c8] text-[#3a2618] text-xs font-extrabold"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmReset(false);
                onResetSave();
              }}
              className="min-h-[36px] rounded-lg border-2 border-[#7a1e18] bg-[#c9382e] text-white text-xs font-black"
            >
              Confirmer Reset
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
