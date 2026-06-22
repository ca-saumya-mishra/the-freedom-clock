/**
 * Real / nominal conversions using the exact Fisher equation.
 *
 * Source: Fisher equation, (1 + nominal) = (1 + real) * (1 + inflation).
 * We never use the (real ~= nominal - inflation) approximation; it drifts at
 * the return levels this tool deals with.
 */

/** real = (1 + nominal) / (1 + inflation) - 1 */
export function realFromNominal(nominal: number, inflation: number): number {
  return (1 + nominal) / (1 + inflation) - 1;
}

/** nominal = (1 + real) * (1 + inflation) - 1 */
export function nominalFromReal(real: number, inflation: number): number {
  return (1 + real) * (1 + inflation) - 1;
}

/**
 * Convert an amount expressed in today's dollars to the nominal (future)
 * dollars of `years` from now: amount * (1 + inflation) ^ years.
 * Used only for the "what this looks like in future dollars" display.
 */
export function inflateToNominal(realAmount: number, inflation: number, years: number): number {
  return realAmount * Math.pow(1 + inflation, years);
}
