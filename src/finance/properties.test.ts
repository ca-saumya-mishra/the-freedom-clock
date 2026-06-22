import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { project } from './project';
import { clampInputs } from './clamp';
import type { CoreInputs, ProjectionResult } from './types';

/**
 * The economic laws that must always hold. These are the property-style checks
 * the brief demands: a better input can never make freedom arrive later.
 */

// Comparable "time to freedom": never == Infinity, already there == 0.
function effectiveYears(r: ProjectionResult): number {
  if (r.status === 'never') return Number.POSITIVE_INFINITY;
  return r.yearsToFi ?? 0;
}

const rawInputArb = fc.record({
  currentAge: fc.integer({ min: 16, max: 90 }),
  annualIncome: fc.double({ min: 0, max: 1_000_000, noNaN: true, noDefaultInfinity: true }),
  annualSpending: fc.double({ min: 0, max: 1_000_000, noNaN: true, noDefaultInfinity: true }),
  currentSavings: fc.double({ min: 0, max: 5_000_000, noNaN: true, noDefaultInfinity: true }),
  returnRate: fc.double({ min: -0.1, max: 0.2, noNaN: true, noDefaultInfinity: true }),
  returnBasis: fc.constantFrom('real', 'nominal'),
  withdrawalRate: fc.double({ min: 0.005, max: 0.1, noNaN: true, noDefaultInfinity: true }),
  inflationRate: fc.double({ min: 0, max: 0.2, noNaN: true, noDefaultInfinity: true }),
});

const inputArb: fc.Arbitrary<CoreInputs> = rawInputArb.map((raw) =>
  clampInputs(raw as Partial<CoreInputs>),
);

describe('property: outputs are always finite and well-formed', () => {
  it('never yields NaN/Infinity and keeps fiAge within a lifetime', () => {
    fc.assert(
      fc.property(inputArb, (input) => {
        const r = project(input);
        expect(Number.isFinite(r.savingsRate)).toBe(true);
        expect(Number.isFinite(r.realReturn)).toBe(true);
        if (r.fiAge !== null) {
          expect(r.fiAge).toBeGreaterThanOrEqual(input.currentAge);
          expect(r.fiAge).toBeLessThanOrEqual(120);
        }
        if (r.yearsToFi !== null) expect(r.yearsToFi).toBeGreaterThanOrEqual(0);
        for (const p of r.series) {
          expect(Number.isFinite(p.balance)).toBe(true);
          expect(Number.isFinite(p.target)).toBe(true);
          expect(Number.isFinite(p.spending)).toBe(true);
        }
      }),
      { numRuns: 500 },
    );
  });
});

describe('property: a higher real return never pushes FI later', () => {
  it('holds across random scenarios', () => {
    fc.assert(
      fc.property(
        inputArb,
        fc.double({ min: 0, max: 0.1, noNaN: true, noDefaultInfinity: true }),
        (input, bump) => {
          const better = clampInputs({
            ...input,
            returnBasis: 'real',
            returnRate: input.returnRate,
          });
          const betterUp = clampInputs({
            ...better,
            returnRate: Math.min(0.2, better.returnRate + bump),
          });
          expect(effectiveYears(project(betterUp))).toBeLessThanOrEqual(
            effectiveYears(project(better)),
          );
        },
      ),
      { numRuns: 500 },
    );
  });
});

describe('property: a higher savings rate never pushes FI later', () => {
  it('less spending (more saved) reaches freedom at least as soon', () => {
    fc.assert(
      fc.property(
        inputArb,
        fc.double({ min: 0, max: 1, noNaN: true, noDefaultInfinity: true }),
        (input, cutFraction) => {
          const less = clampInputs({
            ...input,
            annualSpending: input.annualSpending * (1 - cutFraction),
          });
          expect(effectiveYears(project(less))).toBeLessThanOrEqual(effectiveYears(project(input)));
        },
      ),
      { numRuns: 500 },
    );
  });
});

describe('property: a higher withdrawal rate never raises the target', () => {
  it('target is monotonic decreasing in the withdrawal rate', () => {
    fc.assert(
      fc.property(
        inputArb,
        fc.double({ min: 0.005, max: 0.1, noNaN: true, noDefaultInfinity: true }),
        (input, otherSwr) => {
          const a = clampInputs({
            ...input,
            withdrawalRate: Math.min(input.withdrawalRate, otherSwr),
          });
          const b = clampInputs({
            ...input,
            withdrawalRate: Math.max(input.withdrawalRate, otherSwr),
          });
          // b has the higher (or equal) withdrawal rate -> lower (or equal) target
          expect(project(b).series[0]!.target).toBeLessThanOrEqual(project(a).series[0]!.target);
        },
      ),
      { numRuns: 300 },
    );
  });
});

describe('property: a windfall never pushes FI later', () => {
  it('adding money can only help', () => {
    fc.assert(
      fc.property(
        inputArb,
        fc.double({ min: 1, max: 2_000_000, noNaN: true, noDefaultInfinity: true }),
        fc.integer({ min: 0, max: 40 }),
        (input, amount, atYear) => {
          const withWindfall = clampInputs({ ...input, windfall: { amount, atYear } });
          expect(effectiveYears(project(withWindfall))).toBeLessThanOrEqual(
            effectiveYears(project(input)),
          );
        },
      ),
      { numRuns: 500 },
    );
  });
});
