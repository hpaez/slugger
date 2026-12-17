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
  /** Show only links in this state; every link when omitted. */
  status?: LinkStatus;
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
  /**
   * Start of the daily series, epoch milliseconds: day 0 is the 24 hours from this instant,
   * and the series has {@link DAILY_CLICKS_DAYS} days.
   */
  dailySince: number;
}

/** Days in each link's daily click series, the last one ending now. */
export const DAILY_CLICKS_DAYS = 30;

/** A link with its click counts, bots excluded. */
export interface LinkSummary {
  /** The link. */
  link: Link;
  /** Clicks since the link was created. */
  totalClicks: number;
  /** Clicks in the recent window. */
  recentClicks: number;
  /** Clicks per stretch of 24 hours, oldest first, the last one ending now. */
  dailyClicks: number[];
}

/** A row of the admin link list. */
export interface LinkListItem extends LinkSummary {
  /** Whether the link redirects now. */
  status: LinkStatus;
}

/** Links that match the search, by state. */
export type LinkStatusCounts = Record<LinkStatus | 'all', number>;

/** Figures across every link that matches the search, whatever its state. */
export interface LinkListSummary {
  /** Clicks in the last 24 hours. */
  recentClicks: number;
  /** Clicks in the daily series, the last {@link DAILY_CLICKS_DAYS} days. */
  dailyClicksTotal: number;
  /** Clicks per day across every link, oldest first. */
  dailyClicks: number[];
  /** The link with most clicks in the last 24 hours, when any has some. */
  top?: LinkSummary;
  /** Links by state. */
  counts: LinkStatusCounts;
}

/** The link list, with the criteria actually applied. */
export interface ListLinksResult {
  /** Rows, in order, only those in the picked state. */
  items: LinkListItem[];
  /** Figures across every link that matches the search. */
  summary: LinkListSummary;
  /** Criteria used, after defaults. */
  criteria: Omit<LinkListCriteria, 'recentSince' | 'dailySince'> & {
    /** The picked state, if any. */
    status?: LinkStatus;
  };
}
