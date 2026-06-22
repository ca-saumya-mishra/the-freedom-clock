/** Display formatting for an Indian audience: INR, lakh/crore grouping. */

const RUPEE = '₹'; // keep source ASCII; render the rupee glyph at runtime

const inr0 = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/** Full INR with Indian grouping, e.g. ${RUPEE}85,00,000. */
export function formatMoney(n: number): string {
  return inr0.format(Math.round(n));
}

/** Compact INR using lakh / crore, e.g. ${RUPEE}1.40 Cr, ${RUPEE}7.2 L. */
export function formatMoneyCompact(n: number): string {
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (abs >= 1_00_00_000) {
    return `${sign}${RUPEE}${(abs / 1_00_00_000).toFixed(2)} Cr`;
  }
  if (abs >= 1_00_000) {
    const lakhs = abs / 1_00_000;
    return `${sign}${RUPEE}${lakhs >= 10 ? lakhs.toFixed(1) : lakhs.toFixed(2)} L`;
  }
  return formatMoney(n);
}

/** Percent from a decimal, e.g. 0.039 -> "3.9%". */
export function formatPercent(decimal: number, digits = 1): string {
  return `${(decimal * 100).toFixed(digits)}%`;
}

/** Whole-number percent for savings rate, e.g. 0.35 -> "35%". */
export function formatPercentWhole(decimal: number): string {
  return `${Math.round(decimal * 100)}%`;
}

/** A multiple, e.g. 25.6 -> "25.6x". */
export function formatMultiple(n: number): string {
  return `${n.toFixed(1)}x`;
}

/** A friendly "years to go" phrase. */
export function formatYears(n: number): string {
  const rounded = Math.round(n);
  if (rounded <= 0) return 'now';
  return `${rounded} ${rounded === 1 ? 'year' : 'years'}`;
}
