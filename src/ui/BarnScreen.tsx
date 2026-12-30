import { getBarnUpgradeIconUrl, getMenuIconUrl } from '../canvas/menuIcons';
import { getSpriteDataUrl } from '../canvas/sprites';
import {
  BARN_UPGRADE_ORDER,
  BARN_UPGRADES,
  GRID_SIZE,
  PLOT_EXPANSION_ORDER,
  getWaveCrops,
} from '../engine/config';
import { formatNumber } from '../engine/format';
import {
  SCREEN_UNLOCK_BOSS,
  canBuyBarnUpgrade,
  getBarnPrice,
  getUnlockedPlotCount,
  isBarnUnlocked,
  isCropRevealed,
  type BarnResource,
} from '../engine/simulation';
import type { BarnUpgradeId, BossId, GameState } from '../engine/types';
import { getPopSeq, type Popped } from './hooks/usePopped';
import { LockedScreen } from './shared/LockedScreen';
import { PlaceScene } from './shared/PlaceScene';
import { UpgradeRow } from './shared/UpgradeRow';
import { WALLET } from './wallet';

interface BarnScreenProps {
  state: GameState;
  popped: Popped<BarnUpgradeId> | null;
  onBuyBarnUpgrade: (id: BarnUpgradeId) => boolean;
  onGoToBoss: (bossId: BossId) => void;
}

const isKnown = (state: GameState, resource: BarnResource) =>
  resource === 'gold' ? WALLET.gold.visible(state) : isCropRevealed(state, resource);

/** Permanent goals paid with the harvest: the field grows here, one plot at a time. */
export function BarnScreen({ state, popped, onBuyBarnUpgrade, onGoToBoss }: BarnScreenProps) {
  if (!isBarnUnlocked(state)) {
    return (
      <LockedScreen
        state={state}
        title="Grange"
        iconUrl={getMenuIconUrl('barn')}
        boss={SCREEN_UNLOCK_BOSS.barn}
        onGoToBoss={onGoToBoss}
      />
    );
  }

  const plots = getUnlockedPlotCount(state);
  const nextPlot = PLOT_EXPANSION_ORDER[plots];
  const crops = getWaveCrops(state.currentWave);
  const cropIcon = getSpriteDataUrl(crops[crops.length - 1]);

  return (
    <div className="space-y-3 pt-0.5 pb-4">
      <PlaceScene place="barn" activity={plots} reducedMotion={state.settings.reducedMotion} />

      {BARN_UPGRADE_ORDER.map((id) => {
        const cfg = BARN_UPGRADES[id];
        const level = state.barnUpgrades[id];
        const price = getBarnPrice(state, id);
        const maxed = price.length === 0;
        const shares = price.map(({ amount, have }) => Math.min(1, have / amount));
        return (
          <div key={id} className="space-y-2">
            <UpgradeRow
              name={cfg.name}
              iconUrl={getBarnUpgradeIconUrl(id)}
              level={level}
              maxLevel={cfg.maxLevel}
              curStat={`${plots}`}
              nextStat={maxed ? null : `${plots + 1}`}
              costs={price.map(({ resource, amount }) => ({
                iconUrl: WALLET[resource].icon(),
                amount,
                unknown: !isKnown(state, resource),
              }))}
              buyCount={1}
              affordable={canBuyBarnUpgrade(state, id)}
              costProgress={maxed ? 1 : Math.min(...shares)}
              maxed={maxed}
              popSeq={getPopSeq(popped, id)}
              onBuy={() => onBuyBarnUpgrade(id)}
            />
            {!maxed && (
              <ul className="ui-card p-2.5 space-y-2" aria-label="Récolte mise de côté">
                {price.map(({ resource, amount, have }, i) => (
                  <li key={resource} className="flex items-center gap-2">
                    <img
                      src={WALLET[resource].icon()}
                      alt={isKnown(state, resource) ? WALLET[resource].label : 'Récolte inconnue'}
                      className={`w-5 h-5 pixelated shrink-0 ${
                        isKnown(state, resource) ? '' : 'brightness-0 opacity-60'
                      }`}
                    />
                    <span className="ui-well relative flex-1 h-3 overflow-hidden">
                      <span
                        className={`absolute inset-y-0 left-0 ${
                          shares[i] >= 1 ? 'bg-[#5bb53c]' : 'bg-[var(--place-accent)]'
                        }`}
                        style={{ width: `${shares[i] * 100}%` }}
                      />
                    </span>
                    <span className="shrink-0 text-[10.5px] font-black tabular-nums">
                      {formatNumber(Math.min(have, amount))} / {formatNumber(amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}

      <div
        role="img"
        aria-label={`${plots} cases sur ${state.plots.length}`}
        className="ui-plan mx-auto max-w-[260px] p-2.5 grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))` }}
      >
        {state.plots.map(({ index, unlocked }) =>
          unlocked ? (
            <span key={index} className="ui-plan-plot aspect-square flex items-center justify-center">
              <img src={cropIcon} alt="" className="w-3/5 h-3/5 pixelated" />
            </span>
          ) : (
            <span
              key={index}
              className={`ui-plan-wild aspect-square ${index === nextPlot ? 'ring-2 ring-[#ffd35a]' : ''}`}
            />
          ),
        )}
      </div>
    </div>
  );
}
