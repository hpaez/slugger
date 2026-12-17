import { describe, expect, it } from 'vitest';
import {
  BREAKDOWN_LIMIT,
  GetLinkInsightsUseCase,
  LATEST_CLICKS_LIMIT,
} from '../../../../src/application/analytics/get-link-insights.use-case';
import type { Breakdowns } from '../../../../src/application/analytics/types/link-insights.types';
import type { ClickInsightsQuery } from '../../../../src/application/ports/click-insights.query';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const FROM = 1_700_000_000_000;

const EMPTY: Breakdowns = {
  country: [],
  city: [],
  referrer: [],
  browser: [],
  os: [],
  device: [],
  language: [],
};

/**
 * A query that records what it was asked.
 *
 * @returns The query and the calls.
 */
function recordingQuery() {
  const calls: unknown[][] = [];
  const query: ClickInsightsQuery = {
    breakdowns: (...args) => {
      calls.push(['breakdowns', ...args]);
      return Promise.resolve(EMPTY);
    },
    clicksPerInterval: (...args) => {
      calls.push(['clicksPerInterval', ...args]);
      return Promise.resolve([{ start: FROM, clicks: 3 }]);
    },
    latestClicks: (...args) => {
      calls.push(['latestClicks', ...args]);
      return Promise.resolve([]);
    },
    botClicks: (...args) => {
      calls.push(['botClicks', ...args]);
      return Promise.resolve(2);
    },
    clicksAfter: () => Promise.reject(new Error('not used')),
  };
  return { query, calls };
}

describe('GetLinkInsightsUseCase', () => {
  it('[ERROR] lets a storage failure surface', async () => {
    const { query } = recordingQuery();
    query.breakdowns = () => Promise.reject(new Error('D1 is down'));

    await expect(
      new GetLinkInsightsUseCase(query).execute(1, {
        from: FROM,
        to: FROM + HOUR,
      }),
    ).rejects.toThrow('D1 is down');
  });

  it('[SUCCESS] reads everything from the given range', async () => {
    const { query, calls } = recordingQuery();
    const range = { from: FROM, to: FROM + DAY };

    const insights = await new GetLinkInsightsUseCase(query).execute(7, range);

    expect(insights).toEqual({
      range,
      series: {
        bucketSize: 30 * MINUTE,
        interval: 30 * MINUTE,
        counts: [{ start: FROM, clicks: 3 }],
      },
      breakdowns: EMPTY,
      latest: [],
      botClicks: 2,
    });
    expect(calls).toContainEqual(['botClicks', 7, range]);
    expect(calls).toContainEqual(['clicksPerInterval', 7, range, 30 * MINUTE]);
    expect(calls).toContainEqual(['breakdowns', 7, range, BREAKDOWN_LIMIT]);
    expect(calls).toContainEqual([
      'latestClicks',
      7,
      range,
      LATEST_CLICKS_LIMIT,
    ]);
  });

  it('[SUCCESS] counts by hour when the bars are whole days', async () => {
    const { query, calls } = recordingQuery();
    const range = { from: FROM, to: FROM + 30 * DAY };

    const insights = await new GetLinkInsightsUseCase(query).execute(7, range);

    expect(insights.series.bucketSize).toBe(DAY);
    expect(insights.series.interval).toBe(HOUR);
    expect(calls).toContainEqual(['clicksPerInterval', 7, range, HOUR]);
  });
});
