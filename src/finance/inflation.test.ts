import { describe, it, expect } from 'vitest';
import { realFromNominal, nominalFromReal, inflateToNominal } from './inflation';

describe('inflation: Fisher conversions', () => {
  it('nominalFromReal is exact', () => {
    // (1 + 0.04) * (1 + 0.03) - 1 = 0.0712
    expect(nominalFromReal(0.04, 0.03)).toBeCloseTo(0.0712, 12);
  });

  it('realFromNominal is exact (not the subtraction approximation)', () => {
    // (1.07 / 1.03) - 1 = 0.0388349...  (the approximation 0.07 - 0.03 = 0.04 is wrong)
    expect(realFromNominal(0.07, 0.03)).toBeCloseTo(0.03883495, 8);
    expect(realFromNominal(0.07, 0.03)).not.toBeCloseTo(0.04, 3);
  });

  it('with zero inflation, real equals nominal', () => {
    expect(realFromNominal(0.05, 0)).toBeCloseTo(0.05, 12);
    expect(nominalFromReal(0.05, 0)).toBeCloseTo(0.05, 12);
  });

  it('real and nominal conversions round-trip', () => {
    for (const nominal of [-0.02, 0, 0.03, 0.07, 0.15]) {
      const inflation = 0.025;
      expect(nominalFromReal(realFromNominal(nominal, inflation), inflation)).toBeCloseTo(
        nominal,
        12,
      );
    }
  });

  it('inflateToNominal grows a present amount by compound inflation', () => {
    // 1000 * 1.03^24
    expect(inflateToNominal(1000, 0.03, 24)).toBeCloseTo(1000 * Math.pow(1.03, 24), 6);
    expect(inflateToNominal(1000, 0.03, 0)).toBe(1000);
  });
});
