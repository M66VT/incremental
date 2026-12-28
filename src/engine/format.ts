/**
 * Display formatters for compact numbers (k..Oc + scientific) and durations.
 */
const SUFFIXES = ['', 'k', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc'] as const;

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const sign = value < 0 ? '-' : '';
  const n = Math.floor(Math.abs(value));
  if (n < 1000) return `${sign}${n}`;

  const tier = Math.floor(Math.log10(n) / 3);
  if (tier >= SUFFIXES.length) {
    return `${sign}${n.toExponential(2).replace('+', '')}`;
  }
  const scaled = n / Math.pow(1000, tier);
  const formatted =
    scaled >= 100 ? scaled.toFixed(0) : scaled >= 10 ? scaled.toFixed(1) : scaled.toFixed(2);
  return `${sign}${formatted}${SUFFIXES[tier]}`;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const remS = s % 60;
  if (m < 60) return remS > 0 ? `${m}m ${remS}s` : `${m}m`;
  const h = Math.floor(m / 60);
  const remM = m % 60;
  return remM > 0 ? `${h}h ${remM}m` : `${h}h`;
}

export function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const remS = s % 60;
  return `${m}:${remS < 10 ? '0' : ''}${remS}`;
}

/** Decimal in French notation, without useless zeros: 1.5 -> « 1,5 ». */
export function formatDecimal(value: number, digits = 2): string {
  if (Math.abs(value) >= 1000) return formatNumber(value);
  return String(Number(value.toFixed(digits))).replace('.', ',');
}

/** Fraction as a percentage: 0.075 -> « 7,5 % ». */
export function formatPercent(fraction: number, digits = 2): string {
  return `${formatDecimal(fraction * 100, digits)} %`;
}
