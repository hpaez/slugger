import {
  TIMELINE_PERIODS,
  type TimelinePeriod,
} from '../../../../../application/analytics/types/link-insights.types';
import { formatNumber } from '../../../../i18n/formatters';
import type { Locale, Translator } from '../../../../i18n/types/i18n.types';
import type { TimelineBar } from '../timeline';

/** Size of the drawing, in SVG units; it scales to the card's width. */
const WIDTH = 720;
const HEIGHT = 220;
/** Room for the axis labels. */
const PLOT = { left: 56, right: 8, top: 24, bottom: 40 };
/** Space between bars, as the dataviz guidance asks. */
const GAP = 2;
/** Radius of the bar ends away from the baseline. */
const RADIUS = 2;

/** Properties of the clicks-over-time chart. */
export interface TimelineChartProps {
  /** Path of the link page, to switch periods. */
  basePath: string;
  /** The period shown. */
  period: TimelinePeriod;
  /** The bars, oldest first. */
  bars: TimelineBar[];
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
 * Bar chart of clicks per hour or per day, drawn on the server as SVG. Each bar has a hover
 * target as tall as the plot and a native tooltip; a table with the same numbers sits below.
 *
 * @param props - Bars, period and language.
 * @returns The chart card's content.
 */
export function TimelineChart({
  basePath,
  period,
  bars,
  locale,
  t,
}: TimelineChartProps) {
  const total = bars.reduce((sum, bar) => sum + bar.clicks, 0);
  const top = niceMax(Math.max(0, ...bars.map(bar => bar.clicks)));
  const plotWidth = WIDTH - PLOT.left - PLOT.right;
  const base = HEIGHT - PLOT.bottom;
  const plotHeight = base - PLOT.top;
  const slot = plotWidth / Math.max(1, bars.length);
  const barWidth = Math.max(1, slot - GAP);
  const labelEvery = period === '48h' ? 6 : 5;
  const y = (value: number) => base - (value / top) * plotHeight;
  const column =
    period === '48h'
      ? t('insights.chart.column.hour')
      : t('insights.chart.column.day');

  return (
    <>
      <div class="card-header chart-header">
        <div>
          <h2 id="timeline-title">{t('insights.chart.title')}</h2>
          <p class="hint">
            {t('insights.chart.summary', {
              count: formatNumber(locale, total),
            })}
          </p>
        </div>
        <nav class="segmented" aria-label={t('insights.period.label')}>
          {TIMELINE_PERIODS.map(option => (
            <a
              href={`${basePath}?period=${option}`}
              aria-current={option === period ? 'true' : undefined}
            >
              {t(`insights.period.${option}`)}
            </a>
          ))}
        </nav>
      </div>
      <svg
        class="chart"
        viewBox={`0 0 ${WIDTH.toString()} ${HEIGHT.toString()}`}
        role="img"
        aria-labelledby="timeline-title"
      >
        {[0, top / 2, top].map(value => (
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
          return (
            <g class="bucket">
              <title>
                {t('insights.chart.bar', {
                  date: bar.title,
                  count: formatNumber(locale, bar.clicks),
                })}
              </title>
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
              {i % labelEvery === 0 ? (
                <text
                  class="tick"
                  x={x + barWidth / 2}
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
