import type { Locale } from './types/i18n.types';

/** Supported languages, in the order the language switch shows them. */
export const LOCALES = ['en', 'es'] as const;

/** Language used when the browser asks for none we support. */
export const DEFAULT_LOCALE: Locale = 'en';

/**
 * Checks whether a value is a supported locale code.
 *
 * @param value - Any value, such as a cookie or route parameter.
 * @returns True when it is one of {@link LOCALES}.
 */
export function isLocale(value: unknown): value is Locale {
  return (
    typeof value === 'string' && (LOCALES as readonly string[]).includes(value)
  );
}

/**
 * Picks the best supported locale from an `Accept-Language` header, honoring quality values
 * and matching on the primary subtag (`es-CL` matches `es`).
 *
 * @param acceptLanguage - The raw header, if any.
 * @returns The negotiated locale, or {@link DEFAULT_LOCALE}.
 */
export function negotiateLocale(acceptLanguage?: string): Locale {
  if (!acceptLanguage) {
    return DEFAULT_LOCALE;
  }

  const ranked = acceptLanguage
    .split(',')
    .map((part, index) => {
      const [tag = '', ...params] = part.trim().split(';');
      const q = params.map(p => p.trim()).find(p => p.startsWith('q='));
      const quality = q ? Number(q.slice(2)) : 1;
      return {
        tag: tag.trim().toLowerCase(),
        quality: Number.isFinite(quality) ? quality : 0,
        index,
      };
    })
    .filter(entry => entry.tag !== '' && entry.quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index);

  const match = ranked
    .map(({ tag }) => tag.split('-')[0])
    .find(primary => isLocale(primary));
  return isLocale(match) ? match : DEFAULT_LOCALE;
}

/**
 * Resolves the locale of a request: a language picked by hand wins over the browser's.
 *
 * @param chosen - The locale stored by the language switch, if any.
 * @param acceptLanguage - The `Accept-Language` header, if any.
 * @returns The locale to render in.
 */
export function resolveLocale(
  chosen?: string,
  acceptLanguage?: string,
): Locale {
  return isLocale(chosen) ? chosen : negotiateLocale(acceptLanguage);
}
