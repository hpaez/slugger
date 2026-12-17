import { describe, expect, it } from 'vitest';
import { timelineBars } from '../../../../../../src/infrastructure/http/admin/views/timeline';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
// 2026-12-17 15:00 UTC, which is 12:00 in Santiago (UTC-3 in summer).
const NOON = Date.UTC(2026, 11, 17, 15);
const SANTIAGO = 'America/Santiago';

describe('timelineBars', () => {
  it('[ERROR] ignores counts outside the range of whole days', () => {
    const bars = timelineBars(
      {
        range: { from: NOON - 2 * DAY, to: NOON + 1 },
        series: {
          bucketSize: DAY,
          interval: HOUR,
          counts: [
            { start: NOON - 10 * DAY, clicks: 50 },
            { start: NOON + 10 * DAY, clicks: 50 },
          ],
        },
      },
      'en',
      SANTIAGO,
    );

    expect(bars.reduce((sum, bar) => sum + bar.clicks, 0)).toBe(0);
  });

  it('[SUCCESS] draws one bar per bucket under a day, empty ones included', () => {
    const from = NOON - HOUR + 7 * MINUTE;
    const bars = timelineBars(
      {
        range: { from, to: NOON + 1 },
        series: {
          bucketSize: 2 * MINUTE,
          interval: 2 * MINUTE,
          counts: [
            { start: NOON - HOUR + 6 * MINUTE, clicks: 2 },
            { start: NOON, clicks: 5 },
          ],
        },
      },
      'en',
      SANTIAGO,
    );

    // The first bucket starts on the clock, before the range.
    expect(bars).toHaveLength(28);
    expect(bars[0]).toMatchObject({ clicks: 2, label: '11:06 AM' });
    expect(bars[1]?.clicks).toBe(0);
    expect(bars.at(-1)).toMatchObject({
      clicks: 5,
      label: '12:00 PM',
      title: 'Dec 17, 2026, 12:00 PM',
    });
  });

  it('[SUCCESS] names the day on the axis when the range is longer than a day', () => {
    const bars = timelineBars(
      {
        range: { from: NOON - 2 * DAY, to: NOON + 1 },
        series: { bucketSize: HOUR, interval: HOUR, counts: [] },
      },
      'en',
      SANTIAGO,
    );

    expect(bars).toHaveLength(49);
    expect(bars[0]?.label).toBe('Dec 15, 12:00 PM');
  });

  it('[SUCCESS] adds hours up by day in the panel time zone', () => {
    const bars = timelineBars(
      {
        range: { from: NOON - 2 * DAY, to: NOON + 1 },
        series: {
          bucketSize: DAY,
          interval: HOUR,
          counts: [
            // 02:00 UTC on Dec 17 is still Dec 16 in Santiago.
            { start: Date.UTC(2026, 11, 17, 2), clicks: 4 },
            { start: Date.UTC(2026, 11, 17, 3), clicks: 1 },
            { start: NOON, clicks: 2 },
          ],
        },
      },
      'es',
      SANTIAGO,
    );

    expect(bars.map(bar => bar.label)).toEqual(['15 dic', '16 dic', '17 dic']);
    expect(bars.map(bar => bar.clicks)).toEqual([0, 4, 3]);
    expect(bars[2]?.title).toBe('17 dic 2026');
  });

  it('[SUCCESS] groups days by week from the first day of the range', () => {
    const bars = timelineBars(
      {
        range: { from: NOON - 9 * DAY, to: NOON + 1 },
        series: {
          bucketSize: 7 * DAY,
          interval: HOUR,
          counts: [
            { start: NOON - 9 * DAY, clicks: 1 },
            { start: NOON - 2 * DAY, clicks: 2 },
            { start: NOON, clicks: 3 },
          ],
        },
      },
      'en',
      SANTIAGO,
    );

    expect(bars).toHaveLength(2);
    expect(bars[0]).toMatchObject({
      label: 'Dec 8',
      title: 'Dec 8, 2026 – Dec 14, 2026',
      clicks: 1,
    });
    // The last week is cut at the range's last day.
    expect(bars[1]).toMatchObject({
      title: 'Dec 15, 2026 – Dec 17, 2026',
      clicks: 5,
    });
  });
});
