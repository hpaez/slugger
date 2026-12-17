import type { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Click } from '../../../../../src/domain/click/types/click.types';
import { D1ClickInsightsQuery } from '../../../../../src/infrastructure/persistence/d1/d1-click-insights.query';
import { D1ClickRepository } from '../../../../../src/infrastructure/persistence/d1/d1-click.repository';
import { createTestD1, migratedDatabase } from '../../../../support/d1';
import { buildBareClick, buildFullClick } from '../../../../support/fakes';
import { insertLink } from '../../../../support/links';

const HOUR = 3_600_000;
const T = 1_700_000_000_000;
const EVERYTHING = { from: 0, to: Number.MAX_SAFE_INTEGER };

describe('D1ClickInsightsQuery', () => {
  let sqlite: DatabaseSync;
  let query: D1ClickInsightsQuery;
  let clicks: D1ClickRepository;
  let linkId: number;

  /**
   * Stores clicks for the link under test.
   *
   * @param list - The clicks; their link is replaced.
   */
  async function save(list: readonly Partial<Click>[]) {
    for (const click of list) {
      // Clicks must keep their order, as storage identifiers do.
      // eslint-disable-next-line no-await-in-loop
      await clicks.save(buildBareClick({ ...click, linkId }));
    }
  }

  beforeEach(() => {
    sqlite = migratedDatabase();
    const db = createTestD1(sqlite);
    query = new D1ClickInsightsQuery(db);
    clicks = new D1ClickRepository(db);
    linkId = insertLink(sqlite, { slug: 'promo' });
  });

  it('[ERROR] gives empty results for a link without clicks', async () => {
    const breakdowns = await query.breakdowns(linkId, EVERYTHING, 10);

    expect(Object.values(breakdowns).every(list => list.length === 0)).toBe(
      true,
    );
    expect(Object.keys(breakdowns)).toEqual([
      'country',
      'city',
      'referrer',
      'browser',
      'os',
      'device',
      'language',
    ]);
    expect(await query.clicksPerInterval(linkId, EVERYTHING, HOUR)).toEqual([]);
    expect(await query.latestClicks(linkId, EVERYTHING, 5)).toEqual([]);
    expect(await query.clicksAfter(linkId, 0, 5)).toEqual([]);
    expect(await query.botClicks(linkId, EVERYTHING)).toBe(0);
  });

  it('[SUCCESS] reads back every field of a stored click', async () => {
    const full = buildFullClick({ linkId });
    await clicks.save(full);
    await clicks.save(buildBareClick({ linkId, isBot: true }));

    const [first, second] = await query.clicksAfter(linkId, 0, 10);

    expect(first).toEqual({ ...full, id: first?.id });
    expect(second).toMatchObject({
      isBot: true,
      geo: { country: undefined, isEuCountry: undefined },
      source: { referrerType: 'direct' },
      client: { deviceType: undefined },
      privacy: { doNotTrack: undefined },
    });
  });

  it('[SUCCESS] groups human clicks by each dimension, most clicks first', async () => {
    const chile = { country: 'CL', city: 'Santiago' };
    await save([
      {
        visitorId: 'a',
        geo: chile,
        client: {
          browserName: 'Chrome',
          deviceType: 'mobile',
          language: 'es-CL',
          osName: 'iOS',
        },
      },
      {
        visitorId: 'a',
        geo: chile,
        client: { browserName: 'Chrome' },
        source: { referrerType: 'social', referrerHost: 't.co' },
      },
      { visitorId: 'b', geo: { country: 'AR', city: 'Córdoba' } },
      { visitorId: 'c', geo: { city: 'Nowhere' } },
      { visitorId: 'bot', isBot: true, geo: { country: 'US' } },
    ]);

    const breakdowns = await query.breakdowns(linkId, EVERYTHING, 10);

    expect(breakdowns.country).toEqual([
      { value: 'CL', clicks: 2, visitors: 1 },
      { value: 'AR', clicks: 1, visitors: 1 },
      { value: undefined, clicks: 1, visitors: 1 },
    ]);
    expect(breakdowns.city.map(e => e.value)).toEqual([
      'Santiago, CL',
      'Córdoba, AR',
      'Nowhere, ?',
    ]);
    expect(breakdowns.referrer).toEqual([
      { value: undefined, clicks: 3, visitors: 3 },
      { value: 't.co', clicks: 1, visitors: 1 },
    ]);
    expect(breakdowns.browser[0]).toEqual({
      value: 'Chrome',
      clicks: 2,
      visitors: 1,
    });
    expect(breakdowns.device[1]).toEqual({
      value: 'mobile',
      clicks: 1,
      visitors: 1,
    });
    expect(breakdowns.os[1]?.value).toBe('iOS');
    expect(breakdowns.language[1]?.value).toBe('es-CL');
  });

  it('[SUCCESS] keeps only the most common values', async () => {
    await save(['a', 'b', 'b', 'c', 'c', 'c'].map(city => ({ geo: { city } })));

    const breakdowns = await query.breakdowns(linkId, EVERYTHING, 2);

    expect(breakdowns.city.map(e => e.value)).toEqual(['c, ?', 'b, ?']);
  });

  it('[SUCCESS] groups only the clicks inside the range', async () => {
    await save([
      { clickedAt: T - 1, geo: { country: 'AR' } },
      { clickedAt: T, geo: { country: 'CL' } },
      { clickedAt: T + HOUR, geo: { country: 'ES' } },
    ]);

    const breakdowns = await query.breakdowns(
      linkId,
      { from: T, to: T + HOUR },
      10,
    );

    expect(breakdowns.country).toEqual([
      { value: 'CL', clicks: 1, visitors: 0 },
    ]);
  });

  it('[SUCCESS] counts human clicks per interval within the range', async () => {
    await save([
      { clickedAt: T - 1 },
      { clickedAt: T },
      { clickedAt: T + HOUR - 1 },
      { clickedAt: T + 2 * HOUR, isBot: true },
      { clickedAt: T + 2 * HOUR + 5 },
      { clickedAt: T + 3 * HOUR },
    ]);
    const hourStart = Math.floor(T / HOUR) * HOUR;

    const range = { from: T, to: T + 3 * HOUR };

    const hourly = await query.clicksPerInterval(linkId, range, HOUR);
    const halves = await query.clicksPerInterval(linkId, range, HOUR / 2);

    expect(hourly).toEqual([
      { start: hourStart, clicks: 1 },
      { start: hourStart + HOUR, clicks: 1 },
      { start: hourStart + 2 * HOUR, clicks: 1 },
    ]);
    expect(halves.map(h => h.start % (HOUR / 2))).toEqual([0, 0, 0]);
    expect(halves.reduce((sum, h) => sum + h.clicks, 0)).toBe(3);
  });

  it('[SUCCESS] lists the latest clicks, bots included, newest first', async () => {
    await save([
      { clickedAt: 1 },
      { clickedAt: 2, isBot: true },
      { clickedAt: 3 },
    ]);

    const latest = await query.latestClicks(linkId, EVERYTHING, 2);
    const early = await query.latestClicks(linkId, { from: 1, to: 3 }, 5);

    expect(latest.map(c => [c.clickedAt, c.isBot])).toEqual([
      [3, false],
      [2, true],
    ]);
    expect(early.map(c => c.clickedAt)).toEqual([2, 1]);
  });

  it('[SUCCESS] counts only the bot clicks inside the range', async () => {
    await save([
      { clickedAt: 1, isBot: true },
      { clickedAt: 2, isBot: true },
      { clickedAt: 3 },
      { clickedAt: 4, isBot: true },
    ]);

    expect(await query.botClicks(linkId, EVERYTHING)).toBe(3);
    expect(await query.botClicks(linkId, { from: 2, to: 4 })).toBe(1);
  });

  it('[SUCCESS] pages through clicks after an identifier, oldest first', async () => {
    const other = insertLink(sqlite, { slug: 'other' });
    await save([{ clickedAt: 1 }, { clickedAt: 2 }, { clickedAt: 3 }]);
    await clicks.save(buildBareClick({ linkId: other }));

    const first = await query.clicksAfter(linkId, 0, 2);
    const rest = await query.clicksAfter(linkId, first[1]?.id ?? 0, 2);

    expect(first.map(c => c.clickedAt)).toEqual([1, 2]);
    expect(rest.map(c => c.clickedAt)).toEqual([3]);
  });
});
