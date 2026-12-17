import { describe, expect, it } from 'vitest';
import {
  linksListHref,
  MAX_SEARCH_LENGTH,
  parseListLinksParams,
} from '../../../../../src/infrastructure/http/admin/list-links-params';

describe('parseListLinksParams', () => {
  it('[ERROR] ignores unknown sort columns and directions', () => {
    expect(
      parseListLinksParams({
        sort: 'title; DROP TABLE links',
        dir: 'up',
        status: 'deleted',
      }),
    ).toEqual({
      search: undefined,
      status: undefined,
      sort: undefined,
      direction: undefined,
    });
  });

  it('[ERROR] ignores a direction without a column', () => {
    expect(parseListLinksParams({ dir: 'asc' }).direction).toBeUndefined();
  });

  it('[ERROR] cuts a long search', () => {
    const search = parseListLinksParams({ q: 'x'.repeat(500) }).search;

    expect(search).toHaveLength(MAX_SEARCH_LENGTH);
  });

  it('[SUCCESS] reads search, status, column and direction', () => {
    expect(
      parseListLinksParams({
        q: 'promo',
        status: 'paused',
        sort: 'clicks',
        dir: 'asc',
      }),
    ).toEqual({
      search: 'promo',
      status: 'paused',
      sort: 'clicks',
      direction: 'asc',
    });
  });
});

describe('linksListHref', () => {
  it('[ERROR] leaves out a direction without a column', () => {
    expect(linksListHref({ direction: 'asc' })).toBe('/admin');
  });

  it('[SUCCESS] links to the plain list with no criteria', () => {
    expect(linksListHref({})).toBe('/admin');
  });

  it('[SUCCESS] encodes every criterion', () => {
    expect(
      linksListHref({
        search: 'a&b c',
        status: 'expired',
        sort: 'slug',
        direction: 'desc',
      }),
    ).toBe('/admin?q=a%26b+c&status=expired&sort=slug&dir=desc');
  });
});
