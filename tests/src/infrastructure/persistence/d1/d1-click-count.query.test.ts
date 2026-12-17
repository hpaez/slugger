import type { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  D1ClickCountQuery,
  MAX_RANGES,
} from '../../../../../src/infrastructure/persistence/d1/d1-click-count.query';
import {
  lastRange,
  sinceCreationRange,
  TIME_WINDOWS,
} from '../../../../../src/domain/analytics/time-window';
import { createTestD1, migratedDatabase } from '../../../../support/d1';
import { insertLink, insertVisits } from '../../../../support/links';

const HOUR = 3_600_000;
const CREATED = 1_700_000_000_000;

describe('D1ClickCountQuery', () => {
  let sqlite: DatabaseSync;
  let query: D1ClickCountQuery;
  let linkId: number;

  beforeEach(() => {
    sqlite = migratedDatabase();
    query = new D1ClickCountQuery(createTestD1(sqlite));
    linkId = insertLink(sqlite, { slug: 'promo', createdAt: CREATED });
  });

  it('[ERROR] refuses more ranges than one statement can bind', async () => {
    const ranges = Array.from({ length: MAX_RANGES + 1 }, () => ({
      from: 0,
      to: 1,
    }));

    await expect(query.countInRanges(linkId, ranges)).rejects.toThrow(
      RangeError,
    );
  });

  it('[ERROR] counts nothing for a link without clicks', async () => {
    expect(
      await query.countInRanges(linkId, [{ from: 0, to: CREATED * 2 }]),
    ).toEqual([{ clicks: 0, visitors: 0 }]);
  });

  it('[SUCCESS] answers no ranges without a query', async () => {
    sqlite.exec('DROP TABLE clicks');

    expect(await query.countInRanges(linkId, [])).toEqual([]);
  });

  it('[SUCCESS] includes the start of a range and excludes its end', async () => {
    insertVisits(sqlite, linkId, [
      { at: CREATED - 1, visitor: 'before' },
      { at: CREATED, visitor: 'a' },
      { at: CREATED + HOUR - 1, visitor: 'b' },
      { at: CREATED + HOUR, visitor: 'c' },
    ]);

    expect(
      await query.countInRanges(linkId, [
        { from: CREATED, to: CREATED + HOUR },
        { from: CREATED + HOUR, to: CREATED + 2 * HOUR },
      ]),
    ).toEqual([
      { clicks: 2, visitors: 2 },
      { clicks: 1, visitors: 1 },
    ]);
  });

  it('[SUCCESS] counts every window on its exact boundaries', async () => {
    const now = CREATED + 400 * 24 * HOUR;
    const visits = TIME_WINDOWS.flatMap(window => {
      const since = sinceCreationRange(window, CREATED);
      const last = lastRange(window, now);
      return [
        { at: since.to - 1, visitor: `in-${window.id}` },
        { at: last.from, visitor: `edge-${window.id}` },
      ];
    });
    const all = [...visits, { at: now, visitor: 'now' }];
    insertVisits(sqlite, linkId, all);

    const ranges = TIME_WINDOWS.flatMap(window => [
      sinceCreationRange(window, CREATED),
      lastRange(window, now),
    ]);
    const counts = await query.countInRanges(linkId, ranges);

    // Every boundary click is counted exactly where `from <= at < to` puts it.
    expect(counts).toEqual(
      ranges.map(({ from, to }) => {
        const clicks = all.filter(v => v.at >= from && v.at < to).length;
        return { clicks, visitors: clicks };
      }),
    );
    // A click one millisecond before a since-creation window ends is inside it, and the
    // one exactly N before now is inside the last-N window.
    expect(counts[0]?.clicks).toBe(1);
    expect(counts[1]).toEqual({ clicks: 2, visitors: 2 });
  });

  it('[SUCCESS] counts distinct visitors and leaves out bots and other links', async () => {
    const other = insertLink(sqlite, { slug: 'other' });
    insertVisits(sqlite, linkId, [
      { at: CREATED, visitor: 'a' },
      { at: CREATED + 1, visitor: 'a' },
      { at: CREATED + 2, visitor: 'b' },
      { at: CREATED + 3 },
      { at: CREATED + 4, visitor: 'bot', isBot: true },
    ]);
    insertVisits(sqlite, other, [{ at: CREATED, visitor: 'z' }]);

    expect(
      await query.countInRanges(linkId, [{ from: CREATED, to: CREATED + 10 }]),
    ).toEqual([{ clicks: 4, visitors: 2 }]);
  });

  it('[SUCCESS] binds the largest number of ranges that fits', async () => {
    insertVisits(sqlite, linkId, [{ at: CREATED, visitor: 'a' }]);
    const ranges = Array.from({ length: MAX_RANGES }, (_, i) => ({
      from: CREATED - i,
      to: CREATED + 1,
    }));

    const counts = await query.countInRanges(linkId, ranges);

    expect(MAX_RANGES).toBe(48);
    expect(counts).toHaveLength(48);
    expect(counts.every(c => c.clicks === 1)).toBe(true);
  });
});
