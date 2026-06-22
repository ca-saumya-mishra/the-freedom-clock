/**
 * Encode / decode a scenario in the URL query string so a shared link opens
 * pre-filled, with everything computed client-side and no personal data stored.
 *
 * Security: decoding treats every parameter as untrusted. It only ever parses
 * numbers and a basis flag, returning a plain partial object. The values are
 * never written to the DOM and must still pass through clampInputs() before
 * use, so an out-of-range or hostile parameter can do nothing.
 */

import type { CoreInputs, ReturnBasis } from '../finance';

const PCT = 100;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Serialize a full scenario to a compact query string (no leading "?"). */
export function encodeInputs(inputs: CoreInputs): string {
  const p = new URLSearchParams();
  p.set('a', String(Math.round(inputs.currentAge)));
  p.set('inc', String(Math.round(inputs.annualIncome)));
  p.set('spend', String(Math.round(inputs.annualSpending)));
  p.set('sav', String(Math.round(inputs.currentSavings)));
  p.set('ret', String(round2(inputs.returnRate * PCT)));
  p.set('basis', inputs.returnBasis === 'nominal' ? 'n' : 'r');
  p.set('swr', String(round2(inputs.withdrawalRate * PCT)));
  p.set('infl', String(round2(inputs.inflationRate * PCT)));
  if (inputs.windfall) {
    p.set('wf', String(Math.round(inputs.windfall.amount)));
    p.set('wfy', String(Math.round(inputs.windfall.atYear)));
  }
  if (inputs.spendingCut) {
    p.set('cut', String(Math.round(inputs.spendingCut.newAnnualSpending)));
    p.set('cutage', String(Math.round(inputs.spendingCut.fromAge)));
  }
  return p.toString();
}

/** Parse a query string into an untrusted partial scenario (clamp before use). */
export function decodeInputs(search: string | URLSearchParams): Partial<CoreInputs> {
  const p = typeof search === 'string' ? new URLSearchParams(search) : search;
  const out: Partial<CoreInputs> = {};

  const num = (key: string): number | undefined => {
    const raw = p.get(key);
    if (raw === null || raw === '') return undefined;
    const n = Number(raw);
    return Number.isFinite(n) ? n : undefined;
  };

  const a = num('a');
  if (a !== undefined) out.currentAge = a;
  const inc = num('inc');
  if (inc !== undefined) out.annualIncome = inc;
  const spend = num('spend');
  if (spend !== undefined) out.annualSpending = spend;
  const sav = num('sav');
  if (sav !== undefined) out.currentSavings = sav;
  const ret = num('ret');
  if (ret !== undefined) out.returnRate = ret / PCT;
  const swr = num('swr');
  if (swr !== undefined) out.withdrawalRate = swr / PCT;
  const infl = num('infl');
  if (infl !== undefined) out.inflationRate = infl / PCT;

  const basis = p.get('basis');
  if (basis === 'n' || basis === 'r') {
    out.returnBasis = (basis === 'n' ? 'nominal' : 'real') satisfies ReturnBasis;
  }

  const wf = num('wf');
  if (wf !== undefined) out.windfall = { amount: wf, atYear: num('wfy') ?? 0 };

  const cut = num('cut');
  if (cut !== undefined) out.spendingCut = { newAnnualSpending: cut, fromAge: num('cutage') ?? 0 };

  return out;
}

/** Build a full shareable URL from a base ("https://site/") and a scenario. */
export function buildShareUrl(base: string, inputs: CoreInputs): string {
  const trimmed = base.endsWith('?') ? base.slice(0, -1) : base;
  const sep = trimmed.includes('?') ? '&' : '?';
  return `${trimmed}${sep}${encodeInputs(inputs)}`;
}
