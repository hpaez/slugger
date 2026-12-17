import {
  DAILY_CLICKS_DAYS,
  type LinkListCriteria,
  type LinkSortKey,
  type LinkSummary,
} from '../../../application/link/types/list-links.types';
import type { LinkListQuery } from '../../../application/ports/link-list.query';
import { toLink } from './d1-link.repository';
import type { DailyClicksRow, LinkSummaryRow } from './types/d1-rows.types';

const DAY = 24 * 60 * 60 * 1000;

/** SQL expression for each sort key; only these constants ever reach the statement. */
const ORDER_BY: Readonly<Record<LinkSortKey, string>> = {
  created: 'l.created_at',
  slug: 'l.slug',
  clicks: 'total_clicks',
  recent: 'recent_clicks',
};

/**
 * Escapes the LIKE wildcards in user input so `50%` matches the text "50%".
 *
 * @param text - Search text.
 * @returns A pattern that matches the text anywhere.
 */
export function containsPattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, char => `\\${char}`)}%`;
}

/** Adapter: the admin link list, computed by two aggregate queries sent to D1 together. */
export class D1LinkListQuery implements LinkListQuery {
  constructor(private readonly db: D1Database) {}

  async list(criteria: LinkListCriteria): Promise<LinkSummary[]> {
    const pattern =
      criteria.search === undefined ? null : containsPattern(criteria.search);
    const direction = criteria.direction === 'asc' ? 'ASC' : 'DESC';

    const listStatement = this.db
      .prepare(
        `SELECT l.*,
                COUNT(c.id) AS total_clicks,
                COUNT(CASE WHEN c.clicked_at >= ?1 THEN 1 END) AS recent_clicks
           FROM links l
           LEFT JOIN clicks c ON c.link_id = l.id AND c.is_bot = 0
          WHERE ?2 IS NULL
             OR l.slug LIKE ?2 ESCAPE '\\'
             OR l.destination_url LIKE ?2 ESCAPE '\\'
             OR l.title LIKE ?2 ESCAPE '\\'
          GROUP BY l.id
          ORDER BY ${ORDER_BY[criteria.sort]} ${direction}, l.id DESC`,
      )
      .bind(criteria.recentSince, pattern);
    // Every link's clicks per day in one pass over the recent clicks.
    const dailyStatement = this.db
      .prepare(
        `SELECT link_id, CAST((clicked_at - ?1) / ?2 AS INTEGER) AS day,
                COUNT(*) AS clicks
           FROM clicks
          WHERE clicked_at >= ?1 AND is_bot = 0
          GROUP BY link_id, day`,
      )
      .bind(criteria.dailySince, DAY);
    const [list, daily] = await this.db.batch([listStatement, dailyStatement]);

    const series = new Map<number, number[]>();
    for (const row of (daily?.results ?? []) as DailyClicksRow[]) {
      if (row.day < DAILY_CLICKS_DAYS) {
        const days =
          series.get(row.link_id) ??
          new Array<number>(DAILY_CLICKS_DAYS).fill(0);
        days[row.day] = row.clicks;
        series.set(row.link_id, days);
      }
    }

    return ((list?.results ?? []) as LinkSummaryRow[]).map(row => ({
      link: toLink(row),
      totalClicks: row.total_clicks,
      recentClicks: row.recent_clicks,
      dailyClicks:
        series.get(row.id) ?? new Array<number>(DAILY_CLICKS_DAYS).fill(0),
    }));
  }
}
