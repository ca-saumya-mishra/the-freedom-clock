/**
 * The optional "things to play with": a planned spending step-down and a
 * one-off windfall. Each is pure and folded into the projection loop.
 */

import type { CoreInputs } from './types';

/**
 * Annual spending (today's dollars) that applies at a given age, after any
 * planned spending cut. A cut can only ever lower spending.
 */
export function spendingForYear(inputs: CoreInputs, age: number): number {
  const base = inputs.annualSpending;
  const cut = inputs.spendingCut;
  if (cut && age >= cut.fromAge) {
    return Math.min(base, cut.newAnnualSpending);
  }
  return base;
}

/**
 * One-off windfall (today's dollars) that lands in a given year, else 0.
 */
export function windfallForYear(inputs: CoreInputs, year: number): number {
  const w = inputs.windfall;
  if (w && w.amount > 0 && w.atYear === year) return w.amount;
  return 0;
}
