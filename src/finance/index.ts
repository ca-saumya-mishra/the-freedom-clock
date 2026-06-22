/**
 * The Freedom Clock finance core - pure, deterministic, framework-agnostic.
 * No language model ever touches this arithmetic; the test suite is its proof.
 */

export type {
  CoreInputs,
  ProjectionPoint,
  ProjectionResult,
  ProjectionStatus,
  ReturnBasis,
  Windfall,
  SpendingCut,
} from './types';

export { DEFAULTS, LIMITS, clampInputs, clampNumber } from './clamp';
export { realFromNominal, nominalFromReal, inflateToNominal } from './inflation';
export {
  SWR_ANCHORS,
  LONG_HORIZON_RATE,
  DEFAULT_LIFE_EXPECTANCY,
  suggestedWithdrawalRate,
} from './withdrawal';
export { spendingForYear, windfallForYear } from './extras';
export { project } from './project';
export {
  fiMultiple,
  progressToFi,
  accumulationBreakdown,
  coastFireAge,
  type AccumulationBreakdown,
  type CoastFire,
} from './metrics';
export { actionPlan, type ActionPlan, type Lever } from './plan';

import type { CoreInputs, ProjectionResult } from './types';
import { clampInputs } from './clamp';
import { project } from './project';

/**
 * Clamp any (possibly untrusted / partial) inputs and project. This is the
 * single safe entry point the UI uses; it can never return NaN or Infinity.
 */
export function computeFreedom(raw: Partial<CoreInputs>): ProjectionResult {
  return project(clampInputs(raw));
}
