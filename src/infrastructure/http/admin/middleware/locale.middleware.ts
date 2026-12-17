import { getCookie } from 'hono/cookie';
import { createMiddleware } from 'hono/factory';
import { resolveLocale } from '../../../i18n/locale-negotiation';
import { createTranslator } from '../../../i18n/translator';
import type { AdminEnv } from '../types/admin.types';

/** Cookie that stores a language picked by hand, overriding the browser's. */
export const LOCALE_COOKIE = 'slugger_locale';

/**
 * Resolves the request's language and exposes it, with a bound translator, to the handlers.
 * Pages vary by language and are private, so they are never cached.
 */
export const localeMiddleware = createMiddleware<AdminEnv>(async (c, next) => {
  const locale = resolveLocale(
    getCookie(c, LOCALE_COOKIE),
    c.req.header('accept-language'),
  );
  c.set('locale', locale);
  c.set('t', createTranslator(locale));
  await next();
  c.header('Vary', 'Accept-Language, Cookie');
  c.header('Cache-Control', 'private, no-store');
});
