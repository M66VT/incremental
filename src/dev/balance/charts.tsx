import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { formatClock } from './metrics';

const HEIGHT = 200;
const PAD = { top: 10, right: 12, bottom: 24, left: 44 };

export interface ChartSeries {
  name: string;
  color: string;
  points: { t: number; value: number }[];
}

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, entry.contentRect.width)));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

/** Rounded step giving at most five intervals. */
function niceStep(max: number, steps: readonly number[]): number {
  const base = 10 ** Math.floor(Math.log10(Math.max(1, max) / 5));
  return steps.map((s) => s * base).find((step) => max / step <= 5) ?? base * 10;
}

const DAY = 86_400;
const TIME_STEPS = [300, 600, 900, 1800, 3600, 7200, 14_400, 28_800] as const;
const DAY_STEPS = [DAY, 2 * DAY, 5 * DAY, 10 * DAY] as const;

function timeTicks(duration: number, plotWidth: number, inDays: boolean): number[] {
  const most = Math.max(2, Math.floor(plotWidth / 70));
  const steps: readonly number[] = inDays ? DAY_STEPS : TIME_STEPS;
  const step = steps.find((s) => duration / s <= most) ?? (inDays ? 30 * DAY : DAY);
  return Array.from({ length: Math.floor(duration / step) + 1 }, (_, i) => i * step);
}

const formatValue = (value: number) =>
  value.toLocaleString('fr-FR', { maximumFractionDigits: value < 100 ? 1 : 0 });

/** Last value known at `t`, or `null` outside of the series. */
function valueAt(points: ChartSeries['points'], t: number): number | null {
  if (points.length === 0 || t > points[points.length - 1].t + 60) return null;
  let found: number | null = null;
  for (const point of points) {
    if (point.t > t) break;
    found = point.value;
  }
  return found;
}

interface LineChartProps {
  title: string;
  hint: string;
  series: readonly ChartSeries[];
  duration: number;
  stepped?: boolean; // Holds each value until the next one
  threshold?: { value: number; label: string };
  maxValue?: number;
  unit?: string;
  inDays?: boolean; // Real time, absences included
}

export function LineChart({
  title,
  hint,
  series,
  duration,
  stepped = false,
  threshold,
  maxValue = Infinity,
  unit = '',
  inDays = false,
}: LineChartProps) {
  const { ref, width } = useWidth();
  const [cursor, setCursor] = useState<number | null>(null);
  const shown = series.filter((s) => s.points.length > 0);
  const highest = Math.max(1, threshold?.value ?? 0, ...shown.flatMap((s) => s.points.map((p) => p.value)));
  const step = niceStep(Math.min(maxValue, highest), [1, 2, 5, 10]);
  const top = Math.min(maxValue, Math.ceil(highest / step) * step);
  const plotWidth = width - PAD.left - PAD.right;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const x = (t: number) => PAD.left + (Math.min(t, duration) / duration) * plotWidth;
  const y = (value: number) => PAD.top + plotHeight * (1 - Math.min(value, top) / top);

  const path = (points: ChartSeries['points']) =>
    points
      .filter((p) => p.t <= duration)
      .map((p, i) => {
        if (i === 0) return `M${x(p.t)},${y(p.value)}`;
        return stepped ? `H${x(p.t)}V${y(p.value)}` : `L${x(p.t)},${y(p.value)}`;
      })
      .join('');

  const follow = (event: PointerEvent<SVGSVGElement>) => {
    const left = event.currentTarget.getBoundingClientRect().left;
    const ratio = (event.clientX - left - PAD.left) / plotWidth;
    setCursor(ratio >= 0 && ratio <= 1 ? ratio * duration : null);
  };

  return (
    <section className="panel">
      <h2>{title}</h2>
      <p className="hint">{hint}</p>
      <div ref={ref}>
        {shown.length === 0 ? (
          <p className="empty">Aucune donnée pour ces parties.</p>
        ) : (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            aria-label={title}
            onPointerMove={follow}
            onPointerDown={follow}
            onPointerLeave={() => setCursor(null)}
          >
            {Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step).map((value) => (
              <g key={value}>
                <line className="grid" x1={PAD.left} x2={width - PAD.right} y1={y(value)} y2={y(value)} />
                <text className="tick" x={PAD.left - 6} y={y(value) + 4} textAnchor="end">
                  {formatValue(value)}
                </text>
              </g>
            ))}
            {timeTicks(duration, plotWidth, inDays).map((t) => (
              <text
                key={t}
                className="tick"
                x={x(t)}
                y={HEIGHT - 6}
                textAnchor={t === duration ? 'end' : 'middle'}
              >
                {inDays
                  ? `J${t / DAY}`
                  : duration > 7200
                    ? `${formatValue(t / 3600)} h`
                    : `${t / 60} min`}
              </text>
            ))}
            {threshold && (
              <line
                className="threshold"
                x1={PAD.left}
                x2={width - PAD.right}
                y1={y(threshold.value)}
                y2={y(threshold.value)}
              />
            )}
            {shown.map((s) => (
              <path key={s.name} d={path(s.points)} fill="none" stroke={s.color} strokeWidth={2} />
            ))}
            {cursor !== null && (
              <line className="cursor" x1={x(cursor)} x2={x(cursor)} y1={PAD.top} y2={HEIGHT - PAD.bottom} />
            )}
          </svg>
        )}
      </div>
      <p className="readout">
        {cursor === null
          ? (threshold?.label ?? 'Touche la courbe pour lire les valeurs.')
          : [
              inDays ? `Jour ${formatValue(cursor / DAY)}` : formatClock(cursor),
              ...shown.map((s) => {
                const value = valueAt(s.points, cursor);
                return `${s.name} : ${value === null ? 'pas de relevé' : `${formatValue(value)}${unit}`}`;
              }),
            ].join(' · ')}
      </p>
    </section>
  );
}

