import { describe, expect, it } from 'vitest';
import {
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
