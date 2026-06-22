import type { ComponentChildren } from 'preact';

interface MetricCardProps {
  label: string;
  value: ComponentChildren;
  note?: string;
  tone?: 'accent' | 'plain' | 'warn';
  /** Optional plain-language definition shown on hover/focus of an info dot. */
  info?: string;
}

/** A single tile in the metrics dashboard. */
export function MetricCard({ label, value, note, tone = 'plain', info }: MetricCardProps) {
  return (
    <div class={`metric metric--${tone}`}>
      <span class="metric__label">
        {label}
        {info ? (
          <button type="button" class="metric__info" aria-label={info} title={info}>
            i
          </button>
        ) : null}
      </span>
      <span class="metric__value">{value}</span>
      {note ? <span class="metric__note">{note}</span> : null}
    </div>
  );
}
