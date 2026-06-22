/**
 * The core projection. Grows the portfolio one year at a time (compounding is
 * computed iteratively, never with a closed-form shortcut that hides the curve)
 * until the balance crosses the FI target, where:
 *
 *   target_year = spending_year / safe_withdrawal_rate
 *   balance_year = balance_prev * (1 + real_return) + annual_savings_year
 *
 * Everything is in real (today's-dollars) terms; a nominal return is converted
 * to real first so the result is honest rather than flattering.
 */

import type { CoreInputs, ProjectionPoint, ProjectionResult } from './types';
import { realFromNominal } from './inflation';
import { spendingForYear, windfallForYear } from './extras';

/** Hard cap on the simulation so a hopeless scenario can never loop forever. */
const MAX_SIM_YEARS = 100;
const MAX_AGE = 120;

/**
 * Savings rate = (income - spending) / income, guarded so a near-zero income
 * can never overflow to a non-finite number, and clamped to a sane band.
 */
function computeSavingsRate(income: number, spending: number): number {
  if (!(income > 0)) return 0;
  const rate = (income - spending) / income;
  if (!Number.isFinite(rate)) return spending > income ? -10 : 0;
  return Math.max(-10, Math.min(1, rate));
}

export function project(inputs: CoreInputs): ProjectionResult {
  const { currentAge, annualIncome, currentSavings, returnBasis, withdrawalRate } = inputs;

  const realReturn =
    returnBasis === 'nominal'
      ? realFromNominal(inputs.returnRate, inputs.inflationRate)
      : inputs.returnRate;

  const swr = withdrawalRate;
  const targetFor = (spending: number): number => spending / swr;

  const startSpending = spendingForYear(inputs, currentAge);
  const savingsRate = computeSavingsRate(annualIncome, startSpending);

  const series: ProjectionPoint[] = [];
  let balance = currentSavings + windfallForYear(inputs, 0);

  const startTarget = targetFor(startSpending);
  series.push({
    year: 0,
    age: currentAge,
    balance,
    target: startTarget,
    spending: startSpending,
  });

  if (balance >= startTarget) {
    return {
      status: 'already-there',
      yearsToFi: 0,
      fiAge: currentAge,
      targetAtFi: startTarget,
      savingsRate,
      realReturn,
      series,
    };
  }

  let fiYear: number | null = null;

  for (let year = 1; year <= MAX_SIM_YEARS; year++) {
    const age = currentAge + year;
    const spending = spendingForYear(inputs, age);
    const annualSavings = annualIncome - spending;

    balance += windfallForYear(inputs, year);
    balance = balance * (1 + realReturn) + annualSavings;

    const target = targetFor(spending);
    series.push({ year, age, balance, target, spending });

    if (balance >= target) {
      fiYear = year;
      break;
    }
    if (age >= MAX_AGE) break;
  }

  if (fiYear === null) {
    return {
      status: 'never',
      yearsToFi: null,
      fiAge: null,
      targetAtFi: null,
      savingsRate,
      realReturn,
      series,
    };
  }

  const fiPoint = series[series.length - 1]!;
  return {
    status: 'reachable',
    yearsToFi: fiYear,
    fiAge: currentAge + fiYear,
    targetAtFi: fiPoint.target,
    savingsRate,
    realReturn,
    series,
  };
}
