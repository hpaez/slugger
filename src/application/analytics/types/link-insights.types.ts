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

/** Human clicks in one interval of time. */
export interface IntervalClicks {
  /** Start of the interval, epoch milliseconds, a multiple of its length. */
  start: number;
  /** Clicks in it. */
  clicks: number;
}

/** A stored click with its identifier. */
export interface StoredClick extends Click {
  /** Identifier assigned by storage; increases with every click. */
  id: number;
}

/** Clicks over time, ready to be drawn as bars. */
export interface ClickSeries {
  /** How much time each bar covers, in milliseconds. */
  bucketSize: number;
  /**
   * Length of the intervals in {@link counts}: the bucket size under a day, an hour
   * otherwise, so days, weeks and months can follow the panel's time zone.
   */
  interval: number;
  /** Human clicks per interval; intervals without clicks are left out. */
  counts: IntervalClicks[];
}

/** What the link page shows for a range besides its counts. */
export interface LinkInsights {
  /** The range everything was read from. */
  range: TimeRange;
  /** Clicks over time in the range. */
  series: ClickSeries;
  /** The most common values of each dimension in the range, bots excluded. */
  breakdowns: Breakdowns;
  /** The latest clicks in the range, newest first, bots included. */
  latest: StoredClick[];
  /** Clicks in the range that came from bots. */
  botClicks: number;
}
