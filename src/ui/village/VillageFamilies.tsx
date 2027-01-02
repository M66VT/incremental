import { getVillageBuildingIconUrl } from '../../canvas/menuIcons';
import { VILLAGE_BUILDINGS, VILLAGE_FAMILIES } from '../../engine/config';
import { formatDecimal } from '../../engine/format';
import {
  getGardenTalentBonusPct,
  getVillageEffectPct,
  getVillageLevel,
  getVillageProgress,
  getWellPearlCharges,
} from '../../engine/simulation';
import type { GameState, VillageBuildingId, VillageFamily } from '../../engine/types';

const FAMILIES: readonly { id: VillageFamily; title: string }[] = [
  { id: 'village', title: 'Pour le Village' },
  { id: 'farm', title: 'Pour la ferme' },
];

export function formatVillageBonus(id: VillageBuildingId, pct: number): string {
  return 'growth' in VILLAGE_BUILDINGS[id].bonus ? `×${formatDecimal(1 + pct / 100)}` : `+${formatDecimal(pct, 1)} %`;
}

/** Title of a family, with how far it has been built. */
export function FamilyTitle({ state, id }: { state: GameState; id: VillageFamily }) {
  return (
    <div className="flex items-center justify-between gap-2 px-1 text-[11.5px] font-black text-[var(--place-ink)]">
      <span>{FAMILIES.find((family) => family.id === id)?.title}</span>
      <span className="tabular-nums">{Math.floor(getVillageProgress(state, id) * 100)} %</span>
    </div>
  );
}

/** Smaller help that some buildings give on top of their main bonus. */
export function formatSideBonus(id: VillageBuildingId, level: number, pct: number): string | null {
  if (id === 'well') {
    const kept = getWellPearlCharges(level);
    return `+${kept} Perle${kept > 1 ? 's' : ''} dans la fiole`;
  }
  if (id === 'garden') return `×${formatDecimal(1 + getGardenTalentBonusPct(pct) / 100, 2)} chance de morceau de trèfle`;
  return null;
}

/** What the Village brings, split between itself and the fields. */
export function VillageBonuses({ state }: { state: GameState }) {
  return (
    <>
      {FAMILIES.map(({ id: family }) => {
        const built = VILLAGE_FAMILIES[family].filter((id) => getVillageLevel(state, id) > 0);
        return (
          <div key={family} className="space-y-1">
            <FamilyTitle state={state} id={family} />
            {built.length > 0 && (
              <div className="grid grid-cols-2 gap-1.5">
                {built.map((id) => (
                  <div key={id} className="ui-well flex items-center gap-1.5 px-1.5 py-1 min-w-0">
                    <img
                      src={getVillageBuildingIconUrl(id)}
                      alt={VILLAGE_BUILDINGS[id].name}
                      className="w-6 h-6 pixelated shrink-0"
                    />
                    <div className="min-w-0 leading-tight">
                      <div className="text-[11.5px] font-black tabular-nums">
                        {formatVillageBonus(id, getVillageEffectPct(state, id))}
                      </div>
                      <div className="truncate text-[9.5px] font-bold">{VILLAGE_BUILDINGS[id].effect}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}
