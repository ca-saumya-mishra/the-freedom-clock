import type { ProjectionPoint, ProjectionStatus } from '../finance';
import { formatMoneyCompact } from '../lib/format';

interface Props {
  series: ProjectionPoint[];
  status: ProjectionStatus;
  fiYear: number | null;
  fiAge: number | null;
  currentAge: number;
  target: number;
  caption: string;
}

const W = 760;
const H = 380;
const PAD = { left: 64, right: 18, top: 24, bottom: 44 };
const INNER_W = W - PAD.left - PAD.right;
const INNER_H = H - PAD.top - PAD.bottom;

/**
 * Hand-rolled SVG growth chart (zero charting dependencies) with readable axes:
 * rupee values up the left, your age along the bottom, gridlines, a labelled
 * freedom line, and a marked "free at age X" crossing point.
 */
export function GrowthChart({ series, status, fiYear, fiAge, currentAge, target, caption }: Props) {
  const lastYear = series.length > 1 ? series[series.length - 1]!.year : 1;

  const balances = series.map((p) => p.balance);
  const targets = series.map((p) => p.target);
  const maxVal = Math.max(1, ...balances, ...targets);
  const minVal = Math.min(0, ...balances);
  const yMax = maxVal * 1.1;
  const yMin = minVal;
  const ySpan = yMax - yMin || 1;

  const xFor = (year: number): number =>
    PAD.left + (lastYear === 0 ? INNER_W / 2 : (year / lastYear) * INNER_W);
  const yFor = (value: number): number => PAD.top + INNER_H - ((value - yMin) / ySpan) * INNER_H;

  const pathFor = (pick: (p: ProjectionPoint) => number): string =>
    series
      .map(
        (p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(p.year).toFixed(1)} ${yFor(pick(p)).toFixed(1)}`,
      )
      .join(' ');

  const balancePath = pathFor((p) => p.balance);
  const baselineY = yFor(yMin).toFixed(1);
  const areaPath = `${balancePath} L ${xFor(lastYear).toFixed(1)} ${baselineY} L ${xFor(0).toFixed(1)} ${baselineY} Z`;

  const fiPoint = fiYear !== null ? (series.find((p) => p.year === fiYear) ?? null) : null;

  // y-axis ticks (rupee values)
  const yTicks = Array.from({ length: 5 }, (_, i) => yMin + (ySpan * i) / 4);
  // x-axis ticks (ages)
  const xTickCount = Math.min(5, Math.max(2, lastYear));
  const xTicks = Array.from({ length: xTickCount + 1 }, (_, i) =>
    Math.round((lastYear * i) / xTickCount),
  );

  const targetY = yFor(target);
  const lineLabel = `Freedom line ${formatMoneyCompact(target)}`;

  return (
    <figure class="chart" role="img" aria-label={caption}>
      <svg class="chart__svg" viewBox={`0 0 ${W} ${H}`} focusable="false">
        <defs>
          <linearGradient id="fc-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" class="chart__area-top" />
            <stop offset="100%" class="chart__area-bottom" />
          </linearGradient>
        </defs>

        {/* horizontal gridlines + rupee labels */}
        {yTicks.map((v) => (
          <g key={v}>
            <line
              class="chart__grid"
              x1={PAD.left}
              x2={W - PAD.right}
              y1={yFor(v).toFixed(1)}
              y2={yFor(v).toFixed(1)}
            />
            <text class="chart__ytick" x={PAD.left - 8} y={(yFor(v) + 4).toFixed(1)}>
              {formatMoneyCompact(v)}
            </text>
          </g>
        ))}

        {/* age labels along the bottom */}
        {xTicks.map((yr) => (
          <text key={yr} class="chart__xtick" x={xFor(yr).toFixed(1)} y={H - PAD.bottom + 22}>
            {yr === 0 ? 'now' : currentAge + yr}
          </text>
        ))}
        <text class="chart__axis-title" x={PAD.left + INNER_W / 2} y={H - 6}>
          your age
        </text>

        {/* the freedom line (target) with its value */}
        <line
          class="chart__freedomline"
          x1={PAD.left}
          x2={W - PAD.right}
          y1={targetY.toFixed(1)}
          y2={targetY.toFixed(1)}
        />
        <rect
          class="chart__line-label-bg"
          x={PAD.left + 2}
          y={(targetY - 24).toFixed(1)}
          width={lineLabel.length * 6.6 + 16}
          height="19"
          rx="5"
        />
        <text class="chart__line-label" x={PAD.left + 10} y={(targetY - 10.5).toFixed(1)}>
          {lineLabel}
        </text>

        {/* portfolio area + line */}
        <path class="chart__area" d={areaPath} />
        <path class="chart__balance" d={balancePath} />

        {/* crossing point */}
        {fiPoint ? (
          <g class={`chart__marker chart__marker--${status}`}>
            <circle
              class="chart__marker-glow"
              cx={xFor(fiPoint.year).toFixed(1)}
              cy={yFor(fiPoint.balance).toFixed(1)}
              r="16"
            />
            <circle
              class="chart__marker-dot"
              cx={xFor(fiPoint.year).toFixed(1)}
              cy={yFor(fiPoint.balance).toFixed(1)}
              r="5.5"
            />
            {fiAge !== null ? (
              <text
                class="chart__marker-label"
                x={xFor(fiPoint.year).toFixed(1)}
                y={(yFor(fiPoint.balance) - 16).toFixed(1)}
              >
                free at {fiAge}
              </text>
            ) : null}
          </g>
        ) : null}
      </svg>

      <div class="chart__legend">
        <span class="chart__key chart__key--line">Your portfolio</span>
        <span class="chart__key chart__key--dash">Freedom line (the goal)</span>
      </div>
      <figcaption class="chart__caption">{caption}</figcaption>
    </figure>
  );
}
