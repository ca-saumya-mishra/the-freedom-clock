/**
 * Core data shapes for The Freedom Clock finance engine.
 *
 * The whole engine runs in REAL (today's-dollars) terms: income, spending and
 * savings are all in today's money, and growth uses a real (after-inflation)
 * return. This keeps the FI target and the projected balances directly
 * comparable, and is why the default result is honest rather than flattering.
 */

export type ReturnBasis = 'real' | 'nominal';

export interface Windfall {
  /** One-off amount added to the portfolio, in today's dollars. */
  amount: number;
  /** Whole number of years from now when it lands (0 = today). */
  atYear: number;
}

export interface SpendingCut {
  /** Lower annual spending (today's dollars) that begins at `fromAge`. */
  newAnnualSpending: number;
  /** Age at which the lower spending begins. */
  fromAge: number;
}

export interface CoreInputs {
  currentAge: number;
  /** Gross annual income, today's dollars. */
  annualIncome: number;
  /** Annual spending, today's dollars. */
  annualSpending: number;
  /** Money already invested, today's dollars. */
  currentSavings: number;
  /** Assumed annual investment return, as a decimal (0.04 = 4%). */
  returnRate: number;
  /** Whether `returnRate` is a real or a nominal figure. */
  returnBasis: ReturnBasis;
  /** Safe withdrawal rate, as a decimal (0.039 = 3.9%). */
  withdrawalRate: number;
  /** Assumed long-run inflation, as a decimal (0.03 = 3%). */
  inflationRate: number;
  windfall?: Windfall;
  spendingCut?: SpendingCut;
}

export interface ProjectionPoint {
  /** Whole years from now (0 = today). */
  year: number;
  age: number;
  /** End-of-year portfolio balance, today's dollars. */
  balance: number;
  /** FI target that applies in that year, today's dollars. */
  target: number;
  /** Annual spending that applies in that year, today's dollars. */
  spending: number;
}

export type ProjectionStatus = 'reachable' | 'already-there' | 'never';

export interface ProjectionResult {
  status: ProjectionStatus;
  /** Years until FI, or null when it is never reached within a lifetime. */
  yearsToFi: number | null;
  /** Age at FI, or null when never reached. */
  fiAge: number | null;
  /** Portfolio needed at FI, today's dollars, or null when never reached. */
  targetAtFi: number | null;
  /** (income - spending) / income at the starting spending level. */
  savingsRate: number;
  /** The real return actually used for compounding (after any conversion). */
  realReturn: number;
  /** Year-by-year balances, used to draw the growth chart. */
  series: ProjectionPoint[];
}
