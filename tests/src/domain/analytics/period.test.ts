import { describe, expect, it } from 'vitest';
import {
  ALL_TIME,
  bucketSizeFor,
  DEFAULT_PERIOD,
  PERIOD_WINDOW_IDS,
  resolvePeriod,
  WINDOW_ANCHORS,
} from '../../../../src/domain/analytics/period';
import {
  DAY,
  HOUR,
  MINUTE,
  MONTH,
  WEEK,
  YEAR,
} from '../../../../src/domain/analytics/time-window';

const CREATED = 1_000_000;
const NOW = CREATED + 5 * HOUR;

describe('period options', () => {
  it('[SUCCESS] offers all time first, then every window', () => {
    expect(PERIOD_WINDOW_IDS[0]).toBe(ALL_TIME);
    expect(PERIOD_WINDOW_IDS).toHaveLength(11);
    expect(WINDOW_ANCHORS).toEqual(['last', 'creation']);
    expect(DEFAULT_PERIOD).toEqual({ windowId: 'all', anchor: 'last' });
  });
});

describe('resolvePeriod', () => {
  it('[ERROR] never starts a recent window before the link existed', () => {
    expect(
      resolvePeriod({ windowId: '24h', anchor: 'last' }, CREATED, NOW),
    ).toEqual({
      range: { from: CREATED, to: NOW + 1 },
      progress: 'complete',
    });
  });

  it('[ERROR] never ends a since-creation window after now', () => {
    expect(
      resolvePeriod({ windowId: '6h', anchor: 'creation' }, CREATED, NOW),
    ).toEqual({
      range: { from: CREATED, to: NOW + 1 },
      progress: 'in-progress',
    });
  });

  it('[SUCCESS] covers the whole life of the link for all time', () => {
    expect(
      resolvePeriod({ windowId: 'all', anchor: 'creation' }, CREATED, NOW),
    ).toEqual({
      range: { from: CREATED, to: NOW + 1 },
      progress: 'complete',
    });
  });

  it('[SUCCESS] counts a recent window back from now', () => {
    expect(
      resolvePeriod({ windowId: '1h', anchor: 'last' }, CREATED, NOW).range,
    ).toEqual({ from: NOW - HOUR, to: NOW + 1 });
  });

  it('[SUCCESS] counts a since-creation window from the creation', () => {
    expect(
      resolvePeriod({ windowId: '2h', anchor: 'creation' }, CREATED, NOW),
    ).toEqual({
      range: { from: CREATED, to: CREATED + 2 * HOUR },
      progress: 'complete',
    });
  });
});

describe('bucketSizeFor', () => {
  it.each([
    [HOUR, 2 * MINUTE],
    [2 * HOUR, 5 * MINUTE],
    [6 * HOUR, 10 * MINUTE],
    [12 * HOUR, 15 * MINUTE],
    [DAY, 30 * MINUTE],
    [3 * DAY, HOUR],
    [MONTH, DAY],
    [3 * MONTH, DAY],
    [6 * MONTH, WEEK],
    [YEAR, WEEK],
    [2 * YEAR, MONTH],
  ])('[SUCCESS] splits %d ms into bars of %d ms', (span, size) => {
    expect(bucketSizeFor(span)).toBe(size);
  });
});
