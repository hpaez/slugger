import { describe, expect, it } from 'vitest';
import {
  countryName,
  formatHour,
  formatPercent,
  formatShortDay,
  languageName,
  formatDate,
  formatDateTime,
  formatNumber,
  resolveTimeZone,
} from '../../../../src/infrastructure/i18n/formatters';

const INSTANT = Date.UTC(2026, 11, 17, 15, 30);

describe('formatNumber', () => {
  it('[SUCCESS] uses the locale separators', () => {
    expect(formatNumber('en', 12345)).toBe('12,345');
    expect(formatNumber('es', 12345)).toBe('12.345');
  });
});

describe('formatDate', () => {
  it('[SUCCESS] formats the date alone', () => {
    expect(formatDate('en', INSTANT)).toBe('Dec 17, 2026');
    expect(formatDate('es', INSTANT, 'America/Santiago')).toBe('17 dic 2026');
  });
});

describe('formatDateTime', () => {
  it('[SUCCESS] formats in UTC by default', () => {
    expect(formatDateTime('en', INSTANT)).toMatch(/Dec 17, 2026.*3:30/);
  });

  it('[SUCCESS] formats in the given time zone and language', () => {
    const text = formatDateTime('es', INSTANT, 'America/Santiago');

    expect(text).toMatch(/17 dic 2026/);
    expect(text).toMatch(/12:30/);
  });
});

describe('resolveTimeZone', () => {
  it.each([[undefined], [''], ['Mars/Olympus_Mons']])(
    '[ERROR] falls back to UTC for %j',
    timeZone => {
      expect(resolveTimeZone(timeZone)).toBe('UTC');
    },
  );

  it('[SUCCESS] keeps a known time zone', () => {
    expect(resolveTimeZone('America/Santiago')).toBe('America/Santiago');
  });
});

describe('short formats', () => {
  it('[SUCCESS] formats a day, an hour and a share', () => {
    const instant = Date.UTC(2026, 11, 17, 15, 0);

    expect(formatShortDay('en', instant, 'UTC')).toBe('Dec 17');
    expect(formatShortDay('es', instant, 'UTC')).toBe('17 dic');
    expect(formatHour('es', instant, 'America/Santiago')).toBe('12:00');
    expect(formatPercent('en', 0.425)).toBe('42.5%');
    expect(formatPercent('es', 1)).toBe('100\u00A0%');
  });
});

describe('display names', () => {
  it('[ERROR] keeps codes it cannot name', () => {
    expect(countryName('en', 'XX')).toBe('XX');
    expect(countryName('en', 'not a code')).toBe('not a code');
    expect(languageName('en', '!!')).toBe('!!');
  });

  it('[SUCCESS] names countries and languages in the display language', () => {
    expect(countryName('es', 'US')).toBe('Estados Unidos');
    expect(languageName('es', 'en-US')).toBe('inglés estadounidense');
  });
});
