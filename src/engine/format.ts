/**
 * Display formatters for compact numbers (k..Oc + scientific), micro-stat decimals, and durations.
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

/**
 * Crisp decimal formatter for linear micro-stats (e.g. 1.00 -> 1.02 -> 2.00 -> 14.5 -> 1.25k)
 * so every +2% upgrade visibly increments the stat!
 */
export function formatDecimal(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const abs = Math.abs(value);
  if (abs >= 1000) return formatNumber(value);
  if (abs >= 100) return String(Math.round(value));
  if (abs >= 10) return value.toFixed(1);
  return value.toFixed(2);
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
