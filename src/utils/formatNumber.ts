export interface FormatNumberOptions {
  /** Number of decimal places to retain for compact values (default: 1) */
  decimals?: number;
  /** Threshold at which numbers compact into K/M/B/T (default: 1000) */
  compactFrom?: number;
  /** Include explicit '+' sign for positive non-zero values */
  signed?: boolean;
}

const COMPACT_UNITS: { threshold: number; suffix: string }[] = [
  { threshold: 1_000_000_000_000, suffix: 'T' },
  { threshold: 1_000_000_000, suffix: 'B' },
  { threshold: 1_000_000, suffix: 'M' },
  { threshold: 1_000, suffix: 'K' },
];

/**
 * Single centralized formatter for all combat numbers, HP/Ward bars,
 * Reave Charge burst gauges, Ultra-Mythic stats, and ledger counters.
 */
export function formatNumber(value: number, options?: FormatNumberOptions): string {
  if (!Number.isFinite(value)) return '0';
  const decimals = options?.decimals ?? 1;
  const compactFrom = options?.compactFrom ?? 1_000;
  const sign = value < 0 ? '-' : options?.signed && value > 0 ? '+' : '';
  const abs = Math.abs(value);

  if (abs < compactFrom) {
    return `${sign}${Math.round(abs)}`;
  }

  for (const unit of COMPACT_UNITS) {
    if (abs >= unit.threshold) {
      const scaled = abs / unit.threshold;
      const effectiveDecimals = scaled >= 100 ? Math.min(decimals, 1) : decimals;
      const fixed = scaled.toFixed(effectiveDecimals).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1');
      // Handle rounding rollover (e.g. 999.96K -> 1000K -> 1M)
      if (Number(fixed) >= 1000 && unit.suffix !== 'T') {
        continue;
      }
      return `${sign}${fixed}${unit.suffix}`;
    }
  }

  return `${sign}${Math.round(abs)}`;
}

export function formatPct(value: number, signed = false): string {
  if (!Number.isFinite(value)) return '0%';
  const rounded = Math.round(value * 10) / 10;
  const prefix = signed && rounded > 0 ? '+' : '';
  return `${prefix}${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}%`;
}
