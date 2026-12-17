import type { Locale } from './types/i18n.types';

/**
 * Formats a number with the locale's separators (12,345 in English, 12.345 in Spanish).
 *
 * @param locale - The display locale.
 * @param value - The number to format.
 * @returns The formatted number.
 */
export function formatNumber(locale: Locale, value: number): string {
  return new Intl.NumberFormat(locale).format(value);
}

/**
 * Formats an instant as a medium date, without the time.
 *
 * @param locale - The display locale.
 * @param epochMs - The instant, in milliseconds since the Unix epoch.
 * @param timeZone - IANA time zone name; UTC by default.
 * @returns The formatted date.
 */
export function formatDate(
  locale: Locale,
  epochMs: number,
  timeZone = 'UTC',
): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone,
  }).format(epochMs);
}

/**
 * Formats an instant as a medium date and short time in the given time zone.
 *
 * @param locale - The display locale.
 * @param epochMs - The instant, in milliseconds since the Unix epoch.
 * @param timeZone - IANA time zone name; UTC by default.
 * @returns The formatted date and time.
 */
export function formatDateTime(
  locale: Locale,
  epochMs: number,
  timeZone = 'UTC',
): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  }).format(epochMs);
}

/**
 * Accepts an IANA time zone name only if the runtime knows it.
 *
 * @param timeZone - Configured time zone, e.g. `America/Santiago`.
 * @returns The time zone, or `UTC` when it is missing or unknown.
 */
export function resolveTimeZone(timeZone?: string): string {
  if (!timeZone) {
    return 'UTC';
  }
  try {
    return new Intl.DateTimeFormat('en', { timeZone }).resolvedOptions()
      .timeZone;
  } catch {
    return 'UTC';
  }
}
