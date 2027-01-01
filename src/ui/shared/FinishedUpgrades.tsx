export interface FinishedUpgrade {
  id: string;
  name: string;
  iconUrl: string;
  stat: string; // What it gives at its last level
}

/** Finished upgrades leave the list: only their icon and what they give stay, out of the way. */
export function FinishedUpgrades({ items }: { items: readonly FinishedUpgrade[] }) {
  if (items.length === 0) return null;
  return (
    <div className="grid grid-cols-5 gap-1.5" aria-label="Améliorations terminées">
      {items.map(({ id, name, iconUrl, stat }) => (
        <div
          key={id}
          title={name}
          className="ui-well flex flex-col items-center gap-0.5 py-1 text-[9.5px] font-black tabular-nums"
        >
          <img src={iconUrl} alt={name} className="w-6 h-6 pixelated" />
          {stat}
        </div>
      ))}
    </div>
  );
}
