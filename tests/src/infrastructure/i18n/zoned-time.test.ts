import { describe, expect, it } from 'vitest';
import {
  epochToZonedDateTime,
  zonedDateTimeToEpoch,
} from '../../../../src/infrastructure/i18n/zoned-time';

const SANTIAGO = 'America/Santiago';

describe('zonedDateTimeToEpoch', () => {
  it.each([
    [''],
    ['2026-12-17'],
    ['2026-12-17 10:00'],
    ['2026-02-30T10:00'],
    ['2026-13-01T10:00'],
    ['2026-12-17T24:00'],
    ['2026-12-17T10:00:00'],
  ])('[ERROR] cannot read %j', value => {
    expect(zonedDateTimeToEpoch(value, 'UTC')).toBeNaN();
  });

  it('[SUCCESS] reads a UTC wall-clock time', () => {
    expect(zonedDateTimeToEpoch('2026-12-17T10:30', 'UTC')).toBe(
      Date.UTC(2026, 11, 17, 10, 30),
    );
  });

  it('[SUCCESS] applies the summer and winter offsets of Santiago', () => {
    expect(zonedDateTimeToEpoch('2026-12-17T10:00', SANTIAGO)).toBe(
      Date.UTC(2026, 11, 17, 13, 0),
    );
    expect(zonedDateTimeToEpoch('2026-07-01T10:00', SANTIAGO)).toBe(
      Date.UTC(2026, 6, 1, 14, 0),
    );
  });
});

describe('epochToZonedDateTime', () => {
  it('[SUCCESS] writes a wall-clock time in the time zone', () => {
    expect(epochToZonedDateTime(Date.UTC(2026, 11, 17, 13, 5), SANTIAGO)).toBe(
      '2026-12-17T10:05',
    );
    expect(epochToZonedDateTime(Date.UTC(2026, 0, 1, 0, 0), 'UTC')).toBe(
      '2026-01-01T00:00',
    );
  });

  it.each([['2026-12-17T10:00'], ['2026-07-01T23:59'], ['2027-04-04T12:00']])(
    '[SUCCESS] round-trips %s',
    value => {
      expect(
        epochToZonedDateTime(zonedDateTimeToEpoch(value, SANTIAGO), SANTIAGO),
      ).toBe(value);
    },
  );
});
