import { getVillageBuildingIconUrl, getVillageMaterialIconUrl } from '../../canvas/menuIcons';
import {
  VILLAGE_BUILDINGS,
  VILLAGE_FAMILIES,
  VILLAGE_MATERIAL_ORDER,
  VILLAGE_MAX_LEVEL,
  type VillagePrice,
} from '../../engine/config';
import { formatNumber } from '../../engine/format';
import {
  canFound,
  canPayVillage,
  countLikedNeighbours,
  countVillageCopies,
  getFoundingPrice,
  getLandPrice,
  getLotPlan,
  getLotPrice,
  getVillageBonusPct,
  isLotReachable,
  isVillageBuildingKnown,
} from '../../engine/simulation';
import type { GameState, PearlLockId, VillageBuildingId } from '../../engine/types';
import { Lock } from '../shared/icons';
import { PearlLockRow } from '../shared/PearlLockRow';
import { UpgradeRow } from '../shared/UpgradeRow';
import { FamilyTitle, formatSideBonus, formatVillageBonus } from './VillageFamilies';

interface LotPanelProps {
  state: GameState;
  lot: number;
  onClear: (lot: number) => boolean;
  onFound: (lot: number, id: VillageBuildingId) => boolean;
  onEnlarge: (lot: number) => boolean;
  onOpenPlan: (id: PearlLockId) => boolean;
  onMove: (lot: number) => void;
}

function toCosts(price: VillagePrice) {
  return VILLAGE_MATERIAL_ORDER.flatMap((id) => {
    const amount = price[id];
    return amount ? [{ iconUrl: getVillageMaterialIconUrl(id), amount }] : [];
  });
}

/** 0..1, held back by what the player lacks most. */
function getPriceProgress(state: GameState, price: VillagePrice): number {
  const wanted = VILLAGE_MATERIAL_ORDER.filter((id) => price[id]);
  return Math.min(1, ...wanted.map((id) => state.village.materials[id] / (price[id] ?? 1)));
}

function formatBonus(id: VillageBuildingId, level: number, liked: number): string {
  return formatVillageBonus(id, getVillageBonusPct(id, level, liked));
}

/** Neighbours this building wants, with a heart for each one it has. */
function Likes({ state, lot, id }: { state: GameState; lot: number; id: VillageBuildingId }) {
  const liked = countLikedNeighbours(state, lot, id);
  const known = VILLAGE_BUILDINGS[id].likes.filter((other) => isVillageBuildingKnown(state, other));
  if (known.length === 0) return null;
  return (
    <div className="flex items-center gap-1.5 px-1 text-[10.5px] font-extrabold text-[var(--place-ink)]">
      <span>Aime à côté</span>
      {known.map((other) => (
        <img
          key={other}
          src={getVillageBuildingIconUrl(other)}
          alt={VILLAGE_BUILDINGS[other].name}
          title={VILLAGE_BUILDINGS[other].name}
          className="w-6 h-6 pixelated"
        />
      ))}
      {liked > 0 && <span className="text-[#ffb3c1]">{'♥'.repeat(liked)}</span>}
    </div>
  );
}

function SideBonus({ id, level, liked }: { id: VillageBuildingId; level: number; liked: number }) {
  const text = formatSideBonus(id, level, getVillageBonusPct(id, level, liked));
  return text && <div className="px-1 text-[10.5px] font-extrabold text-[var(--place-ink)]">{text}</div>;
}

interface FoundationProps {
  state: GameState;
  lot: number;
  id: VillageBuildingId;
  onFound: (lot: number, id: VillageBuildingId) => boolean;
}

/** A building that can be founded on this lot. */
function Foundation({ state, lot, id, onFound }: FoundationProps) {
  const cfg = VILLAGE_BUILDINGS[id];
  const price = getFoundingPrice(state, id);
  const copies = cfg.maxCopies > 1 ? ` ${countVillageCopies(state, id) + 1}/${cfg.maxCopies}` : '';
  return (
    <div className="space-y-1">
      <UpgradeRow
        name={`${cfg.name}${copies}`}
        iconUrl={getVillageBuildingIconUrl(id)}
        level={0}
        maxLevel={VILLAGE_MAX_LEVEL}
        effect={cfg.effect}
        curStat={formatBonus(id, 1, countLikedNeighbours(state, lot, id))}
        nextStat={null}
        costs={toCosts(price)}
        buyCount={1}
        affordable={!state.village.site && canPayVillage(state, price)}
        costProgress={getPriceProgress(state, price)}
        maxed={false}
        popSeq={0}
        onBuy={() => onFound(lot, id)}
      />
      <SideBonus id={id} level={1} liked={countLikedNeighbours(state, lot, id)} />
      <Likes state={state} lot={lot} id={id} />
    </div>
  );
}

