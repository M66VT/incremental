import { useState } from 'react';
import { getDockFarmIconUrl } from '../canvas/menuIcons';
import { loadBackupSave } from '../engine/save';
import { downloadJson } from './shared/downloadJson';
import { Lifebuoy } from './shared/icons';

/** Shown once when the stored save belongs to another version: the game starts anew, a copy is kept. */
export function NewStartModal({ onClose }: { onClose: () => void }) {
  const [backup] = useState(loadBackupSave);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Un nouveau départ"
      className="absolute inset-0 z-50 bg-[#140c07]/82 flex items-center justify-center p-4 animate-page-enter"
    >
      <div className="w-full max-w-[340px] ui-ledger-sheet border-2 border-[#24160d] rounded-[3px] shadow-[0_4px_0_#1a0d06] p-4 space-y-3 text-center">
        <img
          src={getDockFarmIconUrl()}
          alt=""
          aria-hidden="true"
          className="w-14 h-14 mx-auto pixelated"
        />
        <h2 className="font-title text-[26px] leading-none">Un nouveau départ</h2>
        <p className="text-[12px] font-bold leading-snug">
          Le Val a tellement grandi que ton ancienne partie n’est plus compatible : la ferme repart de
          zéro.
        </p>
        {backup !== null && (
          <>
            <p className="text-[12px] font-bold leading-snug text-[var(--ui-text-sub)]">
              Une copie de secours est gardée sur cet appareil. Tu la retrouveras aussi dans Options.
            </p>
            <button
              type="button"
              onClick={() => downloadJson(backup, 'epi-ambre-secours')}
              className="ui-btn ui-btn-wood w-full min-h-[40px] text-xs inline-flex items-center justify-center gap-1.5"
            >
              <Lifebuoy className="w-3.5 h-3.5" />
              <span>Télécharger la copie</span>
            </button>
          </>
        )}
        <button
          type="button"
          onClick={onClose}
          className="ui-btn ui-btn-buy w-full min-h-[46px] text-[13px]"
        >
          Commencer
        </button>
      </div>
    </div>
  );
}
