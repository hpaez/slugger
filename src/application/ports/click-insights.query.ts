import type { TimeRange } from '../../domain/analytics/types/time-window.types';
import type {
  Breakdowns,
  IntervalClicks,
  StoredClick,
} from '../analytics/types/link-insights.types';

/** Read model for the detail of a link's clicks. */
export interface ClickInsightsQuery {
  /**
   * Groups a link's human clicks in a range by every dimension.
   *
   * @returns At most `limit` entries per dimension, most clicks first.
   */
  breakdowns(
    linkId: number,
    range: TimeRange,
    limit: number,
  ): Promise<Breakdowns>;

  /**
   * Counts a link's human clicks in a range per interval of time, intervals starting at
   * multiples of their length since the Unix epoch.
   *
   * @param interval - Length of each interval, in milliseconds.
   * @returns One entry per interval that has clicks, oldest first.
   */
  clicksPerInterval(
    linkId: number,
    range: TimeRange,
    interval: number,
  ): Promise<IntervalClicks[]>;

  /**
   * Counts the clicks in a range that came from bots, which every other figure leaves out.
   *
   * @returns The number of bot clicks.
   */
  botClicks(linkId: number, range: TimeRange): Promise<number>;

  /**
   * Reads a link's latest clicks in a range, bots included.
   *
   * @returns At most `limit` clicks, newest first.
   */
  latestClicks(
    linkId: number,
    range: TimeRange,
    limit: number,
  ): Promise<StoredClick[]>;

  /**
   * Reads a link's clicks stored after a given one, bots included, for exporting in pages.
   *
   * @param afterId - Identifier of the last click already read; 0 to start.
   * @returns At most `limit` clicks, oldest first.
   */
  clicksAfter(
    linkId: number,
    afterId: number,
    limit: number,
  ): Promise<StoredClick[]>;
}
