import { describe, expect, it, vi } from 'vitest';
import {
  ListLinksUseCase,
  RECENT_WINDOW_MS,
} from '../../../../src/application/link/list-links.use-case';
import type { LinkListCriteria } from '../../../../src/application/link/types/list-links.types';
import type { LinkListQuery } from '../../../../src/application/ports/link-list.query';
import { buildLink, FixedClock } from '../../../support/fakes';

const NOW = 10 * RECENT_WINDOW_MS;

/**
 * A use case over a query that returns the given links, recording its criteria.
 *
 * @param links - Links the query returns.
 * @returns The use case and the recorded calls.
 */
function setup(links = [buildLink()]) {
  const list = vi.fn((criteria: LinkListCriteria) => {
    void criteria;
    return Promise.resolve(
      links.map(link => ({ link, totalClicks: 3, recentClicks: 1 })),
    );
  });
  const query: LinkListQuery = { list };
  return { useCase: new ListLinksUseCase(query, new FixedClock(NOW)), list };
}

describe('ListLinksUseCase', () => {
  it.each([[''], ['   '], [undefined]])(
    '[ERROR] ignores the empty search %j',
    async search => {
      const { useCase, list } = setup();

      const result = await useCase.execute({ search });

      expect(result.criteria.search).toBeUndefined();
      expect(list.mock.calls[0]?.[0].search).toBeUndefined();
    },
  );

  it('[SUCCESS] lists newest first by default, with a 24-hour window', async () => {
    const { useCase, list } = setup();

    const result = await useCase.execute();

    expect(list).toHaveBeenCalledWith({
      search: undefined,
      sort: 'created',
      direction: 'desc',
      recentSince: NOW - RECENT_WINDOW_MS,
    });
    expect(result.criteria).toEqual({
      search: undefined,
      sort: 'created',
      direction: 'desc',
    });
  });

  it.each([
    ['slug', 'asc'],
    ['clicks', 'desc'],
    ['recent', 'desc'],
  ] as const)(
    '[SUCCESS] sorts by %s in its natural order (%s)',
    async (sort, direction) => {
      const { useCase } = setup();

      expect((await useCase.execute({ sort })).criteria.direction).toBe(
        direction,
      );
    },
  );

  it('[SUCCESS] passes the trimmed search and the chosen order', async () => {
    const { useCase, list } = setup();

    await useCase.execute({
      search: ' promo ',
      sort: 'slug',
      direction: 'desc',
    });

    expect(list.mock.calls[0]?.[0]).toMatchObject({
      search: 'promo',
      sort: 'slug',
      direction: 'desc',
    });
  });

  it('[SUCCESS] adds each link status at the current time', async () => {
    const { useCase } = setup([
      buildLink({ slug: 'live' }),
      buildLink({ slug: 'paused', isActive: false }),
      buildLink({ slug: 'old', expiresAt: NOW }),
    ]);

    const { items } = await useCase.execute();

    expect(items.map(item => item.status)).toEqual([
      'active',
      'paused',
      'expired',
    ]);
    expect(items[0]).toMatchObject({ totalClicks: 3, recentClicks: 1 });
  });
});
