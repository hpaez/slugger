import type { TimeRange } from '../../domain/analytics/types/time-window.types';
import type {
  Breakdowns,
  HourlyClicks,
  StoredClick,
} from '../analytics/types/link-insights.types';

/** Read model for the detail of a link's clicks. */
export interface ClickInsightsQuery {
  /**
   * Groups a link's human clicks by every dimension.
   *
   * @returns At most `limit` entries per dimension, most clicks first.
   */
  breakdowns(linkId: number, limit: number): Promise<Breakdowns>;

  /**
   * Counts a link's human clicks per clock hour (UTC) in a range.
   *
   * @returns One entry per hour that has clicks, oldest first.
   */
  hourlyClicks(linkId: number, range: TimeRange): Promise<HourlyClicks[]>;

  /**
   * Reads a link's latest clicks, bots included.
   *
   * @returns At most `limit` clicks, newest first.
   */
  latestClicks(linkId: number, limit: number): Promise<StoredClick[]>;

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
