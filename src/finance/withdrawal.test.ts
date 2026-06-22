import { describe, it, expect } from 'vitest';
import {
  suggestedWithdrawalRate,
  SWR_ANCHORS,
  LONG_HORIZON_RATE,
  DEFAULT_LIFE_EXPECTANCY,
} from './withdrawal';

describe('withdrawal: India anchors', () => {
  it('holds the India-tuned anchor values', () => {
    expect(SWR_ANCHORS.fireLong).toBe(0.025);
    expect(SWR_ANCHORS.fireDefault).toBe(0.03);
    expect(SWR_ANCHORS.standard).toBe(0.035);
    expect(SWR_ANCHORS.usRule).toBe(0.04);
    expect(LONG_HORIZON_RATE).toBe(0.0275);
    expect(DEFAULT_LIFE_EXPECTANCY).toBe(90);
  });
});

describe('withdrawal: horizon-aware suggestion (India)', () => {
  it('uses the standard rate (3.5%) for a 25-year horizon or shorter', () => {
    expect(suggestedWithdrawalRate(65)).toBe(SWR_ANCHORS.standard); // horizon 25
    expect(suggestedWithdrawalRate(70)).toBe(SWR_ANCHORS.standard); // horizon 20
  });

  it('uses the long-horizon rate (2.75%) for a 50-year horizon or longer', () => {
    expect(suggestedWithdrawalRate(40)).toBe(LONG_HORIZON_RATE); // horizon 50
    expect(suggestedWithdrawalRate(35)).toBe(LONG_HORIZON_RATE); // horizon 55
  });

  it('interpolates between 25 and 50 year horizons', () => {
    // fiAge 50 -> horizon 40 -> t = 0.6 -> 0.035 + 0.6*(0.0275-0.035) = 0.0305
    expect(suggestedWithdrawalRate(50)).toBeCloseTo(0.0305, 10);
  });

  it('is monotonic: a younger FI age (longer horizon) never suggests a higher rate', () => {
    let prev = suggestedWithdrawalRate(20);
    for (let fiAge = 21; fiAge <= 90; fiAge++) {
      const rate = suggestedWithdrawalRate(fiAge);
      expect(rate).toBeGreaterThanOrEqual(prev);
      prev = rate;
    }
  });

  it('stays within the conservative India band [2.75%, 3.5%]', () => {
    for (let fiAge = 20; fiAge <= 90; fiAge++) {
      const rate = suggestedWithdrawalRate(fiAge);
      expect(rate).toBeGreaterThanOrEqual(LONG_HORIZON_RATE);
      expect(rate).toBeLessThanOrEqual(SWR_ANCHORS.standard);
    }
  });

  it('respects a custom life expectancy', () => {
    expect(suggestedWithdrawalRate(45, 95)).toBe(LONG_HORIZON_RATE); // horizon 50
  });
});
