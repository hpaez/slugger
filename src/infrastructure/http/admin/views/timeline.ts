import type { LinkInsights } from '../../../../application/analytics/types/link-insights.types';
import {
  formatDateTime,
  formatHour,
  formatShortDay,
} from '../../../i18n/formatters';
import type { Locale } from '../../../i18n/types/i18n.types';
import { epochToZonedDateTime } from '../../../i18n/zoned-time';

const HOUR = 60 * 60 * 1000;

/** Days the daily chart shows. */
export const TIMELINE_DAYS = 30;

/** One bar of the clicks-over-time chart. */
export interface TimelineBar {
  /** Start of the bar's hour or day, epoch milliseconds. */
  start: number;
  /** Short label for the axis, e.g. "14:00" or "Dec 17". */
  label: string;
  /** Full label for tooltips and the table, e.g. "Dec 17, 2026, 2:00 PM". */
  title: string;
  /** Human clicks. */
  clicks: number;
}

/**
 * Turns hourly counts into the chart's bars, in the panel's time zone: one bar per hour for
 * the last 48 hours, or one per local day for the last 30 days. Periods without clicks get
 * an empty bar, so the axis is even.
 *
 * @param insights - Hourly counts and the range they cover.
 * @param locale - Display language.
 * @param timeZone - IANA time zone of the panel.
 * @returns The bars, oldest first.
 */
export function timelineBars(
  insights: Pick<LinkInsights, 'period' | 'range' | 'hourly'>,
  locale: Locale,
  timeZone: string,
): TimelineBar[] {
  const counts = new Map(insights.hourly.map(h => [h.hour, h.clicks]));
  const hours: number[] = [];
  for (let hour = insights.range.from; hour < insights.range.to; hour += HOUR) {
    hours.push(hour);
  }

  if (insights.period === '48h') {
    return hours.map(hour => ({
      start: hour,
      label: formatHour(locale, hour, timeZone),
      title: formatDateTime(locale, hour, timeZone),
      clicks: counts.get(hour) ?? 0,
    }));
  }

  const days = new Map<string, TimelineBar>();
  for (const hour of hours) {
    const key = epochToZonedDateTime(hour, timeZone).slice(0, 10);
    const day = days.get(key);
    if (day) {
      day.clicks += counts.get(hour) ?? 0;
    } else {
      days.set(key, {
        start: hour,
        label: formatShortDay(locale, hour, timeZone),
        title: formatShortDay(locale, hour, timeZone),
        clicks: counts.get(hour) ?? 0,
      });
    }
  }
  // The range starts a day early, so the oldest local day may be partial: drop it.
  return [...days.values()].slice(-TIMELINE_DAYS);
}
