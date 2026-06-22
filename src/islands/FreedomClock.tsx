import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  project,
  clampInputs,
  DEFAULTS,
  suggestedWithdrawalRate,
  DEFAULT_LIFE_EXPECTANCY,
  nominalFromReal,
  realFromNominal,
  fiMultiple,
  progressToFi,
  accumulationBreakdown,
  coastFireAge,
  actionPlan,
  type CoreInputs,
  type ReturnBasis,
} from '../finance';
import { decodeInputs, encodeInputs } from '../lib/share';
import {
  formatMoney,
  formatMoneyCompact,
  formatPercent,
  formatPercentWhole,
  formatMultiple,
  formatYears,
} from '../lib/format';
import { renderShareCard } from '../lib/shareCard';
import { AnimatedNumber } from './AnimatedNumber';
import { NumberField } from './NumberField';
import { MetricCard } from './MetricCard';
import { GrowthChart } from './GrowthChart';

interface FormState {
  currentAge: number;
  annualIncome: number;
  annualSpending: number;
  currentSavings: number;
  returnRate: number;
  returnBasis: ReturnBasis;
  withdrawalRate: number;
  inflationRate: number;
  windfallEnabled: boolean;
  windfallAmount: number;
  windfallYear: number;
  cutEnabled: boolean;
  cutSpending: number;
  cutAge: number;
}

function formFromCore(ci: CoreInputs): FormState {
  return {
    currentAge: ci.currentAge,
    annualIncome: ci.annualIncome,
    annualSpending: ci.annualSpending,
    currentSavings: ci.currentSavings,
    returnRate: ci.returnRate,
    returnBasis: ci.returnBasis,
    withdrawalRate: ci.withdrawalRate,
    inflationRate: ci.inflationRate,
    windfallEnabled: ci.windfall !== undefined,
    windfallAmount: ci.windfall?.amount ?? 10_00_000,
    windfallYear: ci.windfall?.atYear ?? 5,
    cutEnabled: ci.spendingCut !== undefined,
    cutSpending:
      ci.spendingCut?.newAnnualSpending ?? Math.round((ci.annualSpending * 0.7) / 10_000) * 10_000,
    cutAge: ci.spendingCut?.fromAge ?? Math.max(ci.currentAge + 10, 60),
  };
}

function toCore(form: FormState): CoreInputs {
  const ci: CoreInputs = {
    currentAge: form.currentAge,
    annualIncome: form.annualIncome,
    annualSpending: form.annualSpending,
    currentSavings: form.currentSavings,
    returnRate: form.returnRate,
    returnBasis: form.returnBasis,
    withdrawalRate: form.withdrawalRate,
    inflationRate: form.inflationRate,
  };
  if (form.windfallEnabled)
    ci.windfall = { amount: form.windfallAmount, atYear: form.windfallYear };
  if (form.cutEnabled)
    ci.spendingCut = { newAnnualSpending: form.cutSpending, fromAge: form.cutAge };
  return clampInputs(ci);
}

const INITIAL_FORM = formFromCore(DEFAULTS);

interface Preset {
  label: string;
  patch: Partial<FormState>;
}

const PRESETS: Preset[] = [
  {
    label: 'Just starting',
    patch: { annualIncome: 8_00_000, annualSpending: 5_00_000, currentSavings: 1_00_000 },
  },
  {
    label: 'Frugal (Lean FIRE)',
    patch: { annualIncome: 12_00_000, annualSpending: 4_80_000, currentSavings: 5_00_000 },
  },
  {
    label: 'Comfortable',
    patch: { annualIncome: 18_00_000, annualSpending: 9_00_000, currentSavings: 10_00_000 },
  },
  {
    label: 'High earner',
    patch: { annualIncome: 40_00_000, annualSpending: 15_00_000, currentSavings: 30_00_000 },
  },
];

