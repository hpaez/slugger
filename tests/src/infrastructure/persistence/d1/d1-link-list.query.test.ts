import type { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import type { LinkListCriteria } from '../../../../../src/application/link/types/list-links.types';
import {
  containsPattern,
  D1LinkListQuery,
} from '../../../../../src/infrastructure/persistence/d1/d1-link-list.query';
import { createTestD1, migratedDatabase } from '../../../../support/d1';
import { insertClicks, insertLink } from '../../../../support/links';

const HOUR = 60 * 60 * 1000;
const NOW = 1000 * HOUR;

describe('containsPattern', () => {
  it('[SUCCESS] escapes LIKE wildcards and the escape character', () => {
    expect(containsPattern('50%_off\\')).toBe('%50\\%\\_off\\\\%');
  });
});

describe('D1LinkListQuery', () => {
  let sqlite: DatabaseSync;
  let query: D1LinkListQuery;

  /**
   * Lists links, newest first unless a test says otherwise.
   *
   * @param criteria - Criteria to change.
   * @returns The slugs in order, with their counts.
   */
  async function list(criteria: Partial<LinkListCriteria> = {}) {
    const rows = await query.list({
      sort: 'created',
      direction: 'desc',
      recentSince: NOW - 24 * HOUR,
      ...criteria,
    });
    return rows.map(row => ({
      slug: row.link.slug.toString(),
      total: row.totalClicks,
      recent: row.recentClicks,
    }));
  }

  beforeEach(() => {
    sqlite = migratedDatabase();
    query = new D1LinkListQuery(createTestD1(sqlite));
  });

  it('[ERROR] returns nothing when there are no links', async () => {
    expect(await list()).toEqual([]);
  });

  it('[ERROR] treats wildcards in the search as plain text', async () => {
    insertLink(sqlite, { slug: 'sale', title: '50% off' });
    insertLink(sqlite, { slug: 'other', title: '500 items' });

    expect((await list({ search: '50%' })).map(row => row.slug)).toEqual([
      'sale',
    ]);
    expect(await list({ search: '_' })).toEqual([]);
  });

  it('[ERROR] does not count bots', async () => {
    const id = insertLink(sqlite, { slug: 'promo' });
    insertClicks(sqlite, id, [NOW - HOUR], 1);
    insertClicks(sqlite, id, [NOW - HOUR]);

    expect(await list()).toEqual([{ slug: 'promo', total: 1, recent: 1 }]);
  });

  it('[SUCCESS] counts all clicks and those in the recent window', async () => {
    const id = insertLink(sqlite, { slug: 'promo' });
    insertClicks(sqlite, id, [
      NOW - 48 * HOUR,
      NOW - 24 * HOUR - 1,
      NOW - 24 * HOUR,
      NOW - 1,
    ]);
    insertLink(sqlite, { slug: 'quiet' });

    expect(await list({ sort: 'slug', direction: 'asc' })).toEqual([
      { slug: 'promo', total: 4, recent: 2 },
      { slug: 'quiet', total: 0, recent: 0 },
    ]);
  });

  it('[SUCCESS] finds text in the slug, title or destination, ignoring case', async () => {
    insertLink(sqlite, { slug: 'Launch' });
    insertLink(sqlite, { slug: 'a', title: 'Big LAUNCH day' });
    insertLink(sqlite, {
      slug: 'b',
      destination: 'https://example.com/launch-notes',
    });
    insertLink(sqlite, { slug: 'unrelated' });

    const slugs = (
      await list({ search: 'launch', sort: 'slug', direction: 'asc' })
    ).map(row => row.slug);

    expect(slugs).toEqual(['a', 'b', 'Launch']);
  });

  it('[SUCCESS] maps the link of each row', async () => {
    insertLink(sqlite, {
      slug: 'promo',
      title: 'Promo',
      isActive: 0,
      expiresAt: 5,
      createdAt: 3,
    });

    const [row] = await query.list({
      sort: 'created',
      direction: 'desc',
      recentSince: 0,
    });

    expect(row?.link).toMatchObject({
      title: 'Promo',
      isActive: false,
      expiresAt: 5,
      createdAt: 3,
    });
  });

  describe('sorting', () => {
    beforeEach(() => {
      const a = insertLink(sqlite, { slug: 'alpha', createdAt: 3 });
      const b = insertLink(sqlite, { slug: 'Bravo', createdAt: 1 });
      const c = insertLink(sqlite, { slug: 'charlie', createdAt: 2 });
      insertClicks(sqlite, a, [0, 0, NOW]);
      insertClicks(sqlite, b, [NOW, NOW]);
      insertClicks(sqlite, c, [0, 0, 0, 0]);
    });

    it.each([
      ['created', 'desc', ['alpha', 'charlie', 'Bravo']],
      ['created', 'asc', ['Bravo', 'charlie', 'alpha']],
      ['slug', 'asc', ['alpha', 'Bravo', 'charlie']],
      ['slug', 'desc', ['charlie', 'Bravo', 'alpha']],
      ['clicks', 'desc', ['charlie', 'alpha', 'Bravo']],
      ['clicks', 'asc', ['Bravo', 'alpha', 'charlie']],
      ['recent', 'desc', ['Bravo', 'alpha', 'charlie']],
    ] as const)('[SUCCESS] sorts by %s %s', async (sort, direction, slugs) => {
      expect((await list({ sort, direction })).map(row => row.slug)).toEqual(
        slugs,
      );
    });

    it('[SUCCESS] breaks ties with the newest link first', async () => {
      insertLink(sqlite, { slug: 'delta', createdAt: 3 });

      expect(
        (await list({ sort: 'created', direction: 'desc' })).map(
          row => row.slug,
        ),
      ).toEqual(['delta', 'alpha', 'charlie', 'Bravo']);
    });
  });
});
