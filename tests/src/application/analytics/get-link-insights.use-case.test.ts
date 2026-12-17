import { describe, expect, it } from 'vitest';
import {
  BREAKDOWN_LIMIT,
  GetLinkInsightsUseCase,
  LATEST_CLICKS_LIMIT,
} from '../../../../src/application/analytics/get-link-insights.use-case';
import type { Breakdowns } from '../../../../src/application/analytics/types/link-insights.types';
import type { ClickInsightsQuery } from '../../../../src/application/ports/click-insights.query';
import { FixedClock } from '../../../support/fakes';

const HOUR = 3_600_000;
const NOW = 1_700_000_000_000 + 25 * 60 * 1000; // 25 minutes into an hour
const CURRENT_HOUR = Math.floor(NOW / HOUR) * HOUR;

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
    hourlyClicks: (...args) => {
      calls.push(['hourlyClicks', ...args]);
      return Promise.resolve([{ hour: CURRENT_HOUR, clicks: 3 }]);
    },
    latestClicks: (...args) => {
      calls.push(['latestClicks', ...args]);
      return Promise.resolve([]);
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
      new GetLinkInsightsUseCase(query, new FixedClock(NOW)).execute(1, '48h'),
    ).rejects.toThrow('D1 is down');
  });

  it('[SUCCESS] reads the last 48 whole hours, the current one included', async () => {
    const { query, calls } = recordingQuery();

    const insights = await new GetLinkInsightsUseCase(
      query,
      new FixedClock(NOW),
    ).execute(7, '48h');

    expect(insights.range).toEqual({
      from: CURRENT_HOUR - 47 * HOUR,
      to: CURRENT_HOUR + HOUR,
    });
    expect(insights).toMatchObject({
      generatedAt: NOW,
      period: '48h',
      hourly: [{ hour: CURRENT_HOUR, clicks: 3 }],
      breakdowns: EMPTY,
      latest: [],
    });
    expect(calls).toContainEqual(['breakdowns', 7, BREAKDOWN_LIMIT]);
    expect(calls).toContainEqual(['latestClicks', 7, LATEST_CLICKS_LIMIT]);
  });

  it('[SUCCESS] reads 31 days for the daily chart', async () => {
    const { query } = recordingQuery();

    const insights = await new GetLinkInsightsUseCase(
      query,
      new FixedClock(NOW),
    ).execute(7, '30d');

    expect(insights.range.to - insights.range.from).toBe(31 * 24 * HOUR);
  });
});
