/**
 * Display formatters for numbers, durations and percentages.
 */
/** One suffix per power of 1000, from the billion (10^9) up to 10^60: the list of Obelisk Miner. */
const SUFFIXES = [
  'b', 't', 'q', 'qi', 'sx', 'sp', 'oc', 'no', 'dc',
  'udc', 'ddc', 'tdc', 'qadc', 'qidc', 'sxdc', 'spdc', 'ocdc', 'nvdc',
] as const;
const THIN_SPACE = '\u202f';

/** In full up to the millions (1000, 100 000, 1 000 000), then three digits and a suffix: 1,23b. Always rounded down, never above what is owned. */
export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const sign = value < 0 ? '-' : '';
  const n = Math.floor(Math.abs(value));
  if (n < 10_000) return `${sign}${n}`;
  if (n < 1e9) return `${sign}${String(n).replace(/\B(?=(\d{3})+$)/g, THIN_SPACE)}`;

  // The exponent form gives exact digits where a division or a logarithm would drift.
  const [mantissa, exponentText] = n.toExponential().split('e');
  const exponent = Number(exponentText);
  const digits = mantissa.replace('.', '').padEnd(3, '0').slice(0, 3);
  const tier = Math.floor(exponent / 3) - 3;
  if (tier >= SUFFIXES.length) return `${sign}${digits[0]},${digits.slice(1)}e${exponent}`;

  const whole = (exponent % 3) + 1;
  const decimals = digits.slice(whole);
  return `${sign}${digits.slice(0, whole)}${decimals ? `,${decimals}` : ''}${SUFFIXES[tier]}`;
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
