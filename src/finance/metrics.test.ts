import { describe, it, expect } from 'vitest';
import { fiMultiple, progressToFi, accumulationBreakdown, coastFireAge } from './metrics';
import { project } from './project';
import type { CoreInputs } from './types';

const base: CoreInputs = {
  currentAge: 30,
  annualIncome: 50_000,
  annualSpending: 30_000,
  currentSavings: 0,
  returnRate: 0,
  returnBasis: 'real',
  withdrawalRate: 0.04,
  inflationRate: 0.03,
};

describe('metrics: FI multiple (Rule of 25)', () => {
  it('is the inverse of the withdrawal rate', () => {
    expect(fiMultiple(0.04)).toBeCloseTo(25, 10);
    expect(fiMultiple(0.039)).toBeCloseTo(25.641, 3);
    expect(fiMultiple(0)).toBe(0);
  });
});

describe('metrics: progress to freedom', () => {
  it('is current savings over the target', () => {
    const r = project({
      ...base,
      currentSavings: 250_000,
      annualSpending: 40_000,
      withdrawalRate: 0.04,
    });
    // target = 40000 / 0.04 = 1,000,000 -> 250,000 / 1,000,000 = 0.25
    expect(progressToFi(r)).toBeCloseTo(0.25, 6);
  });
});

describe('metrics: contributions vs growth', () => {
  it('with 0% return, all of the nest egg is contributions (no growth)', () => {
    const r = project(base); // 20k/yr, 0% return, reaches 760k at year 38
    const b = accumulationBreakdown(base, r);
    expect(b.contributions).toBeCloseTo(760_000, 6);
    expect(b.growth).toBeCloseTo(0, 6);
    expect(b.startingSavings).toBe(0);
    expect(b.total).toBeCloseTo(760_000, 6);
  });

  it('with a positive return, compounding adds real growth and the parts reconcile', () => {
    const inputs = { ...base, returnRate: 0.05 };
    const r = project(inputs);
    const b = accumulationBreakdown(inputs, r);
    expect(b.growth).toBeGreaterThan(0);
    expect(b.startingSavings + b.contributions + b.windfalls + b.growth).toBeCloseTo(b.total, 4);
  });
});

describe('metrics: Coast FIRE', () => {
  it('flags already-coasting when current savings will grow into the target alone', () => {
    // target = 1,000,000; coast number at 30 = 1,000,000 / 1.05^35 ~ 181,290
    const inputs: CoreInputs = {
      ...base,
      currentSavings: 200_000,
      annualSpending: 40_000,
      withdrawalRate: 0.04,
      returnRate: 0.05,
    };
    const r = project(inputs);
    const coast = coastFireAge(inputs, r, 65);
    expect(coast.status).toBe('already');
    expect(coast.age).toBe(30);
  });

  it('with no growth, coasting is only possible once you are fully there', () => {
    // save 50k/yr so FI lands at 45 (before retireAge 65)
    const inputs = { ...base, returnRate: 0, annualIncome: 80_000 };
    const r = project(inputs);
    const coast = coastFireAge(inputs, r, 65);
    // r = 0 -> coast number equals the full target, so coast age equals FI age
    expect(r.fiAge).toBe(45);
    expect(coast.age).toBe(r.fiAge);
  });

  it('returns never when full FI only arrives after the retirement age', () => {
    // base saver reaches FI at 68, past retireAge 65, so coasting-by-65 is impossible
    const r = project(base);
    expect(coastFireAge(base, r, 65).status).toBe('never');
  });

  it('arrives no later than full FI when returns are positive', () => {
    const inputs = { ...base, returnRate: 0.05, annualSpending: 35_000 };
    const r = project(inputs);
    const coast = coastFireAge(inputs, r, 65);
    if (coast.age !== null && r.fiAge !== null) {
      expect(coast.age).toBeLessThanOrEqual(r.fiAge);
    }
  });
});
