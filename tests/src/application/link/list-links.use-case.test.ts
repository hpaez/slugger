import { describe, expect, it, vi } from 'vitest';
import {
  ListLinksUseCase,
  RECENT_WINDOW_MS,
  summarize,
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
      links.map(link => ({
        link,
        totalClicks: 3,
        recentClicks: 1,
        dailyClicks: [...new Array<number>(29).fill(0), 1],
      })),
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
      dailySince: NOW + 1 - 30 * RECENT_WINDOW_MS,
    });
    expect(result.criteria).toEqual({
      search: undefined,
      sort: 'created',
      direction: 'desc',
      status: undefined,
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

  it('[SUCCESS] shows only the links in the picked state, counting every state', async () => {
    const { useCase } = setup([
      buildLink({ slug: 'live' }),
      buildLink({ slug: 'paused', isActive: false }),
      buildLink({ slug: 'old', expiresAt: NOW }),
    ]);

    const result = await useCase.execute({ status: 'paused' });

    expect(result.items.map(item => item.link.slug.toString())).toEqual([
      'paused',
    ]);
    expect(result.criteria.status).toBe('paused');
    expect(result.summary.counts).toEqual({
      all: 3,
      active: 1,
      paused: 1,
      expired: 1,
    });
  });
});

describe('summarize', () => {
  it('[ERROR] names no busiest link when nothing was clicked', () => {
    const summary = summarize([]);

    expect(summary.top).toBeUndefined();
    expect(summary.dailyClicks).toEqual(new Array(30).fill(0));
    expect(summary.recentClicks).toBe(0);
  });

  it('[SUCCESS] adds up clicks and picks the busiest link of the day', () => {
    const quiet = buildLink({ slug: 'quiet' });
    const busy = buildLink({ slug: 'busy' });
    const day = (n: number) => [...new Array<number>(29).fill(0), n];

    const summary = summarize([
      {
        link: quiet,
        status: 'active',
        totalClicks: 5,
        recentClicks: 1,
        dailyClicks: day(1),
      },
      {
        link: busy,
        status: 'paused',
        totalClicks: 9,
        recentClicks: 4,
        dailyClicks: day(4),
      },
    ]);

    expect(summary.top?.link).toBe(busy);
    expect(summary.recentClicks).toBe(5);
    expect(summary.dailyClicksTotal).toBe(5);
    expect(summary.dailyClicks[29]).toBe(5);
    expect(summary.counts).toEqual({
      all: 2,
      active: 1,
      paused: 1,
      expired: 0,
    });
  });
});
