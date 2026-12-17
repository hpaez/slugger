import { describe, expect, it } from 'vitest';
import {
  lastRange,
  MONTH,
  progressOf,
  sinceCreationRange,
  TIME_WINDOWS,
  YEAR,
} from '../../../../src/domain/analytics/time-window';

const HOUR = 3_600_000;

describe('TIME_WINDOWS', () => {
  it('[SUCCESS] lists the ten windows, shortest first', () => {
    expect(TIME_WINDOWS.map(window => window.id)).toEqual([
      '1h',
      '2h',
      '3h',
      '6h',
      '12h',
      '24h',
      '1mo',
      '3mo',
      '6mo',
      '12mo',
    ]);
    expect(TIME_WINDOWS.map(window => window.duration)).toEqual([
      HOUR,
      2 * HOUR,
      3 * HOUR,
      6 * HOUR,
      12 * HOUR,
      24 * HOUR,
      MONTH,
      3 * MONTH,
      6 * MONTH,
      YEAR,
    ]);
  });

  it('[SUCCESS] counts a month as 30 days and twelve as 365 days', () => {
    expect(MONTH).toBe(30 * 24 * HOUR);
    expect(YEAR).toBe(365 * 24 * HOUR);
  });
});

describe('ranges', () => {
  const twoHours = { id: '2h', duration: 2 * HOUR } as const;

  it('[SUCCESS] starts a since-creation range at the creation time', () => {
    expect(sinceCreationRange(twoHours, 1000)).toEqual({
      from: 1000,
      to: 1000 + 2 * HOUR,
    });
  });

  it('[SUCCESS] ends a last-N range at now, included', () => {
    expect(lastRange(twoHours, 10 * HOUR)).toEqual({
      from: 8 * HOUR,
      to: 10 * HOUR + 1,
    });
  });
});

describe('progressOf', () => {
  const range = { from: 0, to: HOUR };

  it('[SUCCESS] is in progress until the range ends', () => {
    expect(progressOf(range, 0)).toBe('in-progress');
    expect(progressOf(range, HOUR - 1)).toBe('in-progress');
  });

  it('[SUCCESS] is complete once the range has ended', () => {
    expect(progressOf(range, HOUR)).toBe('complete');
    expect(progressOf(range, 2 * HOUR)).toBe('complete');
  });
});