export function FreedomClock() {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [copied, setCopied] = useState<string | null>(null);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [targetYears, setTargetYears] = useState(15);
  const urlTimer = useRef<number | null>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  useEffect(() => {
    const decoded = decodeInputs(window.location.search);
    if (Object.keys(decoded).length > 0) setForm(formFromCore(clampInputs(decoded)));
    setCanNativeShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
  }, []);

  const core = useMemo(() => toCore(form), [form]);
  const result = useMemo(() => project(core), [core]);
  const optimistic = useMemo(() => project(clampInputs({ ...core, returnBasis: 'real' })), [core]);
  const honest = useMemo(() => project(clampInputs({ ...core, returnBasis: 'nominal' })), [core]);

  useEffect(() => {
    if (urlTimer.current !== null) clearTimeout(urlTimer.current);
    urlTimer.current = window.setTimeout(() => {
      window.history.replaceState(null, '', `${window.location.pathname}?${encodeInputs(core)}`);
    }, 250);
    return () => {
      if (urlTimer.current !== null) clearTimeout(urlTimer.current);
    };
  }, [core]);

  const horizonAge = result.fiAge ?? core.currentAge + 30;
  const suggested = suggestedWithdrawalRate(horizonAge);
  const retirementYears = Math.max(1, Math.round(DEFAULT_LIFE_EXPECTANCY - horizonAge));
  const savingsPositive = result.savingsRate > 0;

  const target = result.targetAtFi ?? core.annualSpending / core.withdrawalRate;
  const multiple = fiMultiple(core.withdrawalRate);
  const progress = progressToFi(result);
  const monthlyInvest = Math.max(0, (core.annualIncome - core.annualSpending) / 12);
  const coast = coastFireAge(core, result, 65);
  const plan = useMemo(() => actionPlan(core, targetYears), [core, targetYears]);
  const breakdown = accumulationBreakdown(core, result);
  const yourMoney = breakdown.startingSavings + breakdown.contributions + breakdown.windfalls;
  const yourPct =
    breakdown.total > 0 ? Math.max(0, Math.min(100, (yourMoney / breakdown.total) * 100)) : 100;

  const inflationGap =
    optimistic.status === 'reachable' && honest.status === 'reachable'
      ? (honest.yearsToFi ?? 0) - (optimistic.yearsToFi ?? 0)
      : null;

  const heroLine = (): string => {
    if (result.status === 'already-there') return "I'm already financially independent.";
    if (result.status === 'never') return "I'm mapping my path to financial independence.";
    return `I could reach financial independence at ${result.fiAge}.`;
  };
  const shareUrl = (): string =>
    typeof window === 'undefined'
      ? ''
      : `${window.location.origin}${window.location.pathname}?${encodeInputs(core)}`;

  const flash = (key: string) => {
    setCopied(key);
    window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 1600);
  };
  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      flash(key);
    } catch {
      flash('error');
    }
  };
  const cardData = () => {
    if (result.status === 'already-there')
      return {
        headline: String(core.currentAge),
        subhead: "You're already free",
        caption: 'Financially independent today.',
      };
    if (result.status === 'never')
      return {
        headline: 'Not yet',
        subhead: 'On this path',
        caption: 'Lower spending or raise income to begin.',
      };
    return {
      headline: String(result.fiAge),
      subhead: 'Financial independence at',
      caption: `${formatYears(result.yearsToFi ?? 0)} to go.`,
    };
  };
  const saveCard = async () => {
    const blob = await renderShareCard(cardData());
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'freedom-clock.png';
    a.click();
    URL.revokeObjectURL(url);
    flash('card');
  };
  const nativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'The Freedom Clock',
          text: `${heroLine()} Find yours:`,
          url: shareUrl(),
        });
      } catch {
        /* dismissed */
      }
    } else {
      copy(shareUrl(), 'link');
    }
  };
  const reset = () => setForm(INITIAL_FORM);
  const applyPreset = (p: Preset) => setForm((prev) => ({ ...prev, ...p.patch }));
  const presetActive = (p: Preset): boolean =>
    p.patch.annualIncome === form.annualIncome &&
    p.patch.annualSpending === form.annualSpending &&
    p.patch.currentSavings === form.currentSavings;

  const coastValue =
    coast.status === 'already'
      ? 'Now'
      : coast.status === 'reachable'
        ? String(coast.age)
        : 'After 65';

  return (
    <div class="clock" id="tool">
      <div class="console">
        {/* ---------------- INPUTS ---------------- */}
        <section class="panel console__inputs" aria-label="Your numbers">
          <div class="presets">
            <span class="presets__label">Try a scenario</span>
            <div class="presets__row">
              {PRESETS.map((p) => (
                <button
                  type="button"
                  class={`chip-btn ${presetActive(p) ? 'is-on' : ''}`}
                  aria-pressed={presetActive(p)}
                  onClick={() => applyPreset(p)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <NumberField
            id="income"
            label="Income / year"
            kind="money"
            min={0}
            max={1_00_00_000}
            step={50_000}
            value={form.annualIncome}
            onInput={(v) => set('annualIncome', v)}
          />
          <NumberField
            id="spending"
            label="Spending / year"
            kind="money"
            min={0}
            max={50_00_000}
            step={25_000}
            value={form.annualSpending}
            onInput={(v) => set('annualSpending', v)}
          />
          <NumberField
            id="return"
            label="Investment return / year"
            kind="percent"
            tone="accent"
            min={-2}
            max={15}
            step={0.1}
            value={Number((form.returnRate * 100).toFixed(1))}
            onInput={(v) => set('returnRate', v / 100)}
            help={
              form.returnBasis === 'real'
                ? `real - about ${formatPercent(nominalFromReal(form.returnRate, form.inflationRate))} before inflation`
                : `nominal - about ${formatPercent(realFromNominal(form.returnRate, form.inflationRate))} after inflation`
            }
          />

          <div class="basis" role="group" aria-label="Return basis">
            <span class="basis__label">Returns are</span>
            <div class="basis__options">
              <button
                type="button"
                class={`basis__btn ${form.returnBasis === 'real' ? 'is-on' : ''}`}
                aria-pressed={form.returnBasis === 'real'}
                onClick={() => set('returnBasis', 'real')}
              >
                real
              </button>
              <button
                type="button"
                class={`basis__btn ${form.returnBasis === 'nominal' ? 'is-on' : ''}`}
                aria-pressed={form.returnBasis === 'nominal'}
                onClick={() => set('returnBasis', 'nominal')}
              >
                nominal
              </button>
            </div>
            <span class="basis__hint">Real is after inflation - the honest default.</span>
          </div>
        </section>

        {/* ---------------- RESULT ---------------- */}
        <section class="panel console__result" aria-label="Your result">
          <p class="hero__eyebrow">
            {result.status === 'never' ? 'On your current path' : 'Financially independent at age'}
          </p>
          <div class="hero__figure">
            {result.status === 'reachable' ? (
              <AnimatedNumber
                class="hero__number"
                value={result.fiAge ?? 0}
                format={(n) => String(Math.round(n))}
              />
            ) : result.status === 'already-there' ? (
              <span class="hero__number">{core.currentAge}</span>
            ) : (
              <span class="hero__number hero__number--muted">Not yet</span>
            )}
          </div>
          <p class={`hero__caption hero__caption--${result.status}`}>
            {result.status === 'reachable' ? (
              <>
                <AnimatedNumber value={result.yearsToFi ?? 0} format={(n) => formatYears(n)} /> to
                go
              </>
            ) : result.status === 'already-there' ? (
              'Your investments can already cover your spending.'
            ) : (
              'At this spending level the timeline never closes. Spend less or earn more to begin.'
            )}
          </p>
          <p class="sr-only" aria-live="polite">
            {heroLine()}
            {result.status === 'reachable'
              ? ` That is ${formatYears(result.yearsToFi ?? 0)} from now.`
              : ''}
          </p>

          <div class={`chip ${savingsPositive ? 'chip--good' : 'chip--warn'}`}>
            <span class="chip__label">Savings rate</span>
            <span class="chip__value">{formatPercentWhole(result.savingsRate)}</span>
            <span class="chip__note">
              {savingsPositive
                ? 'the single biggest lever'
                : 'you are spending at or above your income'}
            </span>
          </div>

          <div class="progress" aria-hidden="true">
            <div class="progress__head">
              <span>Progress to your freedom number</span>
              <span>{formatPercentWhole(Math.min(progress, 1))}</span>
            </div>
            <div class="progress__track">
              <div class="progress__fill" style={{ width: `${Math.min(100, progress * 100)}%` }} />
            </div>
          </div>
        </section>
      </div>

      {/* ---------------- KEY NUMBERS (just below the calculator) ---------------- */}
      <section class="panel metrics-band" aria-label="Your key numbers">
        <p class="result-note">
          Calculated live from your inputs - nothing here is assumed. Change a slider and these
          move.
        </p>
        <div class="metrics metrics--wide">
          <MetricCard
            label="Freedom number"
            value={formatMoney(target)}
            note="spending / withdrawal rate"
            tone="accent"
          />
          <MetricCard
            label="You invest / month"
            value={formatMoney(monthlyInvest)}
            note="= (income - spending) / 12"
          />
          <MetricCard
            label="That is a multiple of"
            value={formatMultiple(multiple)}
            note="your yearly spending (1 / SWR)"
          />
          <MetricCard
            label="Coast FIRE"
            value={coastValue}
            info="Coast FIRE: the age at which your current investments, with no further additions, would grow on their own into your freedom number by 65. After it, you only need to earn enough to cover your spending - you can stop investing."
            note={
              coast.status === 'never'
                ? "you'd need to invest past 65"
                : 'stop adding then; it still reaches FI by 65'
            }
          />
        </div>
      </section>

      {/* ---------------- ACTION PLAN ---------------- */}
      <section class="panel plan" aria-label="Your action plan">
        <h2 class="panel__title">Your action plan - want freedom sooner?</h2>
        <div class="plan__target">
          <NumberField
            id="target-years"
            label="I want to be free in"
            kind="plain"
            unit="years"
            min={1}
            max={50}
            step={1}
            value={targetYears}
            onInput={(v) => setTargetYears(Math.round(v))}
          />
          <p class="plan__by">
            that is by age <strong>{plan.targetAge}</strong>
          </p>
        </div>
        {plan.onTrack ? (
          <p class="plan__ontrack">
            You're on track. Your current plan reaches freedom in{' '}
            <strong>{plan.currentYears !== null ? formatYears(plan.currentYears) : '-'}</strong> -
            beating your {plan.targetYears}-year goal. Hold the line.
          </p>
        ) : (
          <>
            <p class="plan__lead">
              To get there by {plan.targetAge}, any <strong>one</strong> of these does it on its
              own:
            </p>
            <div class="levers">
              <div class="lever">
                <span class="lever__tag">Invest more</span>
                <span class="lever__val">
                  {formatMoney(plan.invest.required)}
                  <span class="lever__unit">/mo</span>
                </span>
                <span class="lever__sub">
                  {plan.invest.achievable
                    ? `vs ${formatMoney(plan.invest.current)} now`
                    : 'more than you earn - mix the levers'}
                </span>
              </div>
              <div class="lever">
                <span class="lever__tag">Or spend less</span>
                <span class="lever__val">
                  {formatMoney(plan.spend.required)}
                  <span class="lever__unit">/yr</span>
                </span>
                <span class="lever__sub">vs {formatMoney(plan.spend.current)} now</span>
              </div>
              <div class="lever">
                <span class="lever__tag">Or earn more</span>
                <span class="lever__val">
                  {plan.ret.achievable ? formatPercent(plan.ret.required) : 'n/a'}
                </span>
                <span class="lever__sub">
                  {plan.ret.achievable
                    ? `real return, vs ${formatPercent(plan.ret.current)} now`
                    : 'returns alone cannot hit this date'}
                </span>
              </div>
            </div>
            <p class="plan__note">
              A seasoned planner blends these - invest a little more, spend a little less, and let
              time do the rest. Returns are the least reliable lever; you control the other two.
            </p>
          </>
        )}
      </section>

      {/* ---------------- INFLATION COST ---------------- */}
      {inflationGap !== null && inflationGap > 0 ? (
        <section class="panel inflation" aria-label="What inflation costs">
          <h2 class="panel__title">What inflation quietly costs</h2>
          <div class="compare">
            <div class="compare__col">
              <span class="compare__tag">Ignoring inflation</span>
              <span class="compare__age">{optimistic.fiAge}</span>
              <span class="compare__sub">treating your return as real spending power</span>
            </div>
            <div class="compare__col compare__col--honest">
              <span class="compare__tag">Honest (real)</span>
              <span class="compare__age">{honest.fiAge}</span>
              <span class="compare__sub">after {formatPercent(core.inflationRate)} inflation</span>
            </div>
          </div>
          <p class="inflation__line">
            A headline nominal return instead of a real one hides{' '}
            <strong>{formatYears(inflationGap)}</strong> of waiting. India's inflation runs higher
            than the West, so this gap matters even more here.
          </p>
        </section>
      ) : null}

      {/* ---------------- CHART ---------------- */}
      <section class="panel" aria-label="Growth toward financial independence">
        <GrowthChart
          series={result.series}
          status={result.status}
          fiYear={result.yearsToFi}
          fiAge={result.fiAge}
          currentAge={core.currentAge}
          target={target}
          caption={
            result.status === 'reachable'
              ? `Each point is your portfolio that year, climbing as you invest and compound. It crosses your freedom line of ${formatMoney(target)} at age ${result.fiAge} - that is when work becomes optional.`
              : result.status === 'already-there'
                ? 'Your portfolio already sits above your freedom line - you are there.'
                : 'On this path your portfolio never reaches the freedom line. Spend less or invest more to bend the curve up.'
          }
        />
        {result.status === 'reachable' ? (
          <div class="split">
            <div class="split__bar">
              <div class="split__you" style={{ width: `${yourPct}%` }} />
              <div class="split__growth" style={{ width: `${100 - yourPct}%` }} />
            </div>
            <div class="split__legend">
              <span class="split__tag split__tag--you">
                You invest <strong>{formatMoneyCompact(yourMoney)}</strong>
              </span>
              <span class="split__tag split__tag--growth">
                Compounding adds <strong>{formatMoneyCompact(breakdown.growth)}</strong>
              </span>
            </div>
          </div>
        ) : null}
      </section>

      {/* ---------------- ASSUMPTIONS ---------------- */}
      <section class="panel assumptions" aria-label="Assumptions (always editable)">
        <h2 class="panel__title">Your assumptions - always visible, always yours to change</h2>
        <div class="grid2">
          <div>
            <NumberField
              id="swr"
              label="Safe withdrawal rate"
              kind="percent"
              tone="accent"
              min={2.5}
              max={6}
              step={0.1}
              value={Number((form.withdrawalRate * 100).toFixed(1))}
              onInput={(v) => set('withdrawalRate', v / 100)}
              help="the share of your corpus you draw each year"
            />
            <div class="suggestion">
              <span>
                For retiring near {horizonAge} (~{retirementYears} years of retirement), the
                horizon-aware suggestion is <strong>{formatPercent(suggested)}</strong>.
              </span>
              {Math.abs(form.withdrawalRate - suggested) > 0.0005 ? (
                <button
                  type="button"
                  class="link-btn"
                  onClick={() => set('withdrawalRate', suggested)}
                >
                  Use {formatPercent(suggested)}
                </button>
              ) : (
                <span class="suggestion__match">you're using it</span>
              )}
            </div>
          </div>
          <NumberField
            id="inflation"
            label="Inflation assumption"
            kind="percent"
            min={0}
            max={12}
            step={0.1}
            value={Number((form.inflationRate * 100).toFixed(1))}
            onInput={(v) => set('inflationRate', v / 100)}
            help="India's CPI has averaged higher than Western economies"
          />
          <NumberField
            id="age"
            label="Your age today"
            kind="plain"
            min={16}
            max={80}
            step={1}
            value={form.currentAge}
            onInput={(v) => set('currentAge', v)}
          />
          <NumberField
            id="savings"
            label="Already invested"
            kind="money"
            min={0}
            max={5_00_00_000}
            step={1_00_000}
            value={form.currentSavings}
            onInput={(v) => set('currentSavings', v)}
          />
        </div>
      </section>

      {/* ---------------- EXTRAS ---------------- */}
      <section class="panel extras" aria-label="Things to play with">
        <h2 class="panel__title">Things to play with</h2>
        <div class="extra">
          <label class="extra__toggle">
            <input
              type="checkbox"
              checked={form.windfallEnabled}
              onChange={(e) =>
                set('windfallEnabled', (e.currentTarget as HTMLInputElement).checked)
              }
            />
            <span>A one-off windfall (bonus, ESOP, inheritance)</span>
          </label>
          {form.windfallEnabled ? (
            <div class="grid2 extra__body">
              <NumberField
                id="wf-amount"
                label="Amount"
                kind="money"
                min={0}
                max={5_00_00_000}
                step={1_00_000}
                value={form.windfallAmount}
                onInput={(v) => set('windfallAmount', v)}
              />
              <NumberField
                id="wf-year"
                label="Arrives in"
                kind="plain"
                unit="yrs"
                min={0}
                max={40}
                step={1}
                value={form.windfallYear}
                onInput={(v) => set('windfallYear', v)}
              />
            </div>
          ) : null}
        </div>
        <div class="extra">
          <label class="extra__toggle">
            <input
              type="checkbox"
              checked={form.cutEnabled}
              onChange={(e) => set('cutEnabled', (e.currentTarget as HTMLInputElement).checked)}
            />
            <span>A planned spending cut later</span>
          </label>
          {form.cutEnabled ? (
            <div class="grid2 extra__body">
              <NumberField
                id="cut-amount"
                label="New yearly spending"
                kind="money"
                min={0}
                max={Math.max(10_000, form.annualSpending)}
                step={25_000}
                value={form.cutSpending}
                onInput={(v) => set('cutSpending', v)}
              />
              <NumberField
                id="cut-age"
                label="Starting at age"
                kind="plain"
                min={form.currentAge}
                max={90}
                step={1}
                value={form.cutAge}
                onInput={(v) => set('cutAge', v)}
              />
            </div>
          ) : null}
        </div>
      </section>

      {/* ---------------- SHARE ---------------- */}
      <section class="panel share" aria-label="Share your result">
        <h2 class="panel__title">Share your freedom number</h2>
        <p class="share__line">
          {result.status === 'reachable'
            ? `"I could reach financial independence at ${result.fiAge}. Find yours."`
            : result.status === 'already-there'
              ? `"I'm already financially independent. Find your number."`
              : `"I'm mapping my path to financial independence. Find yours."`}
        </p>
        <div class="share__buttons">
          <button type="button" class="btn btn--primary" onClick={() => copy(shareUrl(), 'link')}>
            {copied === 'link' ? 'Link copied' : 'Copy link'}
          </button>
          <button
            type="button"
            class="btn"
            onClick={() => copy(`${heroLine()} Find yours: ${shareUrl()}`, 'line')}
          >
            {copied === 'line' ? 'Copied' : 'Copy the line'}
          </button>
          <button type="button" class="btn" onClick={saveCard}>
            {copied === 'card' ? 'Saved' : 'Save share card'}
          </button>
          {canNativeShare ? (
            <button type="button" class="btn" onClick={nativeShare}>
              Share
            </button>
          ) : null}
          <button type="button" class="btn btn--ghost" onClick={reset}>
            Reset
          </button>
        </div>
        <p class="share__trust">
          Your numbers never leave your device. The link only carries the scenario figures you see -
          no name, no account, no tracking.
        </p>
      </section>
    </div>
  );
}
