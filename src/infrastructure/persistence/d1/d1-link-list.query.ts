import type {
  LinkListCriteria,
  LinkSortKey,
  LinkSummary,
} from '../../../application/link/types/list-links.types';
import type { LinkListQuery } from '../../../application/ports/link-list.query';
import { toLink } from './d1-link.repository';
import type { LinkSummaryRow } from './types/d1-rows.types';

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

/** Adapter: the admin link list, computed by one aggregate query in D1. */
export class D1LinkListQuery implements LinkListQuery {
  constructor(private readonly db: D1Database) {}

  async list(criteria: LinkListCriteria): Promise<LinkSummary[]> {
    const pattern =
      criteria.search === undefined ? null : containsPattern(criteria.search);
    const direction = criteria.direction === 'asc' ? 'ASC' : 'DESC';

    const { results } = await this.db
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
      .bind(criteria.recentSince, pattern)
      .all<LinkSummaryRow>();

    return results.map(row => ({
      link: toLink(row),
      totalClicks: row.total_clicks,
      recentClicks: row.recent_clicks,
    }));
  }
}
