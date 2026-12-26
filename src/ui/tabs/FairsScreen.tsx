import { Award, CheckCircle2, Lock } from 'lucide-react';
import { FAIR_ORDER, FAIRS, GOODS } from '../../engine/config';
import { formatNumber } from '../../engine/format';
import { canCompleteFair, isFairCompleted } from '../../engine/simulation';
import type { FairId, GameState } from '../../engine/types';
import { InfoTip } from '../InfoTip';

interface FairsScreenProps {
  state: GameState;
  onCompleteFair: (fairId: FairId) => void;
}

export function FairsScreen({ state, onCompleteFair }: FairsScreenProps) {
  const { currentRun, allRun } = state;

  return (
    <div className="space-y-2.5 pb-4">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6e5034]">
          Foires ({allRun.completedFairs.length}/{FAIR_ORDER.length})
        </span>
        <InfoTip
          title="Foires du Village"
          tips={[
            'Paliers permanents conservés à travers toutes tes Ascensions.',
            'Chaque Foire débloque des recettes, compagnons, Ambre ✦ et bonus globaux.',
          ]}
        />
      </div>

      {FAIR_ORDER.map((fairId, idx) => {
        const fair = FAIRS[fairId];
        const done = isFairCompleted(allRun, fairId);
        const prevDone = idx === 0 || isFairCompleted(allRun, FAIR_ORDER[idx - 1]);
        const ready = prevDone && canCompleteFair(state, fairId);

        if (done) {
          return (
            <div
              key={fairId}
              className="bg-[#dfebd4] border-2 border-[#7aa859] rounded-xl p-2.5 flex items-start gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-[#2f541d] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-xs font-black text-[#2f541d]">{fair.name}</div>
                <div className="text-[11px] text-[#3f6b2a]">{fair.rewardSummary}</div>
              </div>
            </div>
          );
        }

        if (!prevDone) {
          return (
            <div
              key={fairId}
              className="bg-[#e6d7bd] border-2 border-[#cbb794] rounded-xl p-2.5 flex items-center justify-between text-[#7a6349]"
            >
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 shrink-0" />
                <span className="text-xs font-extrabold">{fair.name}</span>
              </div>
              <span className="text-[10px] font-bold">Palier {fair.order}</span>
            </div>
          );
        }

        return (
          <div
            key={fairId}
            className="bg-[#fff7e2] border-2 border-[#d19a3b] rounded-xl p-3 space-y-2 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-sm font-black text-[#4e2f12]">
                  <Award className="w-4 h-4 text-[#d18223]" />
                  <span>{fair.name}</span>
                </div>
                <div className="text-[11px] font-semibold text-[#7a5425] mt-0.5">
                  {fair.rewardSummary}
                </div>
              </div>
              <span className="text-[10px] font-extrabold uppercase bg-[#f4d48c] text-[#5c390c] rounded-md px-1.5 py-0.5 shrink-0">
                #{fair.order}
              </span>
            </div>

            <div className="space-y-1.5">
              {fair.requirements.map((req) => {
                const have = currentRun.goods[req.goodId];
                const pct = Math.min(1, have / req.amount);
                return (
                  <div key={req.goodId}>
                    <div className="flex justify-between text-xs font-bold text-[#3a2618]">
                      <span>{GOODS[req.goodId].name}</span>
                      <span className="tabular-nums">
                        {formatNumber(have)} / {formatNumber(req.amount)}
                      </span>
                    </div>
                    <div className="h-2 bg-[#ead7b2] rounded-full overflow-hidden border border-[#cfb482] mt-0.5">
                      <div
                        className="h-full bg-[#5c9442] transition-all"
                        style={{ width: `${Math.round(pct * 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              disabled={!ready}
              onClick={() => onCompleteFair(fairId)}
              className="w-full min-h-[42px] rounded-xl border-2 border-[#7a4b12] bg-[#e09f3e] text-[#2b1a0c] text-xs font-black disabled:bg-[#e8dabf] disabled:border-[#cbb794] disabled:text-[#8c7558] active:scale-[0.98] transition"
            >
              {ready ? `Valider (+${fair.amberReward} ✦)` : 'Ressources insuffisantes'}
            </button>
          </div>
        );
      })}
    </div>
  );
}
