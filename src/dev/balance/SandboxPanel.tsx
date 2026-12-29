import { useMemo, useState } from 'react';
import { formatFactor, formatIndicator, formatShift } from './labels';
import { compareSummaries, summarize, type Shift } from './lab';
import { TWEAKS, describeTweak, type TweakFactors } from './tweaks';
import type { Progression } from './types';

const GROUPS = [...new Set(TWEAKS.map(({ group }) => group))];
const DEFAULT_PERCENT = 120;

interface TweakPickerProps {
  label: string;
  value: string;
  onChange: (id: string) => void;
}

export function TweakPicker({ label, value, onChange }: TweakPickerProps) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {GROUPS.map((group) => (
          <optgroup key={group} label={group}>
            {TWEAKS.filter((t) => t.group === group).map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}

export function ShiftTable({ shifts, names }: { shifts: readonly Shift[]; names: [string, string] }) {
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            <th />
            <th>{names[0]}</th>
            <th>{names[1]}</th>
            <th>Écart</th>
          </tr>
        </thead>
        <tbody>
          {shifts.map((shift) => (
            <tr key={shift.id}>
              <th scope="row">{shift.id}</th>
              <td>{formatIndicator(shift.before, shift.unit)}</td>
              <td>{formatIndicator(shift.after, shift.unit)}</td>
              <td style={{ color: shift.real ? '#f2b33d' : '#b9aa93' }}>{formatShift(shift)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface SandboxPanelProps {
  tweaks: TweakFactors;
  run: Progression | null;
  before: Progression | null;
  busy: boolean;
  onApply: (tweaks: TweakFactors) => void;
}

/** Tries other values without touching the code. */
export function SandboxPanel({ tweaks, run, before, busy, onApply }: SandboxPanelProps) {
  const [picked, setPicked] = useState(TWEAKS[0].id);
  const [percent, setPercent] = useState(String(DEFAULT_PERCENT));
  const factor = Number(percent) / 100;
  const valid = Number.isFinite(factor) && factor > 0;
  const entries = Object.entries(tweaks);
  const shifts = useMemo(
    () => (run && before ? compareSummaries(summarize([before]), summarize([run])) : []),
    [run, before],
  );

  return (
    <section className="panel">
      <h2>Bac à sable</h2>
      <p className="hint">Change une valeur pour la simulation seulement : le jeu et le code ne bougent pas.</p>
      <div className="controls">
        <TweakPicker label="Valeur" value={picked} onChange={setPicked} />
        <label>
          En % de la valeur actuelle
          <input
            type="number"
            min={5}
            max={1000}
            step={5}
            value={percent}
            onChange={(e) => setPercent(e.target.value)}
          />
        </label>
        <div className="actions">
          <button type="button" disabled={!valid} onClick={() => onApply({ ...tweaks, [picked]: factor })}>
            Essayer
          </button>
          {entries.length > 0 && (
            <button type="button" onClick={() => onApply({})}>
              Tout remettre
            </button>
          )}
          <span className="hint">{valid ? describeTweak(picked, factor) : 'Entre un pourcentage.'}</span>
        </div>
      </div>
      {entries.length > 0 && (
        <ul className="tweaks">
          {entries.map(([id, value]) => (
            <li key={id}>
              <span>
                <b>{`${TWEAKS.find((t) => t.id === id)?.label ?? id}, ${formatFactor(value)}`}</b>
                <small>{describeTweak(id, value)}</small>
              </span>
              <button
                type="button"
                onClick={() => onApply(Object.fromEntries(entries.filter(([other]) => other !== id)))}
              >
                Retirer
              </button>
            </li>
          ))}
        </ul>
      )}
      {entries.length > 0 && !busy && shifts.length > 0 && (
        <>
          <ShiftTable shifts={shifts} names={['Avant', 'Après']} />
          <p className="hint">Une seule partie de chaque côté : confirme un petit écart avec « Hasard ».</p>
        </>
      )}
    </section>
  );
}
