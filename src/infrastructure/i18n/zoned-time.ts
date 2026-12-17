/** Value of an `<input type="datetime-local">`: `YYYY-MM-DDTHH:mm`. */
const LOCAL_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

/**
 * Wall-clock parts of an instant in a time zone.
 *
 * @param epochMs - The instant.
 * @param timeZone - IANA time zone name.
 * @returns Year, month (1–12), day, hour (0–23) and minute.
 */
function wallClock(epochMs: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(epochMs);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find(p => p.type === type)?.value);
  return {
    year: part('year'),
    month: part('month'),
    day: part('day'),
    hour: part('hour'),
    minute: part('minute'),
  };
}

/**
 * How far a time zone's wall clock is ahead of UTC at an instant, in milliseconds.
 *
 * @param epochMs - The instant.
 * @param timeZone - IANA time zone name.
 * @returns The offset, e.g. -3 hours for Santiago in summer.
 */
function offsetAt(epochMs: number, timeZone: string): number {
  const { year, month, day, hour, minute } = wallClock(epochMs, timeZone);
  const minuteStart = epochMs - (epochMs % 60_000);
  return Date.UTC(year, month - 1, day, hour, minute) - minuteStart;
}

/**
 * Reads a `datetime-local` value as a wall-clock time in a time zone.
 *
 * @param value - `YYYY-MM-DDTHH:mm`.
 * @param timeZone - IANA time zone the admin works in.
 * @returns Epoch milliseconds, or NaN when the value is not a real date and time.
 */
export function zonedDateTimeToEpoch(value: string, timeZone: string): number {
  const match = LOCAL_DATE_TIME.exec(value);
  if (!match) {
    return Number.NaN;
  }
  const [year, month, day, hour, minute] = match.slice(1).map(Number) as [
    number,
    number,
    number,
    number,
    number,
  ];
  const asUtc = Date.UTC(year, month - 1, day, hour, minute);
  const check = new Date(asUtc);
  if (
    hour > 23 ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return Number.NaN;
  }
  // The offset depends on the instant itself (daylight saving), so refine it once.
  const guess = asUtc - offsetAt(asUtc, timeZone);
  return asUtc - offsetAt(guess, timeZone);
}

/**
 * Writes an instant as a `datetime-local` value in a time zone.
 *
 * @param epochMs - The instant.
 * @param timeZone - IANA time zone the admin works in.
 * @returns `YYYY-MM-DDTHH:mm`.
 */
export function epochToZonedDateTime(
  epochMs: number,
  timeZone: string,
): string {
  const { year, month, day, hour, minute } = wallClock(epochMs, timeZone);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${year.toString().padStart(4, '0')}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}`;
}
