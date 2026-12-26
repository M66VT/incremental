import { Trophy } from 'lucide-react';
import type { GameState } from '../../engine/types';
import { AscensionPortalCard } from './heritage/AscensionPortalCard';
import { AscensionRankCard } from './heritage/AscensionRankCard';
import { CompanionsSection } from './heritage/CompanionsSection';
import { MotherTreeStatsCard } from './heritage/MotherTreeStatsCard';

interface HeritageTabProps {
  state: GameState;
  onTriggerPrestige: () => void;
  onOpenAlmanac: () => void;
}

export function HeritageTab({
  state,
  onTriggerPrestige,
  onOpenAlmanac,
}: HeritageTabProps) {
  const { allRun } = state;

  return (
    <div className="space-y-3 pb-4">
      {allRun.sanctuary100Cleared && (
        <section className="bg-gradient-to-r from-[#223e5e] to-[#442c66] border-2 border-[#7ef0ff] rounded-xl p-3 text-[#e6fbff] flex items-center gap-2.5 shadow-sm">
          <Trophy className="w-6 h-6 text-[#ffe066] shrink-0" />
          <div>
            <div className="text-xs font-black uppercase tracking-wider text-[#ffe066]">
              Maître des 100 Vagues
            </div>
            <p className="text-[11px] opacity-95">
              Sanctuaire de la Vague 100 vaincu — bonus permanent{' '}
              <strong>×2 Graines d’Ascension</strong> !
            </p>
          </div>
        </section>
      )}

      <AscensionRankCard state={state} />
      <AscensionPortalCard
        state={state}
        onTriggerPrestige={onTriggerPrestige}
        onOpenAlmanac={onOpenAlmanac}
      />
      <CompanionsSection allRun={allRun} />
      <MotherTreeStatsCard state={state} />
    </div>
  );
}
