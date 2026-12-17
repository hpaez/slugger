import {
  DAY,
  HOUR,
  lastRange,
  MINUTE,
  MONTH,
  progressOf,
  sinceCreationRange,
  TIME_WINDOWS,
  WEEK,
  YEAR,
} from './time-window';
import type {
  AllTimeId,
  Period,
  PeriodWindowId,
  ResolvedPeriod,
  WindowAnchor,
} from './types/period.types';

/** Identifier of the period that covers the whole life of a link. */
export const ALL_TIME: AllTimeId = 'all';

/** Every period the admin can pick, the whole life of the link first. */
export const PERIOD_WINDOW_IDS: readonly PeriodWindowId[] = [
  ALL_TIME,
  ...TIME_WINDOWS.map(window => window.id),
];

/** The ways a window can be measured, the default first. */
export const WINDOW_ANCHORS: readonly WindowAnchor[] = ['last', 'creation'];

/** What the link page shows until the admin picks something else. */
export const DEFAULT_PERIOD: Period = { windowId: ALL_TIME, anchor: 'last' };

/**
 * Bucket size for each span, as the longest span it serves; the first that fits wins. Sizes
 * under a day divide an hour, so buckets line up with the clock in whole-hour time zones.
 */
const BUCKET_SIZES: readonly (readonly [maxSpan: number, size: number])[] = [
  [HOUR, 2 * MINUTE],
  [3 * HOUR, 5 * MINUTE],
  [6 * HOUR, 10 * MINUTE],
  [12 * HOUR, 15 * MINUTE],
  [DAY, 30 * MINUTE],
  [3 * DAY, HOUR],
  [3 * MONTH, DAY],
  [YEAR, WEEK],
];

/**
 * Turns a period into the instants it covers for one link. A window is cut to the link's
 * life: it never starts before the link was created nor ends after now.
 *
 * @param period - The period the admin picked.
 * @param createdAt - When the link was created.
 * @param now - Current time.
 * @returns The range and whether a since-creation window has fully elapsed.
 */
export function resolvePeriod(
  period: Period,
  createdAt: number,
  now: number,
): ResolvedPeriod {
  const lifetime = { from: createdAt, to: now + 1 };
  const window = TIME_WINDOWS.find(w => w.id === period.windowId);
  if (!window) {
    return { range: lifetime, progress: 'complete' };
  }
  if (period.anchor === 'creation') {
    const range = sinceCreationRange(window, createdAt);
    return {
      range: { from: range.from, to: Math.min(range.to, lifetime.to) },
      progress: progressOf(range, now),
    };
  }
  const range = lastRange(window, now);
  return {
    range: { from: Math.max(range.from, createdAt), to: range.to },
    progress: 'complete',
  };
}

/**
 * Picks how much time each bar of the clicks chart covers, so a span gets a few dozen bars.
 *
 * @param span - Length of the range, in milliseconds.
 * @returns The bucket size: minutes or an hour for short spans, then a day, a week or a month.
 */
export function bucketSizeFor(span: number): number {
  return BUCKET_SIZES.find(([maxSpan]) => span <= maxSpan)?.[1] ?? MONTH;
}
