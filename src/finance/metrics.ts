/**
 * Derived metrics that turn the projection into teachable, calculative detail:
 * the FI multiple (Rule of 25), progress to the goal, the split between what you
 * contributed and what compounding added, and the Coast FIRE age.
 *
 * All pure and deterministic, like the rest of the core.
 */

import type { CoreInputs, ProjectionResult } from './types';
import { realFromNominal } from './inflation';
import { spendingForYear } from './extras';

/** The multiple of annual spending the nest egg represents: 1 / withdrawal rate. */
export function fiMultiple(withdrawalRate: number): number {
  return withdrawalRate > 0 ? 1 / withdrawalRate : 0;
}

/** Progress toward today's freedom number, as a fraction (can exceed 1). */
export function progressToFi(result: ProjectionResult): number {
  const first = result.series[0];
  if (!first || first.target <= 0) return 0;
  return Math.max(0, first.balance / first.target);
}

function realReturnOf(inputs: CoreInputs): number {
  return inputs.returnBasis === 'nominal'
    ? realFromNominal(inputs.returnRate, inputs.inflationRate)
    : inputs.returnRate;
}

export interface AccumulationBreakdown {
  /** Money you already had invested. */
  startingSavings: number;
  /** Net amount you add from income over the accumulation years. */
  contributions: number;
  /** One-off windfalls that land before FI. */
  windfalls: number;
  /** Everything compounding adds on top - the market's contribution. */
  growth: number;
  /** Final balance at the freedom point (>= the target). */
  total: number;
}

/** Split the nest egg into what you put in versus what compounding grew. */
export function accumulationBreakdown(
  inputs: CoreInputs,
  result: ProjectionResult,
): AccumulationBreakdown {
  const startingSavings = inputs.currentSavings;
  const last = result.series[result.series.length - 1]!;
  const total = last.balance;

  let contributions = 0;
  for (const p of result.series) {
    if (p.year === 0) continue;
    contributions += inputs.annualIncome - p.spending;
  }

  let windfalls = 0;
  if (inputs.windfall && inputs.windfall.amount > 0 && inputs.windfall.atYear <= last.year) {
    windfalls = inputs.windfall.amount;
  }

  const growth = total - startingSavings - contributions - windfalls;
  return { startingSavings, contributions, windfalls, growth, total };
}

export interface CoastFire {
  status: 'already' | 'reachable' | 'never';
  /** Age at which you could stop contributing and still reach FI by retireAge. */
  age: number | null;
}

/**
 * Coast FIRE: the age at which your portfolio, left to grow with NO further
 * contributions, would still reach your freedom number by a traditional
 * retirement age. After it, you only need to cover your spending.
 *
 *   coastNumber(age) = retirementTarget / (1 + realReturn) ^ (retireAge - age)
 */
export function coastFireAge(
  inputs: CoreInputs,
  result: ProjectionResult,
  retireAge = 65,
): CoastFire {
  const r = realReturnOf(inputs);
  const swr = inputs.withdrawalRate;
  if (!(swr > 0) || r <= -1) return { status: 'never', age: null };

  const retirementTarget = spendingForYear(inputs, retireAge) / swr;
  const coastNumberAt = (age: number): number =>
    retirementTarget / Math.pow(1 + r, Math.max(0, retireAge - age));

  for (const p of result.series) {
    if (p.age > retireAge) break;
    if (p.balance >= coastNumberAt(p.age)) {
      return { status: p.year === 0 ? 'already' : 'reachable', age: p.age };
    }
  }
  return { status: 'never', age: null };
}
