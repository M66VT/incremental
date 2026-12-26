import { useState } from 'react';
import { Calendar, CircleDot } from 'lucide-react';
import { haptics } from '../../audio/haptics';
import { formatNumber } from '../../engine/format';
import { hasAnyYearUpgradeAffordable } from '../../engine/simulation';
import type { CalendarSeasonId, GameState, YearUpgradeId } from '../../engine/types';
import { SubTabBar } from '../shared/SubTabBar';
import { useBuyPop } from '../shared/useBuyPop';
import { SeasonsCycleView } from './seasons/SeasonsCycleView';
import { YearUpgradesView } from './seasons/YearUpgradesView';

interface SeasonsScreenProps {
  state: GameState;
  onBuyYearUpgrade: (id: YearUpgradeId) => void;
  onSelectPreferredSeason: (season: CalendarSeasonId | null) => void;
}

type SeasonsSubTab = 'cycle' | 'years';

export function SeasonsScreen({
  state,
  onBuyYearUpgrade,
  onSelectPreferredSeason,
}: SeasonsScreenProps) {
  const [subTab, setSubTab] = useState<SeasonsSubTab>('cycle');
  const { allRun } = state;
  const reduced = state.settings.reducedMotion;
  const { poppedId, triggerPop } = useBuyPop(reduced);
  const yearBadge = hasAnyYearUpgradeAffordable(state);

  const handleBuyYearUpgrade = (id: YearUpgradeId) => {
    onBuyYearUpgrade(id);
    haptics.special(!reduced);
    triggerPop(id);
  };

  return (
    <div className="space-y-2 pb-2">
      <SubTabBar
        tone="teal"
        activeId={subTab}
        onChange={setSubTab}
        tabs={[
          {
            id: 'cycle',
            label: `Cycle • An ${allRun.year}`,
            icon: <Calendar className="w-3.5 h-3.5" />,
          },
          {
            id: 'years',
            label: (
              <span className="tabular-nums">Années ({formatNumber(allRun.yearRings)} ◎)</span>
            ),
            icon: <CircleDot className="w-3.5 h-3.5 text-[#ffd86b]" />,
            hasBadge: yearBadge,
          },
        ]}
      />

      {subTab === 'cycle' ? (
        <SeasonsCycleView
          state={state}
          onSelectPreferredSeason={onSelectPreferredSeason}
        />
      ) : (
        <YearUpgradesView
          state={state}
          poppedId={poppedId}
          onBuyYearUpgrade={handleBuyYearUpgrade}
        />
      )}
    </div>
  );
}
