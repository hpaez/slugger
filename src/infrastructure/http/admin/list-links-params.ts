import {
  LINK_SORT_KEYS,
  type LinkSortKey,
  type ListLinksInput,
  type SortDirection,
} from '../../../application/link/types/list-links.types';

/** Longest search text accepted; anything longer is cut. */
export const MAX_SEARCH_LENGTH = 200;

/**
 * Checks whether a query value names a sortable column.
 *
 * @param value - Raw `sort` parameter.
 * @returns True for one of {@link LINK_SORT_KEYS}.
 */
function isSortKey(value?: string): value is LinkSortKey {
  return (LINK_SORT_KEYS as readonly (string | undefined)[]).includes(value);
}

/**
 * Reads the link list's query parameters (`q`, `sort`, `dir`), ignoring unknown values.
 *
 * @param query - The request's query parameters.
 * @returns The list input for the use case.
 */
export function parseListLinksParams(
  query: Record<string, string | undefined>,
): ListLinksInput {
  const { q, sort, dir } = query;
  const direction: SortDirection | undefined =
    dir === 'asc' || dir === 'desc' ? dir : undefined;
  return {
    search: q?.slice(0, MAX_SEARCH_LENGTH),
    sort: isSortKey(sort) ? sort : undefined,
    direction: isSortKey(sort) ? direction : undefined,
  };
}

/**
 * Builds the URL of the link list for the given criteria, leaving out defaults.
 *
 * @param params - Search text, sort column and direction.
 * @returns A path under `/admin`.
 */
export function linksListHref(params: ListLinksInput): string {
  const query = new URLSearchParams();
  if (params.search) {
    query.set('q', params.search);
  }
  if (params.sort) {
    query.set('sort', params.sort);
  }
  if (params.sort && params.direction) {
    query.set('dir', params.direction);
  }
  const text = query.toString();
  return text ? `/admin?${text}` : '/admin';
}
