import type { TimeRange } from '../../../domain/analytics/types/time-window.types';
import type { Click } from '../../../domain/click/types/click.types';

/** What clicks can be grouped by on the link page. */
export const BREAKDOWN_DIMENSIONS = [
  'country',
  'city',
  'referrer',
  'browser',
  'os',
  'device',
  'language',
] as const;

/** A way of grouping clicks, e.g. by country. */
export type BreakdownDimension = (typeof BREAKDOWN_DIMENSIONS)[number];

/** Human clicks that share one value of a dimension. */
export interface BreakdownEntry {
  /** The shared value; undefined groups the clicks where it is unknown. */
  value?: string;
  /** Clicks with this value. */
  clicks: number;
  /** Distinct visitors among them. */
  visitors: number;
}

/** The most common values of each dimension, most clicks first. */
export type Breakdowns = Record<BreakdownDimension, BreakdownEntry[]>;

/** Human clicks in one clock hour. */
export interface HourlyClicks {
  /** Start of the hour, epoch milliseconds. */
  hour: number;
  /** Clicks in it. */
  clicks: number;
}

/** A stored click with its identifier. */
export interface StoredClick extends Click {
  /** Identifier assigned by storage; increases with every click. */
  id: number;
}

/** Stretch of time the clicks-over-time chart covers. */
export const TIMELINE_PERIODS = ['48h', '30d'] as const;

/** `48h` charts the last two days by hour; `30d` the last 30 days by day. */
export type TimelinePeriod = (typeof TIMELINE_PERIODS)[number];

/** What the link page shows besides the window counts. */
export interface LinkInsights {
  /** When the report was made. */
  generatedAt: number;
  /** The stretch of time {@link hourly} covers. */
  period: TimelinePeriod;
  /** Range the hourly counts were taken from. */
  range: TimeRange;
  /** Human clicks per hour; hours without clicks are left out. */
  hourly: HourlyClicks[];
  /** The most common values of each dimension, bots excluded. */
  breakdowns: Breakdowns;
  /** The latest clicks, newest first, bots included. */
  latest: StoredClick[];
}