interface BarChartProps {
  title: string;
  hint: string;
  series: readonly { name: string; color: string; values: number[] }[];
  sliceSeconds: number;
  inDays?: boolean;
}

export function BarChart({ title, hint, series, sliceSeconds, inDays = false }: BarChartProps) {
  const { ref, width } = useWidth();
  const slices = Math.max(1, ...series.map((s) => s.values.length));
  const top = Math.max(5, ...series.flatMap((s) => s.values));
  const step = niceStep(top, [1, 2, 5, 10]);
  const slot = (width - PAD.left - PAD.right) / slices;
  const bar = (slot * 0.8) / Math.max(1, series.length);
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const labelEvery = Math.ceil(44 / slot);

  return (
    <section className="panel">
      <h2>{title}</h2>
      <p className="hint">{hint}</p>
      <div ref={ref}>
        <svg width={width} height={HEIGHT} role="img" aria-label={title}>
          {Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step).map((value) => {
            const y = PAD.top + plotHeight * (1 - value / top);
            return (
              <g key={value}>
                <line className="grid" x1={PAD.left} x2={width - PAD.right} y1={y} y2={y} />
                <text className="tick" x={PAD.left - 6} y={y + 4} textAnchor="end">
                  {value}
                </text>
              </g>
            );
          })}
          {Array.from({ length: slices }, (_, i) => (
            <g key={i}>
              {series.map((s, k) => {
                const height = (plotHeight * (s.values[i] ?? 0)) / top;
                return (
                  <rect
                    key={s.name}
                    x={PAD.left + slot * (i + 0.1) + bar * k}
                    y={PAD.top + plotHeight - height}
                    width={Math.max(1, bar - 1)}
                    height={height}
                    fill={s.color}
                  >
                    <title>{`${s.name} : ${s.values[i] ?? 0}`}</title>
                  </rect>
                );
              })}
              {i % labelEvery === 0 && (
                <text className="tick" x={PAD.left + slot * (i + 0.5)} y={HEIGHT - 6} textAnchor="middle">
                  {inDays ? i + 1 : (i * sliceSeconds) / 60}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
      <p className="readout">
        {inDays ? 'Jours réels, absences comprises.' : 'Début de chaque tranche, en minutes de jeu.'}
      </p>
    </section>
  );
}
