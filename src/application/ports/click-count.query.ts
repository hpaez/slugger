import type { TimeRange } from '../../domain/analytics/types/time-window.types';
import type { ClickCount } from '../analytics/types/link-analytics.types';

/** Read model that counts a link's clicks over spans of time. */
export interface ClickCountQuery {
  /**
   * Counts a link's human clicks and distinct visitors in each range, bots excluded.
   *
   * @returns One count per range, in the same order.
   */
  countInRanges(
    linkId: number,
    ranges: readonly TimeRange[],
  ): Promise<ClickCount[]>;
}
