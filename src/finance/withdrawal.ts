/**
 * Horizon-aware safe withdrawal rate, tuned for India (the product's edge over
 * flat-4% tools).
 *
 * Verified India guidance (verified 2026-06-22, re-check yearly):
 *  - India's inflation runs higher than the West (RBI targets 4% with a 2-6%
 *    band; realized ~5-6% over the inflation-targeting era), so a LOWER safe
 *    withdrawal rate than the US "4% rule" is prudent.
 *  - Indian FIRE practice (freefincal / M. Pattabiraman): about 3.0% - roughly
 *    33x annual expenses - as a default; 2.5-3.0% for very long (early-
 *    retirement) horizons; 3.0-3.5% for a standard ~30-year retirement. 4% is
 *    treated as too high for India.
 *  - Global studies for context only: Morningstar 2026 base case 3.9% (US,
 *    30-year); William Bengen's revised worst-case floor 4.7% (US).
 */

export const SWR_ANCHORS = {
  fireLong: 0.025, // 40-50+ year early-retirement horizon (India, lower bound)
  fireDefault: 0.03, // about 33x expenses - the India FIRE default
  standard: 0.035, // a standard ~30-year retirement (India)
  usRule: 0.04, // the US 4% rule - built for the US, usually too high for India
} as const;

/** Suggested rate floor for very long (early-retirement) horizons. */
export const LONG_HORIZON_RATE = 0.0275;

/** Planning horizon endpoint used to derive retirement length from FI age. */
export const DEFAULT_LIFE_EXPECTANCY = 90;

/**
 * Suggested safe withdrawal rate for a given FI age. A younger FI age implies a
 * longer retirement, which lowers the suggested rate; an older FI age allows it
 * up toward a standard-retirement rate. The suggestion stays within a
 * conservative India-appropriate band [2.75%, 3.5%].
 *
 * Mapping (retirement horizon = lifeExpectancy - fiAge):
 *   horizon <= 25  -> 3.5%   (standard / late retirement)
 *   horizon  = 40  -> ~3.05% (linear)
 *   horizon >= 50  -> 2.75%  (very long, early-retirement horizon)
 */
export function suggestedWithdrawalRate(
  fiAge: number,
  lifeExpectancy: number = DEFAULT_LIFE_EXPECTANCY,
): number {
  const horizon = Math.max(1, lifeExpectancy - fiAge);
  if (horizon <= 25) return SWR_ANCHORS.standard;
  if (horizon >= 50) return LONG_HORIZON_RATE;
  const t = (horizon - 25) / (50 - 25);
  return SWR_ANCHORS.standard + t * (LONG_HORIZON_RATE - SWR_ANCHORS.standard);
}
