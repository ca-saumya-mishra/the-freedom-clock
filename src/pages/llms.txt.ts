import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) => {
  const url = (site ?? new URL('https://thefreedomclock.netlify.app')).href;
  const body = `# The Freedom Clock

> A free, private web app that estimates the age a person could become financially
> independent and live off their investments, using honest, source-cited retirement math.

The Freedom Clock computes a financial-independence (FIRE) age from income, spending,
current savings, an assumed real investment return, and a safe withdrawal rate. It
defaults to after-inflation (real) returns and a horizon-aware safe withdrawal rate
(anchored to Morningstar's 2026 base case of 3.9%, lowered toward 3.0-3.5% for long
early-retirement horizons), and shows every assumption on screen with sources.

- Site: ${url}
- Cost: free, no signup, no accounts
- Privacy: all computation is client-side; financial inputs never leave the browser
- Method: target = annual spending / safe withdrawal rate; savings are compounded with a
  real return each year until the balance reaches the target
- Not financial advice; educational only

## Verified sources (verified 2026-06-22)
- Morningstar, "The State of Retirement Income: 2025" - 3.9% base case; 5.2% guardrails; 5.7% flexible
- William Bengen, "A Richer Retirement", 2025 - 4.7% revised worst-case safe withdrawal rate
- Early Retirement Now, Safe Withdrawal Rate Series - 3.0-3.5% for 40-50+ year horizons
- U.S. Bureau of Labor Statistics; U.S. Federal Reserve - inflation figures (2% target; ~2.5% recent 20-yr)
- AQR 2026 Capital Market Assumptions; UBS Global Investment Returns Yearbook 2026 - return assumptions
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
