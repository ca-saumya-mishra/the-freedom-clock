import { describe, it, expect } from 'vitest';
import { actionPlan } from './plan';
import { project } from './project';
import { clampInputs } from './clamp';
import type { CoreInputs } from './types';

const base: CoreInputs = {
  currentAge: 30,
  annualIncome: 18_00_000,
  annualSpending: 9_00_000,
  currentSavings: 12_00_000,
  returnRate: 0.055,
  returnBasis: 'real',
  withdrawalRate: 0.03,
  inflationRate: 0.06,
};

function yearsOf(i: CoreInputs): number {
  const r = project(i);
  return r.status === 'never' ? Number.POSITIVE_INFINITY : (r.yearsToFi ?? 0);
}

const currentYears = yearsOf(base);

describe('plan: current state', () => {
  it('reports the current years-to-FI and target age', () => {
    const p = actionPlan(base, 15);
    expect(p.currentYears).toBe(currentYears);
    expect(p.targetAge).toBe(30 + 15);
  });

  it('is on track when the target is no sooner than the current plan', () => {
    expect(actionPlan(base, currentYears + 5).onTrack).toBe(true);
    expect(actionPlan(base, Math.max(1, currentYears - 5)).onTrack).toBe(false);
  });
});

describe('plan: invest lever (closed-form annuity)', () => {
  it('the required monthly contribution actually grows to the freedom number in time', () => {
    const n = 15;
    const p = actionPlan(base, n);
    const r = 0.055;
    const target = base.annualSpending / base.withdrawalRate; // 3,00,00,000
    const g = Math.pow(1 + r, n);
    const fv = base.currentSavings * g + p.invest.required * 12 * ((g - 1) / r);
    expect(fv).toBeCloseTo(target, -3); // within a few thousand rupees
  });

  it('asks for more than the current monthly investment when pulling FI forward', () => {
    const p = actionPlan(base, Math.max(1, currentYears - 5));
    expect(p.invest.required).toBeGreaterThan(p.invest.current);
  });
});

describe('plan: spend lever', () => {
  it('the suggested max spending reaches FI within the target', () => {
    const n = Math.max(1, currentYears - 4);
    const p = actionPlan(base, n);
    expect(yearsOf(clampInputs({ ...base, annualSpending: p.spend.required }))).toBeLessThanOrEqual(
      n,
    );
    // pulling FI forward requires spending less than today
    expect(p.spend.required).toBeLessThan(base.annualSpending);
  });
});

describe('plan: return lever', () => {
  it('the required return reaches FI within the target and is not below today', () => {
    const n = Math.max(1, currentYears - 4);
    const p = actionPlan(base, n);
    expect(p.ret.required).toBeGreaterThanOrEqual(base.returnRate);
    if (p.ret.achievable) {
      expect(
        yearsOf(clampInputs({ ...base, returnRate: p.ret.required, returnBasis: 'real' })),
      ).toBeLessThanOrEqual(n);
    }
  });
});

describe('plan: edge cases', () => {
  it('with zero spending the freedom number is zero, so any target is already met', () => {
    const p = actionPlan({ ...base, annualSpending: 0 }, 10);
    expect(p.currentYears).toBe(0);
    expect(p.onTrack).toBe(true);
    expect(p.invest.required).toBe(0);
  });

  it('never returns NaN or Infinity in the levers', () => {
    const p = actionPlan(base, 12);
    for (const lever of [p.invest, p.spend, p.ret]) {
      expect(Number.isFinite(lever.required)).toBe(true);
      expect(Number.isFinite(lever.current)).toBe(true);
    }
  });
});
