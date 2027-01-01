import { useState } from 'react';
import { getMenuIconUrl, getVillageBuildingIconUrl } from '../canvas/menuIcons';
import { VILLAGE_BUILDINGS } from '../engine/config';
import { formatDuration } from '../engine/format';
import { SCREEN_UNLOCK_BOSS, getWorksSpeed, isVillageUnlocked } from '../engine/simulation';
import type { BossId, GameState } from '../engine/types';
import type { GameActions } from './hooks/useGameActions';
import { LockedScreen } from './shared/LockedScreen';
import { LandMap } from './village/LandMap';
import { LotPanel } from './village/LotPanel';
import { RoadStrip } from './village/RoadStrip';
import { VillageBonuses } from './village/VillageFamilies';

interface VillageScreenProps {
  state: GameState;
  actions: GameActions;
  onGoToBoss: (bossId: BossId) => void;
}

/** The player builds a village of their own; the convoy on the Road brings what the works need. */
export function VillageScreen({ state, actions, onGoToBoss }: VillageScreenProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const [moving, setMoving] = useState<number | null>(null);

  if (!isVillageUnlocked(state)) {
    return (
      <LockedScreen
        state={state}
        title="Village"
        iconUrl={getMenuIconUrl('village')}
        boss={SCREEN_UNLOCK_BOSS.village}
        onGoToBoss={onGoToBoss}
      />
    );
  }

  const { site, lots } = state.village;
  const siteBuilding = site && lots[site.lot].building;

  const tapLot = (lot: number) => {
    if (moving === null) {
      setSelected(lot === selected && site?.lot !== lot ? null : lot);
      return;
    }
    if (lot !== moving && !actions.moveBuilding(moving, lot)) return;
    setSelected(lot);
    setMoving(null);
  };

  return (
    <div className="space-y-2.5 pt-0.5 pb-4">
      <RoadStrip state={state} onTapGlint={actions.tapGlint} onUnload={actions.unloadDelivery} />
      <LandMap state={state} selected={selected} moving={moving} onTapLot={tapLot} onHammer={actions.hammerSite} />

      {site && siteBuilding && (
        <div className="ui-card px-2.5 py-2 flex items-center gap-2.5">
          <img
            src={getVillageBuildingIconUrl(siteBuilding, lots[site.lot].level + 1)}
            alt=""
            aria-hidden="true"
            className="w-8 h-8 pixelated shrink-0"
          />
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex justify-between gap-1 text-[11.5px] font-black">
              <span className="truncate">
                {VILLAGE_BUILDINGS[siteBuilding].name} niv. {lots[site.lot].level + 1}
              </span>
              <span className="tabular-nums shrink-0">{formatDuration(Math.ceil(site.left / getWorksSpeed(state)))}</span>
            </div>
            <div className="ui-well relative h-2.5 overflow-hidden">
              <span
                className="absolute inset-y-0 left-0 bg-[var(--place-accent)]"
                style={{ width: `${(1 - site.left / site.total) * 100}%` }}
              />
            </div>
            <div className="text-[10px] font-bold text-[var(--ui-text-sub)]">Touche le chantier pour aider</div>
          </div>
        </div>
      )}

      {moving !== null ? (
        <div className="flex items-center gap-2">
          <span className="ui-well flex-1 px-2.5 py-2 text-[11px] font-bold">Choisis son nouveau terrain.</span>
          <button type="button" onClick={() => setMoving(null)} className="ui-btn ui-btn-wood h-9 px-3 text-[11px]">
            Annuler
          </button>
        </div>
      ) : selected === null ? (
        <>
          <div className="ui-well px-2.5 py-2 text-[11px] font-bold">Touche un terrain pour bâtir ou défricher.</div>
          <VillageBonuses state={state} />
        </>
      ) : (
        <LotPanel
          state={state}
          lot={selected}
          onClear={actions.clearLot}
          onFound={actions.foundBuilding}
          onEnlarge={actions.enlargeBuilding}
          onOpenPlan={actions.openWithPearls}
          onMove={setMoving}
        />
      )}
    </div>
  );
}
