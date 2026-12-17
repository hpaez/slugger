import type { LinkInsights } from '../../../../application/analytics/types/link-insights.types';
import { DAY } from '../../../../domain/analytics/time-window';
import {
  formatDate,
  formatDateTime,
  formatDayHour,
  formatHour,
  formatShortDay,
} from '../../../i18n/formatters';
import type { Locale } from '../../../i18n/types/i18n.types';

/** One bar of the clicks-over-time chart. */
export interface TimelineBar {
  /** Short label for the axis, e.g. "14:00" or "Dec 17". */
  label: string;
  /** Full label for tooltips and the table, e.g. "Dec 17, 2026, 2:00 PM". */
  title: string;
  /** Human clicks. */
  clicks: number;
}

/** What the bars are read from. */
type SeriesSource = Pick<LinkInsights, 'range' | 'series'>;

/**
 * Bars shorter than a day: one per bucket, lined up with the clock. The axis shows the day
 * too when the range is longer than a day.
 *
 * @param source - The range and its counts per bucket.
 * @param locale - Display language.
 * @param timeZone - IANA time zone of the panel.
 * @returns The bars, oldest first.
 */
function clockBars(
  { range, series }: SeriesSource,
  locale: Locale,
  timeZone: string,
): TimelineBar[] {
  const size = series.bucketSize;
  const counts = new Map(series.counts.map(c => [c.start, c.clicks]));
  const label = range.to - range.from > DAY ? formatDayHour : formatHour;
  const bars: TimelineBar[] = [];
  for (
    let start = Math.floor(range.from / size) * size;
    start < range.to;
    start += size
  ) {
    bars.push({
      label: label(locale, start, timeZone),
      title: formatDateTime(locale, start, timeZone),
      clicks: counts.get(start) ?? 0,
    });
  }
  return bars;
}

/**
 * Bars of whole local days: one per day, week or 30 days, counted from the range's first day
 * in the panel's time zone.
 *
 * @param source - The range and its hourly counts.
 * @param locale - Display language.
 * @param timeZone - IANA time zone of the panel.
 * @returns The bars, oldest first.
 */
function calendarBars(
  { range, series }: SeriesSource,
  locale: Locale,
  timeZone: string,
): TimelineBar[] {
  // One formatter for every count: `en-CA` writes dates as YYYY-MM-DD.
  const isoDate = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const dayNumber = (epochMs: number) =>
    Date.parse(isoDate.format(epochMs)) / DAY;
  const daysPerBar = Math.round(series.bucketSize / DAY);
  const firstDay = dayNumber(range.from);
  const lastDay = dayNumber(range.to - 1);
  const size = Math.floor((lastDay - firstDay) / daysPerBar) + 1;

  const clicks = new Array<number>(size).fill(0);
  for (const count of series.counts) {
    const bar = Math.floor((dayNumber(count.start) - firstDay) / daysPerBar);
    if (bar >= 0 && bar < size) {
      clicks[bar] = (clicks[bar] ?? 0) + count.clicks;
    }
  }

  // Days are drawn from UTC midnights, so labels name the local calendar day.
  return clicks.map((total, i) => {
    const first = (firstDay + i * daysPerBar) * DAY;
    const last = Math.min(firstDay + (i + 1) * daysPerBar - 1, lastDay) * DAY;
    return {
      label: formatShortDay(locale, first, 'UTC'),
      title:
        first === last
          ? formatDate(locale, first, 'UTC')
          : `${formatDate(locale, first, 'UTC')} – ${formatDate(locale, last, 'UTC')}`,
      clicks: total,
    };
  });
}

/**
 * Turns the counts of a range into the chart's bars, in the panel's time zone. Buckets
 * without clicks get an empty bar, so the axis is even.
 *
 * @param source - The range and its click series.
 * @param locale - Display language.
 * @param timeZone - IANA time zone of the panel.
 * @returns The bars, oldest first.
 */
export function timelineBars(
  source: SeriesSource,
  locale: Locale,
  timeZone: string,
): TimelineBar[] {
  return source.series.bucketSize < DAY
    ? clockBars(source, locale, timeZone)
    : calendarBars(source, locale, timeZone);
}
