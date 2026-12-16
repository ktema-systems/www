// The figures a run wrote, as the panel both the reading and the window draw.
//
// A measurement is a table and a set of lines: the same workload at a ladder of sizes, measured by each store that claims
// to hold it. The run is the set, and the panel draws one run at a time. A run of the same subject is a button in the
// list above the charts, so a reader compares a revision rather than reading whichever one the page happened to keep.

import { useMemo } from 'react';
import { LABEL, cn } from '@ssccsorg/skene-ui';
import { chartsOf, figuresOf, type Chart } from './figures';
import { captionOf, tableCaption } from './captions';
import type { Run } from './runs';

/** How a figure is drawn: grouped digits, and at most the three decimals a measurement is written to. */
function show(value: number | undefined): string {
  if (value === undefined) return '';
  return value.toLocaleString('en-US', { maximumFractionDigits: 3 });
}

/** A size or a value, short enough to stand on an axis. */
function short(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(value % 1_000_000 === 0 ? 0 : 1)}M`;
  if (value >= 1000) return `${Math.round(value / 1000)}k`;
  if (value >= 10) return `${Math.round(value)}`;
  return `${Number(value.toPrecision(2))}`;
}

/** The series colours, which are the palette's own rather than this reading's: three stores and the fourth line. */
const COLORS = ['var(--fact)', 'var(--claim)', 'var(--hint)', 'var(--muted-foreground)'];

const PLOT = { left: 38, right: 356, top: 10, bottom: 108 };
const BOX = { width: 364, height: 132 };

/**
 * The rungs a log axis is read at: every power of ten between the two ends, so a ladder that spans four decades is four
 * gridlines rather than three that say nothing about where they sit.
 */
function logTicks(low: number, high: number): number[] {
  const first = Math.ceil(Math.log10(low));
  const last = Math.floor(Math.log10(high));
  const powers = Array.from({ length: Math.max(0, last - first) + 1 }, (_, index) => 10 ** (first + index));
  return powers.length >= 2 ? powers : [low, high];
}

/**
 * One metric across the stores that measured it.
 *
 * Both axes are read from the run: the sizes are the rungs it measured and the values are what it wrote. A ladder that
 * spans more than an order of magnitude is drawn on a log axis, because that is the shape a cost that grows with the
 * record count actually has, and a linear axis would hide everything but the last rung.
 */
function ChartCard({ chart }: { chart: Chart }) {
  const sizes = [...new Set(chart.series.flatMap((series) => series.points.map((point) => point.size)))].sort(
    (left, right) => left - right,
  );
  const values = chart.series.flatMap((series) => series.points.map((point) => point.value));
  const low = Math.min(...values);
  const high = Math.max(...values);
  const log = low > 0 && high / low >= 10;
  const at = (value: number) => (log ? Math.log10(value) : value);
  const span = at(high) - at(low) || 1;
  const yOf = (value: number) => PLOT.bottom - ((at(value) - at(low)) / span) * (PLOT.bottom - PLOT.top);
  const xOf = (size: number) =>
    PLOT.left + (sizes.indexOf(size) / Math.max(1, sizes.length - 1)) * (PLOT.right - PLOT.left);
  const ticks = log ? logTicks(low, high) : [low, (low + high) / 2, high];

  return (
    <section className="flex min-w-0 flex-col">
      <h3 className="flex items-baseline gap-2 text-[11.5px]">
        <span className="text-foreground">{chart.field}</span>
        <span className="text-muted-foreground">{chart.unit}</span>
        <span className="ml-auto text-[10px] text-muted-foreground">{log ? 'log' : 'linear'}</span>
      </h3>
      {/* `none` filled the card at the cost of the picture: both axes are stretched, so the labels are drawn at a
          width the card does not have and read as a smear. The drawing keeps its own proportions and is read whole. */}
      <svg
        viewBox={`0 0 ${BOX.width} ${BOX.height}`}
        preserveAspectRatio="xMidYMid meet"
        className="h-[132px] w-full"
        role="img"
        aria-label={`${chart.field} by size`}
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={PLOT.left}
              x2={PLOT.right}
              y1={yOf(tick)}
              y2={yOf(tick)}
              stroke="var(--border)"
              strokeWidth={1}
            />
            <text
              x={PLOT.left - 6}
              y={yOf(tick) + 3}
              textAnchor="end"
              fontSize={9}
              fill="var(--muted-foreground)"
            >
              {short(tick)}
            </text>
          </g>
        ))}
        {sizes.map((size) => (
          <text
            key={size}
            x={xOf(size)}
            y={BOX.height - 4}
            textAnchor="middle"
            fontSize={9}
            fill="var(--muted-foreground)"
          >
            {short(size)}
          </text>
        ))}
        {chart.series.map((series, index) => (
          <polyline
            key={series.name}
            fill="none"
            stroke={COLORS[index % COLORS.length]}
            strokeWidth={1.5}
            strokeLinejoin="round"
            points={series.points.map((point) => `${xOf(point.size)},${yOf(point.value)}`).join(' ')}
          />
        ))}
      </svg>
      <ul className="mt-1 flex flex-wrap gap-x-3 text-[10px] text-muted-foreground">
        {chart.series.map((series, index) => (
          <li key={series.name} className="flex items-center gap-1">
            <span
              className="inline-block size-1.5 rounded-full"
              style={{ background: COLORS[index % COLORS.length] }}
            />
            {series.name}
          </li>
        ))}
      </ul>
      {/* The sentence under the line: a chart with no words is a number nobody explained. */}
      <p className="mt-1 text-[10.5px] leading-snug text-muted-foreground">
        {captionOf(chart.field, chart.unit)}
      </p>
    </section>
  );
}

const HEAD =
  'border-b border-border px-2 py-1 text-right text-[10.5px] font-normal uppercase tracking-wide text-muted-foreground';
const CELL = 'border-b border-border/40 px-2 py-0.5 text-right tabular-nums';

/** The runs of a subject, newest first, where a run of it is a press. */
function RunList({
  run,
  runs,
  pick,
}: {
  run: Run;
  runs: Run[];
  pick?: (token: string) => void;
}) {
  if (runs.length < 2) {
    return (
      <div className="flex flex-wrap items-baseline gap-x-2 text-[10.5px] text-muted-foreground">
        <span className="text-foreground">{run.subject}</span>
        <span className="font-mono">{run.label}</span>
      </div>
    );
  }
  return (
    <div data-region="figures-runs" className="flex flex-col gap-1">
      <div className="flex flex-wrap items-baseline gap-x-2 text-[10.5px] text-muted-foreground">
        <span className="text-foreground">{run.subject}</span>
        <span>one of {runs.length} runs, newest first</span>
      </div>
      <ul className="relative flex flex-wrap gap-1">
        {runs.map((each) => (
          <li key={each.token}>
            <button
              type="button"
              data-run={each.token}
              data-on={each.token === run.token}
              title={each.token}
              onClick={() => pick?.(each.token)}
              // Opaque, because the run list stands over the charts' own axis labels: a chip with no ground of its own let
              // the ticks behind it show through the gaps and read as text drawn on text.
              className={cn(
                'rounded-sm border bg-card px-1.5 py-0.5 font-mono text-[10.5px] transition-colors',
                each.token === run.token
                  ? 'border-foreground/40 bg-accent text-foreground'
                  : 'border-border/60 text-muted-foreground hover:text-foreground',
              )}
            >
              {each.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * One run, drawn: its charts, then each store's numbers under them.
 *
 * Nothing is chosen, summed or rounded here. The metric and the size are the name the run filed it under, the unit is
 * the field's own, and a run that measures something new is a chart and a column rather than an omission.
 */
export function FiguresPanel({
  run,
  runs = [],
  pick,
  className,
}: {
  run: Run;
  runs?: Run[];
  pick?: (token: string) => void;
  className?: string;
}) {
  const stores = useMemo(() => figuresOf(run.measurements), [run]);
  const charts = useMemo(() => chartsOf(stores), [stores]);
  if (!stores.length) {
    return (
      <div className={cn('p-3 text-[11.5px] text-muted-foreground', className)}>
        This run wrote no measurements.
      </div>
    );
  }
  return (
    <div className={cn('flex min-h-0 shrink-0 flex-col gap-4 p-3', className)}>
      <RunList run={run} runs={runs} pick={pick} />

      {/* The charts are rows of a flex column, and a grid is a flex item: its height would be written into the
          parent's, so each card would stand over the one above it. A chart is one row of its own, at the height its
          card asks for. */}
      <div className="grid shrink-0 grid-cols-[repeat(auto-fit,minmax(320px,1fr))] content-start gap-x-6 gap-y-4">
        {charts.map((chart) => (
          <ChartCard key={chart.field} chart={chart} />
        ))}
      </div>

      {stores.map((store) => (
        <section key={store.name} className="min-w-0 shrink-0">
          <h2 className={cn(LABEL, 'mb-1')}>{store.name}</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse text-[11.5px] whitespace-nowrap">
              <thead>
                <tr>
                  <th className={cn(HEAD, 'text-left')}>records</th>
                  {store.fields.map((field) => (
                    <th key={field.name} className={HEAD} title={field.unit}>
                      {field.name}
                      <span className="ml-1 normal-case tracking-normal text-muted-foreground/70">
                        {field.unit}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {store.rows.map((row) => (
                  <tr key={String(row.size)}>
                    <td className={cn(CELL, 'text-left text-muted-foreground')}>
                      {row.size === null ? 'not filed' : row.size.toLocaleString('en-US')}
                    </td>
                    {store.fields.map((field) => (
                      <td key={field.name} className={CELL}>
                        {show(row.values[field.name])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-1 text-[10.5px] leading-snug text-muted-foreground">{tableCaption(store.name)}</p>
        </section>
      ))}
    </div>
  );
}
