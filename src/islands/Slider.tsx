interface SliderProps {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onInput: (value: number) => void;
  /** Formats the value for the readout and the accessible value text. */
  format: (value: number) => string;
  help?: string;
  tone?: 'accent' | 'plain';
}

/**
 * A labelled range control. Native <input type="range"> keeps it fully
 * keyboard operable; aria-valuetext gives screen readers the formatted value.
 */
export function Slider({
  id,
  label,
  min,
  max,
  step,
  value,
  onInput,
  format,
  help,
  tone = 'plain',
}: SliderProps) {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;

  return (
    <div class={`slider slider--${tone}`}>
      <div class="slider__head">
        <label class="slider__label" for={id}>
          {label}
        </label>
        <output class="slider__value" for={id}>
          {format(value)}
        </output>
      </div>
      <input
        class="slider__input"
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format(value)}
        style={{ '--fill': `${pct}%` }}
        onInput={(event) => {
          const next = Number((event.currentTarget as HTMLInputElement).value);
          if (Number.isFinite(next)) onInput(next);
        }}
      />
      {help ? <p class="slider__help">{help}</p> : null}
    </div>
  );
}
