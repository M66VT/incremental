import { Sparkles, Sunrise } from 'lucide-react';
import { CROPS, GOODS } from '../engine/config';
import { formatDuration, formatNumber } from '../engine/format';
import type { CropId, GoodId, OfflineReport } from '../engine/types';

interface OfflineModalProps {
  report: OfflineReport;
  dewBonusPct?: number;
  onClose: () => void;
}

export function OfflineModal({ report, dewBonusPct = 50, onClose }: OfflineModalProps) {
  const crops = Object.entries(report.cropsGained) as [CropId, number][];
  const goods = Object.entries(report.goodsCrafted) as [GoodId, number][];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Résumé hors-ligne"
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
    >
      <div className="animate-modal-pop w-full max-w-[360px] bg-[#fcf5e6] border-2 border-[#5c422c] rounded-2xl p-4 shadow-2xl space-y-3">
        <div className="flex items-center gap-2 text-[#4e2f12]">
          <Sunrise className="w-6 h-6 text-[#d98a36]" />
          <div>
            <h2 className="text-base font-black leading-tight">Bon retour à la ferme !</h2>
            <p className="text-xs text-[#7d6245]">
              Absence prise en compte : {formatDuration(report.elapsedSeconds)}
            </p>
          </div>
        </div>

        <div className="space-y-1.5 text-xs bg-[#f2e6cf] border border-[#d6c09a] rounded-xl p-3">
          {crops.length > 0 && (
            <div>
              <span className="font-extrabold text-[#3a2618]">Récolté par tes abeilles : </span>
              {crops.map(([id, n]) => `${formatNumber(n)} ${CROPS[id].name}`).join(', ')}
            </div>
          )}
          {goods.length > 0 && (
            <div>
              <span className="font-extrabold text-[#3a2618]">Moulu pendant ton absence : </span>
              {goods.map(([id, n]) => `${formatNumber(n)} ${GOODS[id].name}`).join(', ')}
            </div>
          )}
          {report.chargesRestored > 0 && (
            <div>
              <span className="font-extrabold text-[#3a2618]">Outils rechargés : </span>+
              {report.chargesRestored} charge{report.chargesRestored > 1 ? 's' : ''}
            </div>
          )}
          {report.windGiftsRestored > 0 && (
            <div>
              <span className="font-extrabold text-[#3a2618]">Dons du Vent reçus : </span>+
              {report.windGiftsRestored} panier{report.windGiftsRestored > 1 ? 's' : ''}
            </div>
          )}
          {report.amberGained > 0 && (
            <div className="font-extrabold text-[#9e5308]">
              Ambre Solaire récolté : +{formatNumber(report.amberGained)} ✦
            </div>
          )}
          {report.dewGranted > 0 && (
            <div className="flex items-center gap-1.5 text-[#1d5e78] font-extrabold pt-1">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>
                +{report.dewGranted} Rosée de repos (+{dewBonusPct} % sur tes prochaines récoltes !)
              </span>
            </div>
          )}
          {crops.length === 0 &&
            goods.length === 0 &&
            report.chargesRestored === 0 &&
            report.windGiftsRestored === 0 &&
            report.amberGained === 0 &&
            report.dewGranted === 0 && (
              <div className="text-[#6e5034]">
                Tes parcelles ont continué de pousser tranquillement au soleil.
              </div>
            )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] rounded-xl border-2 border-[#396127] bg-[#5c9442] text-white text-sm font-black active:scale-[0.98] transition"
        >
          Reprendre la moisson
        </button>
      </div>
    </div>
  );
}
