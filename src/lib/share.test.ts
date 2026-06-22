import { describe, it, expect } from 'vitest';
import { encodeInputs, decodeInputs, buildShareUrl } from './share';
import { clampInputs, DEFAULTS, LIMITS } from '../finance';
import type { CoreInputs } from '../finance';

describe('share: round-trip', () => {
  it('encodes then decodes back to the same scenario', () => {
    const scenario: CoreInputs = {
      currentAge: 34,
      annualIncome: 120_000,
      annualSpending: 48_000,
      currentSavings: 75_000,
      returnRate: 0.05,
      returnBasis: 'real',
      withdrawalRate: 0.035,
      inflationRate: 0.025,
    };
    const roundTripped = clampInputs(decodeInputs(encodeInputs(scenario)));
    expect(roundTripped).toEqual(scenario);
  });

  it('round-trips the optional windfall and spending cut', () => {
    const scenario: CoreInputs = {
      ...DEFAULTS,
      windfall: { amount: 250_000, atYear: 8 },
      spendingCut: { newAnnualSpending: 40_000, fromAge: 60 },
    };
    const roundTripped = clampInputs(decodeInputs(encodeInputs(scenario)));
    expect(roundTripped.windfall).toEqual(scenario.windfall);
    expect(roundTripped.spendingCut).toEqual(scenario.spendingCut);
  });

  it('preserves the nominal basis', () => {
    const scenario: CoreInputs = { ...DEFAULTS, returnBasis: 'nominal' };
    expect(clampInputs(decodeInputs(encodeInputs(scenario))).returnBasis).toBe('nominal');
  });
});

describe('share: untrusted input is made safe', () => {
  it('clamps hostile / garbage query parameters into range', () => {
    const hostile = 'a=abc&inc=-999999999&spend=<script>&ret=9999&basis=xss&swr=0&infl=-5';
    const safe = clampInputs(decodeInputs(hostile));
    expect(Number.isFinite(safe.annualIncome)).toBe(true);
    expect(safe.annualIncome).toBeGreaterThanOrEqual(0);
    expect(safe.withdrawalRate).toBeGreaterThanOrEqual(0.005);
    expect(safe.returnRate).toBeLessThanOrEqual(LIMITS.returnRate.max);
    expect(safe.inflationRate).toBeGreaterThanOrEqual(0);
    // unparseable fields fall back to the defaults
    expect(safe.currentAge).toBe(DEFAULTS.currentAge);
    expect(safe.returnBasis).toBe('real');
  });

  it('ignores missing parameters and uses defaults', () => {
    expect(clampInputs(decodeInputs(''))).toEqual(DEFAULTS);
  });
});

describe('share: URL building', () => {
  it('appends the query to a base URL', () => {
    const url = buildShareUrl('https://thefreedomclock.example/', DEFAULTS);
    expect(url.startsWith('https://thefreedomclock.example/?')).toBe(true);
    expect(url).toContain('a=30');
  });
});