/** What the player can do with the lot they picked. */
export function LotPanel({ state, lot, onClear, onFound, onEnlarge, onOpenPlan, onMove }: LotPanelProps) {
  const { open, building, level } = state.village.lots[lot];
  const { site } = state.village;

  if (!open) {
    const price = getLandPrice(state);
    if (!price || !isLotReachable(state, lot)) {
      return <div className="ui-well px-2.5 py-2 text-[11px] font-bold">Défriche d’abord un terrain voisin.</div>;
    }
    const affordable = canPayVillage(state, price);
    return (
      <button
        type="button"
        onClick={() => onClear(lot)}
        className={`ui-btn w-full h-11 text-xs flex items-center justify-center gap-2 tabular-nums ${
          affordable ? 'ui-btn-buy' : 'ui-btn-muted'
        }`}
      >
        <span>Défricher</span>
        {toCosts(price).map(({ iconUrl, amount }) => (
          <span key={iconUrl} className="inline-flex items-center gap-1">
            <img src={iconUrl} alt="" aria-hidden="true" className="w-4 h-4 pixelated" />
            {formatNumber(amount)}
          </span>
        ))}
      </button>
    );
  }

  if (building) {
    const cfg = VILLAGE_BUILDINGS[building];
    const liked = countLikedNeighbours(state, lot, building);
    const price = getLotPrice(state, lot);
    const plan = site?.lot === lot ? null : getLotPlan(state, lot);
    return (
      <div className="space-y-1.5">
        {plan && (
          <PearlLockRow
            state={state}
            id={plan}
            name={`${cfg.name} ${level}/${VILLAGE_MAX_LEVEL}`}
            effect={plan.endsWith('_stone') ? 'Plans en pierre' : 'Plans en briques'}
            iconUrl={getVillageBuildingIconUrl(building, level + 1)}
            onOpen={onOpenPlan}
          />
        )}
        {site?.lot !== lot && !plan && (
          <UpgradeRow
            name={cfg.name}
            iconUrl={getVillageBuildingIconUrl(building, level)}
            level={level}
            maxLevel={VILLAGE_MAX_LEVEL}
            effect={cfg.effect}
            curStat={formatBonus(building, level, liked)}
            nextStat={price ? formatBonus(building, level + 1, liked) : null}
            costs={price ? toCosts(price) : []}
            buyCount={1}
            affordable={Boolean(price) && !site && canPayVillage(state, price!)}
            costProgress={price ? getPriceProgress(state, price) : 1}
            maxed={!price}
            popSeq={0}
            onBuy={() => onEnlarge(lot)}
          />
        )}
        {level > 0 && <SideBonus id={building} level={level} liked={liked} />}
        <div className="flex items-center justify-between gap-2">
          <Likes state={state} lot={lot} id={building} />
          <button type="button" onClick={() => onMove(lot)} className="ui-btn ui-btn-wood h-9 px-3 ml-auto text-[11px]">
            Déplacer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {(['village', 'farm'] as const).map((family) => {
        const ids = VILLAGE_FAMILIES[family];
        const nextStage = Math.min(
          ...ids.filter((id) => !isVillageBuildingKnown(state, id)).map((id) => VILLAGE_BUILDINGS[id].fromStage),
        );
        return (
          <div key={family} className="space-y-1.5">
            <FamilyTitle state={state} id={family} />
            {ids.filter((id) => canFound(state, id)).map((id) => (
              <Foundation key={id} state={state} lot={lot} id={id} onFound={onFound} />
            ))}
            {Number.isFinite(nextStage) && (
              <div className="ui-row-locked px-2.5 py-1.5 flex items-center gap-1.5 text-[11px] font-black">
                <Lock className="w-3.5 h-3.5" />
                <span>Nouveau bâtiment : Étape {nextStage}</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
