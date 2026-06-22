import { describe, it, expect } from 'vitest';
import { project } from './project';
import { computeFreedom } from './index';
import { realFromNominal } from './inflation';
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

describe('project: the nest-egg target', () => {
  it('target = annual spending / safe withdrawal rate', () => {
    const r = project({ ...base, annualSpending: 40_000, withdrawalRate: 0.039 });
    // 40000 / 0.039 = 1,025,641.03
    expect(r.series[0]!.target).toBeCloseTo(40_000 / 0.039, 6);
    expect(r.series[0]!.target).toBeCloseTo(1_025_641.03, 2);
  });

  it('a higher withdrawal rate never raises the target', () => {
    const low = project({ ...base, withdrawalRate: 0.03 }).series[0]!.target;
    const high = project({ ...base, withdrawalRate: 0.05 }).series[0]!.target;
    expect(high).toBeLessThan(low);
  });
});

describe('project: hand-worked accumulation', () => {
  it('reaches FI on the exact year (0% real return, hand-computed)', () => {
    // savings 20,000/yr, 0% return, target 30,000 / 0.04 = 750,000.
    // balance after n years = 20,000 * n. Need 20,000 n >= 750,000 -> n = 38.
    const r = project(base);
    expect(r.status).toBe('reachable');
    expect(r.yearsToFi).toBe(38);
    expect(r.fiAge).toBe(68);
    expect(r.targetAtFi).toBeCloseTo(750_000, 6);
    expect(r.series.at(-1)!.balance).toBeCloseTo(760_000, 6);
    expect(r.savingsRate).toBeCloseTo(0.4, 12);
  });

  it('savings rate is the dominant lever: less spending pulls FI in sharply', () => {
    const slow = project({ ...base, annualSpending: 35_000 }); // saves 15k, bigger target
    const fast = project({ ...base, annualSpending: 20_000 }); // saves 30k, smaller target
    expect(slow.status).toBe('reachable');
    expect(fast.status).toBe('reachable');
    expect(fast.yearsToFi!).toBeLessThan(slow.yearsToFi!);
  });
});

describe('project: edge cases', () => {
  it('already there today celebrates and returns zero years', () => {
    const r = project({ ...base, currentSavings: 1_200_000, annualSpending: 40_000 });
    // target = 40000 / 0.04 = 1,000,000 < 1,200,000
    expect(r.status).toBe('already-there');
    expect(r.yearsToFi).toBe(0);
    expect(r.fiAge).toBe(30);
    expect(r.targetAtFi).toBeCloseTo(1_000_000, 6);
  });

  it('spending above income never closes the gap (no infinite loop, no NaN)', () => {
    const r = project({
      ...base,
      annualIncome: 40_000,
      annualSpending: 50_000,
      currentSavings: 100_000,
    });
    expect(r.status).toBe('never');
    expect(r.yearsToFi).toBeNull();
    expect(r.fiAge).toBeNull();
    expect(r.savingsRate).toBeCloseTo(-0.25, 12);
    // trajectory is downward
    expect(r.series.at(-1)!.balance).toBeLessThan(r.series[0]!.balance);
    for (const p of r.series) expect(Number.isFinite(p.balance)).toBe(true);
  });

  it('a zero savings rate with no growth never reaches FI', () => {
    const r = project({
      ...base,
      annualIncome: 50_000,
      annualSpending: 50_000,
      currentSavings: 100_000,
      returnRate: 0,
    });
    expect(r.status).toBe('never');
    expect(r.savingsRate).toBe(0);
  });
});

describe('project: real vs nominal', () => {
  it('converts a nominal return to real before compounding', () => {
    const nominal = project({
      ...base,
      returnRate: 0.07,
      returnBasis: 'nominal',
      inflationRate: 0.03,
    });
    expect(nominal.realReturn).toBeCloseTo(realFromNominal(0.07, 0.03), 12);
    // and a real 7% grows strictly faster than a nominal 7% at 3% inflation
    const real = project({ ...base, returnRate: 0.07, returnBasis: 'real' });
    expect(real.realReturn).toBeGreaterThan(nominal.realReturn);
  });
});

describe('project: extras', () => {
  it('a windfall never pushes FI later, and a meaningful one pulls it in', () => {
    const without = project({ ...base });
    const withWindfall = project({ ...base, windfall: { amount: 300_000, atYear: 5 } });
    expect(withWindfall.yearsToFi!).toBeLessThanOrEqual(without.yearsToFi!);
    expect(withWindfall.yearsToFi!).toBeLessThan(without.yearsToFi!);
  });

  it('a windfall today can make someone already FI', () => {
    const r = project({
      ...base,
      currentSavings: 900_000,
      annualSpending: 40_000,
      windfall: { amount: 200_000, atYear: 0 },
    });
    expect(r.status).toBe('already-there');
  });

  it('a planned spending cut after FI does not change a sooner FI date', () => {
    const noCut = project(base);
    const withCut = project({ ...base, spendingCut: { newAnnualSpending: 20_000, fromAge: 90 } });
    // the cut is far beyond the FI age, so it cannot move the date
    expect(withCut.yearsToFi).toBe(noCut.yearsToFi);
  });

  it('a planned spending cut before FI pulls the date in', () => {
    // slow saver (with growth so FI is reachable) so FI lands after the cut age
    const slow: CoreInputs = { ...base, annualSpending: 45_000, returnRate: 0.05 };
    const noCut = project(slow);
    const withCut = project({ ...slow, spendingCut: { newAnnualSpending: 25_000, fromAge: 45 } });
    expect(noCut.status).toBe('reachable');
    expect(withCut.yearsToFi!).toBeLessThan(noCut.yearsToFi!);
  });
});

describe('computeFreedom: safe entry point', () => {
  it('never returns NaN or Infinity, even for garbage input', () => {
    const r = computeFreedom({
      currentAge: Number.NaN,
      annualIncome: Infinity,
      annualSpending: -Infinity,
      returnRate: Number.NaN,
      withdrawalRate: 0,
    });
    expect(['reachable', 'already-there', 'never']).toContain(r.status);
    expect(Number.isFinite(r.savingsRate)).toBe(true);
    expect(Number.isFinite(r.realReturn)).toBe(true);
    for (const p of r.series) {
      expect(Number.isFinite(p.balance)).toBe(true);
      expect(Number.isFinite(p.target)).toBe(true);
    }
  });

  it('produces a sensible FI age for the shipped defaults', () => {
    const r = computeFreedom({});
    expect(r.status).toBe('reachable');
    expect(r.fiAge!).toBeGreaterThan(30);
    expect(r.fiAge!).toBeLessThan(70);
  });
});
