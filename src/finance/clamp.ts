/**
 * Input sanitation. Every value that reaches the projection passes through here
 * first, so the engine can never see NaN, Infinity, or an out-of-range number,
 * and the shareable-URL parameters (untrusted input) are made safe.
 */

import type { CoreInputs, ReturnBasis } from './types';

export const LIMITS = {
  currentAge: { min: 16, max: 90 },
  annualIncome: { min: 0, max: 10_00_00_00_000 },
  annualSpending: { min: 0, max: 10_00_00_00_000 },
  currentSavings: { min: 0, max: 1_00_00_00_00_000 },
  returnRate: { min: -0.1, max: 0.25 },
  withdrawalRate: { min: 0.005, max: 0.1 },
  inflationRate: { min: 0, max: 0.25 },
  windfallAmount: { min: 0, max: 1_00_00_00_00_000 },
  windfallYear: { min: 0, max: 70 },
  spendingCutAge: { min: 16, max: 100 },
} as const;

/**
 * The defaults the app ships with, sized for an Indian audience (INR).
 * Finance figures verified against India-specific primary sources 2026-06-22.
 */
export const DEFAULTS: CoreInputs = {
  currentAge: 30,
  annualIncome: 18_00_000,
  annualSpending: 9_00_000,
  currentSavings: 12_00_000,
  returnRate: 0.055,
  returnBasis: 'real',
  withdrawalRate: 0.03,
  inflationRate: 0.06,
};

export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (value === null || value === undefined || value === '') return fallback;
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function clampBasis(value: unknown, fallback: ReturnBasis): ReturnBasis {
  return value === 'real' || value === 'nominal' ? value : fallback;
}

/**
 * Turn any partial / untrusted object into a complete, in-range CoreInputs.
 * Missing fields fall back to DEFAULTS; impossible extras are dropped.
 */
export function clampInputs(raw: Partial<CoreInputs> = {}): CoreInputs {
  const currentAge = Math.round(
    clampNumber(raw.currentAge, LIMITS.currentAge.min, LIMITS.currentAge.max, DEFAULTS.currentAge),
  );
  const annualIncome = clampNumber(
    raw.annualIncome,
    LIMITS.annualIncome.min,
    LIMITS.annualIncome.max,
    DEFAULTS.annualIncome,
  );
  const annualSpending = clampNumber(
    raw.annualSpending,
    LIMITS.annualSpending.min,
    LIMITS.annualSpending.max,
    DEFAULTS.annualSpending,
  );
  const currentSavings = clampNumber(
    raw.currentSavings,
    LIMITS.currentSavings.min,
    LIMITS.currentSavings.max,
    DEFAULTS.currentSavings,
  );
  const returnRate = clampNumber(
    raw.returnRate,
    LIMITS.returnRate.min,
    LIMITS.returnRate.max,
    DEFAULTS.returnRate,
  );
  const withdrawalRate = clampNumber(
    raw.withdrawalRate,
    LIMITS.withdrawalRate.min,
    LIMITS.withdrawalRate.max,
    DEFAULTS.withdrawalRate,
  );
  const inflationRate = clampNumber(
    raw.inflationRate,
    LIMITS.inflationRate.min,
    LIMITS.inflationRate.max,
    DEFAULTS.inflationRate,
  );
  const returnBasis = clampBasis(raw.returnBasis, DEFAULTS.returnBasis);

  const result: CoreInputs = {
    currentAge,
    annualIncome,
    annualSpending,
    currentSavings,
    returnRate,
    returnBasis,
    withdrawalRate,
    inflationRate,
  };

  if (raw.windfall) {
    const amount = clampNumber(
      raw.windfall.amount,
      LIMITS.windfallAmount.min,
      LIMITS.windfallAmount.max,
      0,
    );
    const atYear = Math.round(
      clampNumber(raw.windfall.atYear, LIMITS.windfallYear.min, LIMITS.windfallYear.max, 0),
    );
    if (amount > 0) result.windfall = { amount, atYear };
  }

  if (raw.spendingCut) {
    const fromAge = Math.round(
      clampNumber(
        raw.spendingCut.fromAge,
        LIMITS.spendingCutAge.min,
        LIMITS.spendingCutAge.max,
        currentAge,
      ),
    );
    const newAnnualSpending = clampNumber(
      raw.spendingCut.newAnnualSpending,
      LIMITS.annualSpending.min,
      annualSpending,
      annualSpending,
    );
    if (newAnnualSpending < annualSpending && fromAge >= currentAge) {
      result.spendingCut = { fromAge, newAnnualSpending };
    }
  }

  return result;
}
