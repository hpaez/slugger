import { formatNumber } from '../../../../i18n/formatters';
import type { Locale, Translator } from '../../../../i18n/types/i18n.types';
import type { TimelineBar } from '../timeline';

/** Size of the drawing, in SVG units; it scales to the card's width. */
const WIDTH = 720;
const HEIGHT = 220;
/** Room for the axis labels. */
const PLOT = { left: 56, right: 8, top: 30, bottom: 40 };
/** Space between bars, as the dataviz guidance asks. */
const GAP = 2;
/** Radius of the bar ends away from the baseline. */
const RADIUS = 2;
/** Rough width of one character of an axis label, and the space kept between labels. */
const CHAR_WIDTH = 6;
const LABEL_GAP = 16;
/** Rough width of one character of a tooltip, its padding and its height. */
const TIP_CHAR_WIDTH = 5.6;
const TIP_PADDING = 8;
const TIP_HEIGHT = 18;
/** How much larger the labels are drawn on narrow screens, where the chart shrinks. */
const NARROW_SCALE = 28 / 9;

/** Properties of the clicks-over-time chart. */
export interface TimelineChartProps {
  /** The bars, oldest first. */
  bars: TimelineBar[];
  /** Header of the table's first column, e.g. "Day". */
  column: string;
  /** Display language. */
  locale: Locale;
  /** Translator. */
  t: Translator;
}

/**
 * Rounds the top of the axis up to 1, 2 or 5 times a power of ten.
 *
 * @param max - Largest value.
 * @returns A round number at least as large; 1 when there is no data.
 */
export function niceMax(max: number): number {
  if (max <= 1) {
    return 1;
  }
  const power = 10 ** Math.floor(Math.log10(max));
  const step = [1, 2, 5, 10].find(n => n * power >= max) ?? 10;
  return step * power;
}

/**
 * Outline of a bar with its top corners rounded and its base square on the axis.
 *
 * @param x - Left edge.
 * @param y - Top edge.
 * @param width - Width.
 * @param base - The axis line.
 * @returns SVG path data.
 */
function barPath(x: number, y: number, width: number, base: number): string {
  const r = Math.min(RADIUS, width / 2, base - y);
  const f = (n: number) => n.toFixed(2);
  return `M${f(x)},${f(base)}V${f(y + r)}Q${f(x)},${f(y)} ${f(x + r)},${f(y)}H${f(x + width - r)}Q${f(x + width)},${f(y)} ${f(x + width)},${f(y + r)}V${f(base)}Z`;
}

/**
 * Bar chart of clicks over time, drawn on the server as SVG. Each bar has a hover target as
 * tall as the plot and a native tooltip; a table with the same numbers sits below. Axis labels
 * are thinned out so they never overlap.
 *
 * @param props - Bars, column header and language.
 * @returns The chart card's content.
 */
export function TimelineChart({ bars, column, locale, t }: TimelineChartProps) {
  const total = bars.reduce((sum, bar) => sum + bar.clicks, 0);
  const top = niceMax(Math.max(0, ...bars.map(bar => bar.clicks)));
  const plotWidth = WIDTH - PLOT.left - PLOT.right;
  const base = HEIGHT - PLOT.bottom;
  const plotHeight = base - PLOT.top;
  const slot = plotWidth / Math.max(1, bars.length);
  const barWidth = Math.max(1, slot - GAP);
  const longestLabel = Math.max(0, ...bars.map(bar => bar.label.length));
  const labelWidth = longestLabel * CHAR_WIDTH + LABEL_GAP;
  const labelEvery = Math.max(1, Math.ceil(labelWidth / slot));
  // Narrow screens keep only every few labels, so the larger text still fits.
  const narrowEvery =
    labelEvery * Math.ceil((labelWidth * NARROW_SCALE) / (labelEvery * slot));
  const center = (i: number) => PLOT.left + i * slot + slot / 2;
  const fits = (i: number, scale: number) => {
    const half = ((labelWidth - LABEL_GAP) * scale) / 2;
    return center(i) - half >= 0 && center(i) + half <= WIDTH;
  };
  const firstNarrow =
    bars.findIndex((_, i) => i % labelEvery === 0 && fits(i, NARROW_SCALE)) %
    narrowEvery;
  // The tooltip sits in the band above the plot, where no bar reaches, so no bar covers it.
  const tooltip = (i: number, text: string) => {
    const width = text.length * TIP_CHAR_WIDTH + 2 * TIP_PADDING;
    const left = Math.min(Math.max(0, center(i) - width / 2), WIDTH - width);
    return (
      <g class="tip" aria-hidden="true">
        <rect
          x={left.toFixed(2)}
          y={(PLOT.top - TIP_HEIGHT - 3).toFixed(2)}
          width={width.toFixed(2)}
          height={TIP_HEIGHT}
          rx="5"
        />
        <text
          x={(left + width / 2).toFixed(2)}
          y={(PLOT.top - 9).toFixed(2)}
          text-anchor="middle"
        >
          {text}
        </text>
      </g>
    );
  };
  const isMajor = (i: number) =>
    (i - firstNarrow) % narrowEvery === 0 && fits(i, NARROW_SCALE);
  const y = (value: number) => base - (value / top) * plotHeight;

  return (
    <>
      <div class="card-header">
        <h2 id="timeline-title">{t('insights.chart.title')}</h2>
        <p class="hint">
          {t('insights.chart.summary', {
            count: formatNumber(locale, total),
          })}
        </p>
      </div>
      <svg
        class="chart"
        viewBox={`0 0 ${WIDTH.toString()} ${HEIGHT.toString()}`}
        role="img"
        aria-labelledby="timeline-title"
      >
        {[0, top / 2, top].filter(Number.isInteger).map(value => (
          <g class="grid">
            <line
              x1={PLOT.left}
              x2={WIDTH - PLOT.right}
              y1={y(value)}
              y2={y(value)}
            />
            <text x={PLOT.left - 6} y={y(value) + 4} text-anchor="end">
              {formatNumber(locale, value)}
            </text>
          </g>
        ))}
        {bars.map((bar, i) => {
          const x = PLOT.left + i * slot + GAP / 2;
          const text = t('insights.chart.bar', {
            date: bar.title,
            count: formatNumber(locale, bar.clicks),
          });
          return (
            <g class="bucket">
              <title>{text}</title>
              <rect
                class="hit"
                x={x - GAP / 2}
                y={PLOT.top}
                width={slot}
                height={plotHeight}
              />
              {bar.clicks > 0 ? (
                <path
                  class="bar"
                  d={barPath(x, y(bar.clicks), barWidth, base)}
                />
              ) : undefined}
              {tooltip(i, text)}
              {i % labelEvery === 0 && fits(i, 1) ? (
                <text
                  class={isMajor(i) ? 'tick' : 'tick tick-minor'}
                  x={center(i)}
                  y={HEIGHT - 8}
                  text-anchor="middle"
                >
                  {bar.label}
                </text>
              ) : undefined}
            </g>
          );
        })}
      </svg>
      <details class="chart-table">
        <summary>{t('insights.chart.table')}</summary>
        <table class="links-table">
          <thead>
            <tr>
              <th scope="col">{column}</th>
              <th scope="col" class="numeric">
                {t('stats.column.clicks')}
              </th>
            </tr>
          </thead>
          <tbody>
            {bars.map(bar => (
              <tr>
                <td data-label={column}>{bar.title}</td>
                <td class="numeric" data-label={t('stats.column.clicks')}>
                  {formatNumber(locale, bar.clicks)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
