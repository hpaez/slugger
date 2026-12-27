/**
 * Longest text, in UTF-16 code units, stored from each part of a request that the visitor
 * writes. Real traffic stays well below; the limits keep one click from filling the database
 * with whatever fits in a URL or a header.
 */
export const CLICK_TEXT_LIMITS = {
  utm: 256,
  queryString: 2048,
  referrer: 2048,
  userAgent: 1024,
  acceptLanguage: 256,
  clientHint: 128,
} as const;

/**
 * Cuts a text to a maximum length without leaving half of a surrogate pair, such as an emoji,
 * at the end.
 *
 * @param text - The text, if any.
 * @param maxLength - Most UTF-16 code units to keep.
 * @returns The text, shortened when it was longer.
 */
export function clipText(
  text: string | undefined,
  maxLength: number,
): string | undefined {
  if (text === undefined || text.length <= maxLength) {
    return text;
  }
  return text.slice(0, maxLength).replace(/[\uD800-\uDBFF]$/, '');
}
