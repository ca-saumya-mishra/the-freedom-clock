import { formatMoneyCompact } from '../lib/format';

interface NumberFieldProps {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onInput: (value: number) => void;
  kind: 'money' | 'percent' | 'plain';
  help?: string;
  tone?: 'accent' | 'plain';
  /** suffix shown after a plain value, e.g. "years" */
  unit?: string;
}

const RUPEE = '₹';

/**
 * A control you can both type into and drag. The numeric input gives exact,
 * calculative entry; the range slider gives quick exploration. Both edit the
 * same value, and the value the parent holds is exactly what was entered (the
 * hard limits are enforced later by clampInputs), so the thumb never fights you.
 */
export function NumberField({
  id,
  label,
  min,
  max,
  step,
  value,
  onInput,
  kind,
  help,
  tone = 'plain',
  unit,
}: NumberFieldProps) {
  const fillPct = max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0;

  const emit = (raw: string) => {
    const n = Number(raw);
    if (Number.isFinite(n)) onInput(n);
  };

  return (
    <div class={`field field--${tone}`}>
      <div class="field__head">
        <label class="field__label" for={id}>
          {label}
        </label>
        <div class="field__entry">
          {kind === 'money' ? <span class="field__adorn">{RUPEE}</span> : null}
          <input
            class="field__num"
            id={id}
            type="number"
            inputMode="decimal"
            min={min}
            step={step}
            value={value}
            aria-label={label}
            onInput={(e) => emit((e.currentTarget as HTMLInputElement).value)}
          />
          {kind === 'percent' ? <span class="field__adorn field__adorn--suffix">%</span> : null}
          {kind === 'plain' && unit ? (
            <span class="field__adorn field__adorn--suffix">{unit}</span>
          ) : null}
        </div>
      </div>

      <input
        class="field__slider"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        tabIndex={-1}
        aria-hidden="true"
        style={{ '--fill': `${fillPct}%` }}
        onInput={(e) => emit((e.currentTarget as HTMLInputElement).value)}
      />

      <div class="field__foot">
        {kind === 'money' ? <span class="field__friendly">{formatMoneyCompact(value)}</span> : null}
        {help ? <span class="field__help">{help}</span> : null}
      </div>
    </div>
  );
}
