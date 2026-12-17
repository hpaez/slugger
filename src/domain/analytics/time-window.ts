import type {
  TimeRange,
  TimeWindow,
  WindowProgress,
} from './types/time-window.types';

/** A minute, in milliseconds. */
export const MINUTE = 60 * 1000;

/** An hour, in milliseconds. */
export const HOUR = 60 * MINUTE;

/** A day, in milliseconds. */
export const DAY = 24 * HOUR;

/** A week, in milliseconds. */
export const WEEK = 7 * DAY;

/** A month in analytics: 30 days. */
export const MONTH = 30 * DAY;

/** A year in analytics: 365 days, so 12 months is not 360 days. */
export const YEAR = 365 * DAY;

/** The windows the admin panel reports, shortest first. */
export const TIME_WINDOWS: readonly TimeWindow[] = [
  { id: '1h', duration: HOUR },
  { id: '2h', duration: 2 * HOUR },
  { id: '3h', duration: 3 * HOUR },
  { id: '6h', duration: 6 * HOUR },
  { id: '12h', duration: 12 * HOUR },
  { id: '24h', duration: DAY },
  { id: '1mo', duration: MONTH },
  { id: '3mo', duration: 3 * MONTH },
  { id: '6mo', duration: 6 * MONTH },
  { id: '12mo', duration: YEAR },
];

/**
 * The first part of a link's life: from its creation until the window's length has passed.
 *
 * @param window - The window.
 * @param createdAt - When the link was created.
 * @returns The range.
 */
export function sinceCreationRange(
  window: TimeWindow,
  createdAt: number,
): TimeRange {
  return { from: createdAt, to: createdAt + window.duration };
}

/**
 * The most recent stretch of time: the window's length before now, now included.
 *
 * @param window - The window.
 * @param now - Current time.
 * @returns The range.
 */
export function lastRange(window: TimeWindow, now: number): TimeRange {
  return { from: now - window.duration, to: now + 1 };
}

/**
 * Says whether a link has lived through the whole window yet.
 *
 * @param range - The window's "since creation" range.
 * @param now - Current time.
 * @returns `complete` once the range has ended.
 */
export function progressOf(range: TimeRange, now: number): WindowProgress {
  return now >= range.to ? 'complete' : 'in-progress';
}
