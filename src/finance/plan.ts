/**
 * The reverse solver: "I want to be free in N years - what must change?"
 *
 * Given a target number of years, it solves each independent lever that would
 * land freedom on time:
 *   - invest: the monthly contribution required (closed-form annuity),
 *   - spend:  the highest annual spending still compatible with the target,
 *   - ret:    the real return required.
 *
 * Each lever is solved holding the others at their current values, so the user
 * sees three honest, single-variable choices - the way a planner lays them out.
 */

import type { CoreInputs } from './types';
import { project } from './project';
import { clampInputs, LIMITS } from './clamp';
import { realFromNominal } from './inflation';
import { spendingForYear } from './extras';

function realReturnOf(i: CoreInputs): number {
  return i.returnBasis === 'nominal'
    ? realFromNominal(i.returnRate, i.inflationRate)
    : i.returnRate;
}

function yearsToReach(i: CoreInputs): number {
  const r = project(i);
  return r.status === 'never' ? Number.POSITIVE_INFINITY : (r.yearsToFi ?? 0);
}

export interface Lever {
  /** The value this lever must take to hit the target (per-month for invest). */
  required: number;
  /** The value it has today. */
  current: number;
  /** Whether the lever can reach the target within sane limits. */
  achievable: boolean;
}

export interface ActionPlan {
  targetYears: number;
  targetAge: number;
  /** Years to FI on the current plan (null if never). */
  currentYears: number | null;
  /** True when the current plan already reaches FI by the target. */
  onTrack: boolean;
  invest: Lever; // required monthly contribution
  spend: Lever; // highest annual spending still on time
  ret: Lever; // required real return (decimal)
}

export function actionPlan(raw: Partial<CoreInputs>, targetYears: number): ActionPlan {
  const inputs = clampInputs(raw);
  const n = Math.max(1, Math.round(targetYears));
  const r = realReturnOf(inputs);
  const target = spendingForYear(inputs, inputs.currentAge) / inputs.withdrawalRate;
  const s0 = inputs.currentSavings;

  const cur = project(inputs);
  const currentYears = cur.status === 'never' ? null : (cur.yearsToFi ?? 0);
  const onTrack = currentYears !== null && currentYears <= n;

  // Lever 1: required annual contribution, closed-form ordinary annuity that
  // matches the projection recurrence balance = balance*(1+r) + contribution.
  const g = Math.pow(1 + r, n);
  let reqAnnual: number;
  if (Math.abs(r) < 1e-9) reqAnnual = (target - s0) / n;
  else reqAnnual = (target - s0 * g) / ((g - 1) / r);
  reqAnnual = Number.isFinite(reqAnnual) ? Math.max(0, reqAnnual) : 0;
  const invest: Lever = {
    required: reqAnnual / 12,
    current: Math.max(0, (inputs.annualIncome - inputs.annualSpending) / 12),
    achievable: reqAnnual <= inputs.annualIncome,
  };

  return {
    targetYears: n,
    targetAge: inputs.currentAge + n,
    currentYears,
    onTrack,
    invest,
    spend: solveSpending(inputs, n),
    ret: solveReturn(inputs, n, r),
  };
}

// Years-to-FI rises with spending, so binary-search the highest spending that
// still reaches the target in time.
function solveSpending(inputs: CoreInputs, n: number): Lever {
  const income = inputs.annualIncome;
  const current = inputs.annualSpending;
  if (yearsToReach(clampInputs({ ...inputs, annualSpending: income })) <= n) {
    return { required: income, current, achievable: true };
  }
  let lo = 0;
  let hi = income;
  for (let i = 0; i < 44; i++) {
    const mid = (lo + hi) / 2;
    if (yearsToReach(clampInputs({ ...inputs, annualSpending: mid })) <= n) lo = mid;
    else hi = mid;
  }
  return { required: lo, current, achievable: true };
}

// Years-to-FI falls as the real return rises, so binary-search the lowest return
// that reaches the target in time (capped at the engine's sane maximum).
function solveReturn(inputs: CoreInputs, n: number, currentR: number): Lever {
  const at = (rr: number) => clampInputs({ ...inputs, returnRate: rr, returnBasis: 'real' });
  if (yearsToReach(at(currentR)) <= n)
    return { required: currentR, current: currentR, achievable: true };

  const cap = LIMITS.returnRate.max;
  if (yearsToReach(at(cap)) > n) return { required: cap, current: currentR, achievable: false };

  let lo = currentR;
  let hi: number = cap;
  for (let i = 0; i < 44; i++) {
    const mid = (lo + hi) / 2;
    if (yearsToReach(at(mid)) <= n) hi = mid;
    else lo = mid;
  }
  return { required: hi, current: currentR, achievable: true };
}
