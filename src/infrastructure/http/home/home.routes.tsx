import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import { PROFILE } from '../../../config/profile';
import { negotiateLocale } from '../../i18n/locale-negotiation';
import { createTranslator } from '../../i18n/translator';
import type { AppEnv } from '../types/http.types';
import { HomePage } from './views/home.page';

/** Seconds browsers and Cloudflare may keep the page; it changes only on deploy. */
const CACHE_SECONDS = 300;

/**
 * The owner's personal page at `/`, in the browser's language. It runs no scripts at all,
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
    const locale = negotiateLocale(c.req.header('accept-language'));
    c.header('Vary', 'Accept-Language');
    c.header('Cache-Control', `public, max-age=${CACHE_SECONDS}`);
    return c.html(
      <HomePage
        profile={PROFILE}
        locale={locale}
        t={createTranslator(locale)}
        host={new URL(c.req.url).host}
      />,
    );
  },
);
