import type { Clock } from '../ports/clock';
import type { LinkListQuery } from '../ports/link-list.query';
import type {
  LinkSortKey,
  ListLinksInput,
  ListLinksResult,
  SortDirection,
} from './types/list-links.types';

/** Length of the "recent clicks" window shown in the list. */
export const RECENT_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Natural order of each column: names A to Z, numbers and dates largest first. */
const DEFAULT_DIRECTION: Readonly<Record<LinkSortKey, SortDirection>> = {
  created: 'desc',
  slug: 'asc',
  clicks: 'desc',
  recent: 'desc',
};

/** Use case: list every link with its status and click counts for the admin panel. */
export class ListLinksUseCase {
  constructor(
    private readonly links: LinkListQuery,
    private readonly clock: Clock,
  ) {}

  /** Applies defaults, fetches the rows and works out each link's status. */
  async execute(input: ListLinksInput = {}): Promise<ListLinksResult> {
    const now = this.clock.now();
    const trimmed = input.search?.trim();
    const search = trimmed === '' ? undefined : trimmed;
    const sort = input.sort ?? 'created';
    const direction = input.direction ?? DEFAULT_DIRECTION[sort];

    const summaries = await this.links.list({
      search,
      sort,
      direction,
      recentSince: now - RECENT_WINDOW_MS,
    });

    return {
      items: summaries.map(summary => ({
        ...summary,
        status: summary.link.statusAt(now),
      })),
      criteria: { search, sort, direction },
    };
  }
}
