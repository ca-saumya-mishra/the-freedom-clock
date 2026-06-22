import { describe, it, expect } from 'vitest';
import { clampNumber, clampInputs, LIMITS, DEFAULTS } from './clamp';

describe('clampNumber', () => {
  it('returns the value when in range', () => {
    expect(clampNumber(5, 0, 10, 99)).toBe(5);
  });
  it('clamps above and below the range', () => {
    expect(clampNumber(15, 0, 10, 99)).toBe(10);
    expect(clampNumber(-5, 0, 10, 99)).toBe(0);
  });
  it('falls back on NaN, Infinity and non-numbers (never propagates them)', () => {
    expect(clampNumber(NaN, 0, 10, 7)).toBe(7);
    expect(clampNumber(Infinity, 0, 10, 7)).toBe(7);
    expect(clampNumber(-Infinity, 0, 10, 7)).toBe(7);
    expect(clampNumber('not a number', 0, 10, 7)).toBe(7);
    expect(clampNumber(undefined, 0, 10, 7)).toBe(7);
    expect(clampNumber(null, 0, 10, 7)).toBe(7);
  });
  it('coerces numeric strings', () => {
    expect(clampNumber('5', 0, 10, 99)).toBe(5);
  });
});

describe('clampInputs', () => {
  it('returns the defaults for an empty object', () => {
    expect(clampInputs({})).toEqual(DEFAULTS);
  });

  it('clamps out-of-range numbers to the limits', () => {
    const out = clampInputs({ returnRate: 999, withdrawalRate: -1, currentAge: 5 });
    expect(out.returnRate).toBe(LIMITS.returnRate.max);
    expect(out.withdrawalRate).toBe(LIMITS.withdrawalRate.min);
    expect(out.currentAge).toBe(LIMITS.currentAge.min);
  });

  it('rounds the age to a whole number', () => {
    expect(clampInputs({ currentAge: 30.7 }).currentAge).toBe(31);
  });

  it('defaults an invalid return basis to real', () => {
    expect(clampInputs({ returnBasis: 'banana' as never }).returnBasis).toBe('real');
  });

  it('keeps a valid windfall and drops a zero-amount one', () => {
    expect(clampInputs({ windfall: { amount: 100_000, atYear: 5 } }).windfall).toEqual({
      amount: 100_000,
      atYear: 5,
    });
    expect(clampInputs({ windfall: { amount: 0, atYear: 5 } }).windfall).toBeUndefined();
  });

  it('keeps a real spending cut and drops a non-cut', () => {
    const cut = clampInputs({
      annualSpending: 55_000,
      spendingCut: { newAnnualSpending: 40_000, fromAge: 60 },
    }).spendingCut;
    expect(cut).toEqual({ newAnnualSpending: 40_000, fromAge: 60 });

    // newAnnualSpending >= base is not a cut -> dropped
    expect(
      clampInputs({
        annualSpending: 55_000,
        spendingCut: { newAnnualSpending: 60_000, fromAge: 60 },
      }).spendingCut,
    ).toBeUndefined();
  });

  it('drops a spending cut scheduled before the current age', () => {
    expect(
      clampInputs({
        currentAge: 40,
        annualSpending: 55_000,
        spendingCut: { newAnnualSpending: 40_000, fromAge: 30 },
      }).spendingCut,
    ).toBeUndefined();
  });
});
