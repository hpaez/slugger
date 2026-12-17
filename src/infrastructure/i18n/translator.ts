import { en } from './catalogs/en';
import { es } from './catalogs/es';
import type { Locale, Messages, Translator } from './types/i18n.types';

const CATALOGS: Record<Locale, Messages> = { en, es };

const PLACEHOLDER = /\{(\w+)\}/g;

/**
 * Creates a translation function bound to a locale. Placeholders with no matching parameter
 * are left as they are, so a missing value is visible rather than silently blank.
 *
 * @param locale - The locale to translate into.
 * @returns A function from message key (and optional parameters) to text.
 */
export function createTranslator(locale: Locale): Translator {
  const catalog = CATALOGS[locale];
  return (key, params) => {
    const template = catalog[key];
    if (!params) {
      return template;
    }
    return template.replace(PLACEHOLDER, (placeholder, name: string) =>
      name in params ? String(params[name]) : placeholder,
    );
  };
}
