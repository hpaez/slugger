import type { ClickCount } from '../../../application/analytics/types/link-analytics.types';
import type { ClickCountQuery } from '../../../application/ports/click-count.query';
import type { TimeRange } from '../../../domain/analytics/types/time-window.types';
import type { RangeCountsRow } from './types/d1-rows.types';

/** D1 accepts at most 100 bound parameters per statement. */
const MAX_PARAMETERS = 100;

/** Parameters besides the two per range: link, lower and upper bound of the scan. */
const FIXED_PARAMETERS = 3;

/** Most ranges one statement can count. */
export const MAX_RANGES = Math.floor((MAX_PARAMETERS - FIXED_PARAMETERS) / 2);

/**
 * Adapter: counts every range in one pass over the link's clicks. The scan is limited to the
 * span that covers all ranges, so the `(link_id, clicked_at)` index serves it, and each range
 * becomes a pair of conditional aggregates.
 */
export class D1ClickCountQuery implements ClickCountQuery {
  constructor(private readonly db: D1Database) {}

  async countInRanges(
    linkId: number,
    ranges: readonly TimeRange[],
  ): Promise<ClickCount[]> {
    if (ranges.length === 0) {
      return [];
    }
    if (ranges.length > MAX_RANGES) {
      throw new RangeError(
        `At most ${MAX_RANGES.toString()} ranges fit in one query`,
      );
    }

    const columns = ranges.flatMap((_, i) => {
      const from = `?${(FIXED_PARAMETERS + 2 * i + 1).toString()}`;
      const to = `?${(FIXED_PARAMETERS + 2 * i + 2).toString()}`;
      const inRange = `clicked_at >= ${from} AND clicked_at < ${to}`;
      return [
        `COUNT(CASE WHEN ${inRange} THEN 1 END) AS clicks_${i.toString()}`,
        `COUNT(DISTINCT CASE WHEN ${inRange} THEN visitor_id END) AS visitors_${i.toString()}`,
      ];
    });
    const from = Math.min(...ranges.map(range => range.from));
    const to = Math.max(...ranges.map(range => range.to));

    const row = await this.db
      .prepare(
        `SELECT ${columns.join(',\n       ')}
           FROM clicks
          WHERE link_id = ?1 AND is_bot = 0
            AND clicked_at >= ?2 AND clicked_at < ?3`,
      )
      .bind(
        linkId,
        from,
        to,
        ...ranges.flatMap(range => [range.from, range.to]),
      )
      .first<RangeCountsRow>();

    return ranges.map((_, i) => ({
      clicks: row?.[`clicks_${i.toString()}`] ?? 0,
      visitors: row?.[`visitors_${i.toString()}`] ?? 0,
    }));
  }
}
