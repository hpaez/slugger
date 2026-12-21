import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import { PROFILE } from '../../../config/profile';
import { isLocale } from '../../i18n/locale-negotiation';
import { createTranslator } from '../../i18n/translator';
import type { Locale } from '../../i18n/types/i18n.types';
import type { AppEnv } from '../types/http.types';
import { HomePage } from './views/home.page';

/** Language of the page at `/`; the others are at `/?lang=<code>`. */
export const HOME_DEFAULT_LOCALE: Locale = 'es';

/** Seconds browsers and Cloudflare may keep the page; it changes only on deploy. */
const CACHE_SECONDS = 300;

/**
 * The owner's personal page at `/`, in Spanish unless `?lang=` picks another supported
 * language, so every language has its own shareable, cacheable URL. It runs no scripts at all,
 * so the policy allows none; the stylesheet and icons are static files in `public/`.
 */
export const homeRoutes = new Hono<AppEnv>().get(
  '/',
  secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: ["'none'"],
      styleSrc: ["'self'"],
      imgSrc: ["'self'"],
      formAction: ["'none'"],
      frameAncestors: ["'none'"],
      baseUri: ["'none'"],
    },
    referrerPolicy: 'strict-origin-when-cross-origin',
  }),
  c => {
    const lang = c.req.query('lang');
    const locale = isLocale(lang) ? lang : HOME_DEFAULT_LOCALE;
    c.header('Cache-Control', `public, max-age=${CACHE_SECONDS}`);
    return c.html(
      <HomePage
        profile={PROFILE}
        locale={locale}
        defaultLocale={HOME_DEFAULT_LOCALE}
        t={createTranslator(locale)}
        host={new URL(c.req.url).host}
      />,
    );
  },
);
