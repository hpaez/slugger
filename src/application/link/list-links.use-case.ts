import type { LinkStatus } from '../../domain/link/types/link.types';
import type { Clock } from '../ports/clock';
import type { LinkListQuery } from '../ports/link-list.query';
import {
  DAILY_CLICKS_DAYS,
  type LinkListItem,
  type LinkListSummary,
  type LinkSortKey,
  type ListLinksInput,
  type ListLinksResult,
  type SortDirection,
} from './types/list-links.types';

/** Length of the "recent clicks" window shown in the list. */
export const RECENT_WINDOW_MS = 24 * 60 * 60 * 1000;

/** States a link can be in, in the order the list offers them. */
export const LINK_STATUSES: readonly LinkStatus[] = [
  'active',
  'paused',
  'expired',
];

/** Natural order of each column: names A to Z, numbers and dates largest first. */
const DEFAULT_DIRECTION: Readonly<Record<LinkSortKey, SortDirection>> = {
  created: 'desc',
  slug: 'asc',
  clicks: 'desc',
  recent: 'desc',
};

/**
 * Adds up the rows of the list: clicks across every link, the busiest one and the count of
 * each state.
 *
 * @param items - Every link that matches the search.
 * @returns The summary.
 */
export function summarize(items: readonly LinkListItem[]): LinkListSummary {
  const dailyClicks = Array.from({ length: DAILY_CLICKS_DAYS }, (_, day) =>
    items.reduce((sum, item) => sum + (item.dailyClicks[day] ?? 0), 0),
  );
  const top = items.reduce<LinkListItem | undefined>(
    (best, item) =>
      item.recentClicks > (best?.recentClicks ?? 0) ? item : best,
    undefined,
  );
  const counts = { all: items.length, active: 0, paused: 0, expired: 0 };
  for (const item of items) {
    counts[item.status] += 1;
  }
  return {
    recentClicks: items.reduce((sum, item) => sum + item.recentClicks, 0),
    dailyClicksTotal: dailyClicks.reduce((sum, clicks) => sum + clicks, 0),
    dailyClicks,
    top,
    counts,
  };
}

/** Use case: list every link with its status and click counts for the admin panel. */
export class ListLinksUseCase {
  constructor(
    private readonly links: LinkListQuery,
    private readonly clock: Clock,
  ) {}

  /** Applies defaults, fetches the rows, works out each link's status and sums them up. */
  async execute(input: ListLinksInput = {}): Promise<ListLinksResult> {
    const now = this.clock.now();
    const trimmed = input.search?.trim();
    const search = trimmed === '' ? undefined : trimmed;
    const sort = input.sort ?? 'created';
    const direction = input.direction ?? DEFAULT_DIRECTION[sort];
    const { status } = input;

    const summaries = await this.links.list({
      search,
      sort,
      direction,
      recentSince: now - RECENT_WINDOW_MS,
      dailySince: now + 1 - DAILY_CLICKS_DAYS * RECENT_WINDOW_MS,
    });
    // A link's state depends on the clock, so it is worked out here rather than in SQL.
    const items = summaries.map(summary => ({
      ...summary,
      status: summary.link.statusAt(now),
    }));

    return {
      items:
        status === undefined
          ? items
          : items.filter(item => item.status === status),
      summary: summarize(items),
      criteria: { search, sort, direction, status },
    };
  }
}
