import { describe, expect, it } from 'vitest';
import {
  TIMELINE_DAYS,
  timelineBars,
} from '../../../../../../src/infrastructure/http/admin/views/timeline';

const HOUR = 3_600_000;
// 2026-12-17 15:00 UTC, which is 12:00 in Santiago (UTC-3 in summer).
const CURRENT_HOUR = Date.UTC(2026, 11, 17, 15);

describe('timelineBars', () => {
  it('[SUCCESS] draws one bar per hour, empty hours included', () => {
    const from = CURRENT_HOUR - 47 * HOUR;
    const bars = timelineBars(
      {
        period: '48h',
        range: { from, to: CURRENT_HOUR + HOUR },
        hourly: [
          { hour: from, clicks: 2 },
          { hour: CURRENT_HOUR, clicks: 5 },
        ],
      },
      'en',
      'America/Santiago',
    );

    expect(bars).toHaveLength(48);
    expect(bars[0]).toMatchObject({ start: from, clicks: 2, label: '1:00 PM' });
    expect(bars[1]?.clicks).toBe(0);
    expect(bars[47]).toMatchObject({
      clicks: 5,
      label: '12:00 PM',
      title: 'Dec 17, 2026, 12:00 PM',
    });
  });

  it('[SUCCESS] adds hours up by day in the panel time zone', () => {
    const from = CURRENT_HOUR - (31 * 24 - 1) * HOUR;
    const bars = timelineBars(
      {
        period: '30d',
        range: { from, to: CURRENT_HOUR + HOUR },
        hourly: [
          // 02:00 UTC on Dec 17 is still Dec 16 in Santiago.
          { hour: Date.UTC(2026, 11, 17, 2), clicks: 4 },
          { hour: Date.UTC(2026, 11, 17, 3), clicks: 1 },
          { hour: CURRENT_HOUR, clicks: 2 },
          // The partial oldest day is left out.
          { hour: from, clicks: 100 },
        ],
      },
      'es',
      'America/Santiago',
    );

    expect(bars).toHaveLength(TIMELINE_DAYS);
    expect(bars.at(-1)).toMatchObject({ label: '17 dic', clicks: 3 });
    expect(bars.at(-2)).toMatchObject({ label: '16 dic', clicks: 4 });
    expect(bars.reduce((sum, bar) => sum + bar.clicks, 0)).toBe(7);
  });
});
