# The Freedom Clock

A free, private web app that shows the age you could stop working and live off your investments -
with honest, source-cited retirement math in rupees, tuned for India. One big number, three live
sliders, and a growth chart that climbs until it crosses the line where your portfolio can fund you
forever.

Live math, no signup, no accounts, no tracking. Every calculation runs in your browser - your
numbers never leave your device.

## Why this is different

Most "FIRE" calculators quietly flatter you: they apply a flat 4% withdrawal rate to a headline
(nominal) return and ignore inflation. The Freedom Clock does the honest thing instead:

- **Real returns by default** (after inflation), with a nominal toggle that shows what inflation costs.
- **A horizon-aware safe withdrawal rate, tuned for India.** Retiring early means a longer
  retirement, which needs a lower rate. India's higher inflation makes the US 4% rule too aggressive,
  so we default to a cautious 3% (about 33x expenses) and nudge it lower for long horizons.
- **Every assumption on screen** and editable, with sources cited.
- **The math is plain, tested code** - no AI touches a single number. The test suite is the proof.

## Run it on your computer

You need [Node.js](https://nodejs.org) 24 (LTS). Then, in this folder:

```bash
npm install        # one time: download the building blocks
npm run dev        # start a local preview at http://localhost:4321
```

Open the link it prints. Edit a file and the page updates instantly.

Other commands:

```bash
npm test           # run the math test suite (this is the proof the numbers are right)
npm run build      # produce the final static site in dist/
npm run preview    # preview the built site
npm run typecheck  # check types
npm run lint       # check code style
```

## Put it on the internet (free)

The site is a folder of static files, so it hosts free. See
[build-notes/SESSION-SUMMARY.md](build-notes/SESSION-SUMMARY.md) for click-by-click steps, but in
short:

1. Create a repository on GitHub and push this folder to it.
2. On Netlify, "Add new site" -> "Import from GitHub" -> pick the repo. The build settings
   (`npm run build`, publish `dist`) are already in `netlify.toml`.
3. After you know your live address, update `site` in `astro.config.mjs` to that URL and push again,
   so the share image and links resolve correctly.

## How the math works

Your nest-egg target is `annual spending / safe withdrawal rate`. Savings are then grown one year at
a time - compounding a real return and adding what you save - until the balance reaches the target.
That crossing year is your freedom age. It all lives in `src/finance/` as pure, framework-free code.

### Verified figures (verified 2026-06-22 - recheck periodically)

India-specific (the app's defaults):

- Inflation: the RBI targets 4% (2-6% band); realized ~5-6% over the inflation-targeting era; May
  2026 CPI was 3.93%. The default uses 6%, since FIRE planners allow for higher lifestyle and
  healthcare inflation. Sources: Reserve Bank of India; MoSPI.
- Equity return: Nifty 50 long-run real return ~6% (15-20 year). The default is 5.5% real
  (equity-leaning). Sources: NSE / AMFI / long-run Nifty data.
- Safe withdrawal rate: ~3% (about 33x expenses) per Indian FIRE practice (freefincal /
  M. Pattabiraman); 2.5-3% for very long horizons. The US 4% rule is treated as too high for India.

Global studies, cited for context:

- Morningstar "The State of Retirement Income: 2025" (US 3.9% base case, 5.2% guardrails, 5.7%
  flexible); William Bengen "A Richer Retirement" 2025 (revised 4.7% worst-case floor); Early
  Retirement Now (3.0-3.5% for very long horizons).

## Where things live

```
src/finance/     The math. Pure, tested, no framework. The heart of the product.
src/islands/     The interactive UI (Preact): hero, sliders, chart, share.
src/lib/         Formatting, the shareable-URL encoder, the share-card image.
src/pages/       The page itself, plus robots.txt and llms.txt.
src/layouts/     The page shell with all the SEO/social tags.
src/styles/      The dark theme.
scripts/         The social-share image source (og.svg) and its generator.
```

## Easy things to change

- **Starting numbers** (age, income, spending, defaults): `DEFAULTS` in `src/finance/clamp.ts`.
- **The withdrawal-rate guidance**: `src/finance/withdrawal.ts`.
- **Words on the page**: `src/pages/index.astro`.
- **Colors and look**: the variables at the top of `src/styles/global.css`.
- **The share image**: edit `scripts/og.svg`, then regenerate `public/og.png` (see that script).

## A note

The Freedom Clock is for education, not financial advice. It shows a projection based on the
assumptions you choose; markets are uncertain. It does not store or transmit your numbers.
