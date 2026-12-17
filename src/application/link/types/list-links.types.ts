import type { Link } from '../../../domain/link/link';
import type { LinkStatus } from '../../../domain/link/types/link.types';

/** Columns the link list can be sorted by. */
export const LINK_SORT_KEYS = ['created', 'slug', 'clicks', 'recent'] as const;

/** A column the link list can be sorted by; `recent` is clicks in the last 24 hours. */
export type LinkSortKey = (typeof LINK_SORT_KEYS)[number];

/** Sort order. */
export type SortDirection = 'asc' | 'desc';

/** How the admin wants the list. */
export interface ListLinksInput {
  /** Text to look for in the slug, title or destination. */
  search?: string;
  /** Column to sort by; newest first when omitted. */
  sort?: LinkSortKey;
  /** Sort order; each column has a natural default. */
  direction?: SortDirection;
}

/** What the list query needs to fetch the rows. */
export interface LinkListCriteria {
  /** Trimmed, non-empty search text. */
  search?: string;
  /** Column to sort by. */
  sort: LinkSortKey;
  /** Sort order. */
  direction: SortDirection;
  /** Start of the "recent clicks" window, epoch milliseconds. */
  recentSince: number;
}

/** A link with its click counts, bots excluded. */
export interface LinkSummary {
  /** The link. */
  link: Link;
  /** Clicks since the link was created. */
  totalClicks: number;
  /** Clicks in the recent window. */
  recentClicks: number;
}

/** A row of the admin link list. */
export interface LinkListItem extends LinkSummary {
  /** Whether the link redirects now. */
  status: LinkStatus;
}

/** The link list, with the criteria actually applied. */
export interface ListLinksResult {
  /** Rows, in order. */
  items: LinkListItem[];
  /** Criteria used, after defaults. */
  criteria: Omit<LinkListCriteria, 'recentSince'>;
}
