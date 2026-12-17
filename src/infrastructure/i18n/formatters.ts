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

/**
 * Formats an instant as a short day, e.g. "Dec 17" or "17 dic".
 *
 * @param locale - The display locale.
 * @param epochMs - The instant.
 * @param timeZone - IANA time zone name.
 * @returns The formatted day.
 */
export function formatShortDay(
  locale: Locale,
  epochMs: number,
  timeZone: string,
): string {
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    timeZone,
  }).format(epochMs);
}

/**
 * Formats the day and hour of an instant, e.g. "Dec 17, 14:00".
 *
 * @param locale - The display locale.
 * @param epochMs - The instant.
 * @param timeZone - IANA time zone name.
 * @returns The formatted day and hour.
 */
export function formatDayHour(
  locale: Locale,
  epochMs: number,
  timeZone: string,
): string {
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
  }).format(epochMs);
}

/**
 * Formats the hour of an instant, e.g. "14:00" or "2 PM".
 *
 * @param locale - The display locale.
 * @param epochMs - The instant.
 * @param timeZone - IANA time zone name.
 * @returns The formatted hour.
 */
export function formatHour(
  locale: Locale,
  epochMs: number,
  timeZone: string,
): string {
  return new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
  }).format(epochMs);
}

/**
 * Formats a share as a percentage with up to one decimal, e.g. "42.5%".
 *
 * @param locale - The display locale.
 * @param share - A fraction between 0 and 1.
 * @returns The formatted percentage.
 */
export function formatPercent(locale: Locale, share: number): string {
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 1,
  }).format(share);
}

/**
 * Names a country from its ISO code in the display language, e.g. "CL" as "Chile".
 *
 * @param locale - The display locale.
 * @param code - ISO 3166-1 alpha-2 code.
 * @returns The country name, or the code itself when it is not a known region.
 */
export function countryName(locale: Locale, code: string): string {
  try {
    return (
      new Intl.DisplayNames(locale, { type: 'region', fallback: 'none' }).of(
        code,
      ) ?? code
    );
  } catch {
    return code;
  }
}

/**
 * Names a language from its tag in the display language, e.g. "es-CL" as "Chilean Spanish".
 *
 * @param locale - The display locale.
 * @param tag - BCP 47 language tag.
 * @returns The language name, or the tag itself when it cannot be read.
 */
export function languageName(locale: Locale, tag: string): string {
  try {
    return (
      new Intl.DisplayNames(locale, { type: 'language', fallback: 'none' }).of(
        tag,
      ) ?? tag
    );
  } catch {
    return tag;
  }
}

/** Code point offset from an ASCII capital letter to its regional indicator symbol. */
const REGIONAL_INDICATOR_OFFSET = 0x1f1e6 - 'A'.charCodeAt(0);

/**
 * Draws a country's flag from its ISO code with regional indicator symbols, e.g. "CL" as 🇨🇱.
 *
 * @param code - ISO 3166-1 alpha-2 code.
 * @returns The flag, or an empty string when the code is not two letters.
 */
export function countryFlag(code: string): string {
  if (!/^[A-Za-z]{2}$/.test(code)) {
    return '';
  }
  return String.fromCodePoint(
    ...[...code.toUpperCase()].map(
      letter => letter.charCodeAt(0) + REGIONAL_INDICATOR_OFFSET,
    ),
  );
}

/** Units for relative times, largest first, with their length in seconds. */
const RELATIVE_UNITS: readonly (readonly [
  Intl.RelativeTimeFormatUnit,
  number,
])[] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
];

/**
 * Says how long ago an instant was, e.g. "5 min ago" or "hace 2 h".
 *
 * @param locale - The display locale.
 * @param epochMs - The instant.
 * @param now - Current time.
 * @returns The relative time; "now" for anything under a minute.
 */
export function formatTimeAgo(
  locale: Locale,
  epochMs: number,
  now: number,
): string {
  const seconds = Math.max(0, Math.round((now - epochMs) / 1000));
  const format = new Intl.RelativeTimeFormat(locale, {
    numeric: 'auto',
    style: 'short',
  });
  const unit = RELATIVE_UNITS.find(([, size]) => seconds >= size);
  if (!unit) {
    return format.format(0, 'second');
  }
  return format.format(-Math.floor(seconds / unit[1]), unit[0]);
}
