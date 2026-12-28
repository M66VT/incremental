import { useRef, useState, type ChangeEvent } from 'react';
import { loadBackupSave, serializeState } from '../engine/save';
import type { GameState } from '../engine/types';
import { Download, Lifebuoy, Upload } from './shared/icons';

interface SaveTransferSectionProps {
  state: GameState;
  onImportSave: (raw: string) => boolean;
}

function downloadJson(raw: string, prefix: string): void {
  const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${prefix}-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

/** Save file export / import, plus access to the automatic copy of an unreadable save. */
export function SaveTransferSection({ state, onImportSave }: SaveTransferSectionProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingRaw, setPendingRaw] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [backup] = useState(loadBackupSave);

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setMessage(null);
    try {
      setPendingRaw(await file.text());
    } catch {
      setMessage('Impossible de lire ce fichier.');
    }
    input.value = ''; // Allows picking the same file again
  };

  const confirmImport = () => {
    if (pendingRaw === null) return;
    setMessage(
      onImportSave(pendingRaw)
        ? 'Sauvegarde importée.'
        : 'Fichier invalide : ta partie actuelle est intacte.',
    );
    setPendingRaw(null);
  };

  return (
    <section className="ui-card p-3 space-y-2">
      <div className="text-[10px] font-black uppercase tracking-wider text-[var(--ui-text-sub)]">
        Sauvegarde
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        aria-label="Fichier de sauvegarde à importer"
        className="hidden"
        onChange={(e) => void handleFile(e)}
      />

      {pendingRaw === null ? (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => downloadJson(serializeState(state), 'epi-ambre')}
            className="ui-btn ui-btn-wood flex-1 min-h-[44px] text-xs inline-flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exporter</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="ui-btn ui-btn-wood flex-1 min-h-[44px] text-xs inline-flex items-center justify-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Importer</span>
          </button>
        </div>
      ) : (
        <div className="ui-well p-2.5 space-y-2">
          <div className="text-[11px] font-bold text-center text-[var(--ui-text-main)]">
            Remplacer ta partie actuelle par ce fichier ?
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPendingRaw(null)}
              className="ui-btn ui-btn-wood flex-1 min-h-[40px] text-xs"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={confirmImport}
              className="ui-btn ui-btn-amber flex-1 min-h-[40px] text-xs"
            >
              Remplacer
            </button>
          </div>
        </div>
      )}

      {backup !== null && (
        <button
          type="button"
          onClick={() => downloadJson(backup, 'epi-ambre-secours')}
          className="ui-btn ui-btn-amber w-full min-h-[40px] text-xs inline-flex items-center justify-center gap-1.5"
        >
          <Lifebuoy className="w-3.5 h-3.5" />
          <span>Télécharger la copie de secours</span>
        </button>
      )}

      {message && (
        <div role="status" className="text-[11px] font-bold text-center text-[var(--ui-text-main)]">
          {message}
        </div>
      )}
    </section>
  );
}
