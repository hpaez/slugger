import { Hono } from 'hono';
import { setCookie } from 'hono/cookie';
import { isLocale } from '../../i18n/locale-negotiation';
import { ADMIN_STYLESHEET } from './assets/admin-stylesheet';
import { THEME_SCRIPT } from './assets/theme-script';
import {
  LOCALE_COOKIE,
  localeMiddleware,
} from './middleware/locale.middleware';
import { adminSecurityHeaders } from './middleware/security-headers.middleware';
import { safeAdminPath } from './safe-admin-path';
import type { AdminEnv } from './types/admin.types';
import { Layout } from './views/layout';
import { LinksPage } from './views/pages/links.page';

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;
const ASSET_CACHE_CONTROL = 'public, max-age=3600';

/**
 * Admin panel routes, mounted at `/admin`. Static assets and the language switch come
 * before the locale middleware, which only the pages need.
 */
export const adminRoutes = new Hono<AdminEnv>()
  .use('*', adminSecurityHeaders)
  .get('/assets/styles.css', c =>
    c.body(ADMIN_STYLESHEET, 200, {
      'Content-Type': 'text/css; charset=utf-8',
      'Cache-Control': ASSET_CACHE_CONTROL,
    }),
  )
  .get('/assets/theme.js', c =>
    c.body(THEME_SCRIPT, 200, {
      'Content-Type': 'text/javascript; charset=utf-8',
      'Cache-Control': ASSET_CACHE_CONTROL,
    }),
  )
  .get('/locale/:locale', c => {
    const locale = c.req.param('locale');
    if (isLocale(locale)) {
      setCookie(c, LOCALE_COOKIE, locale, {
        path: '/admin',
        maxAge: ONE_YEAR_SECONDS,
        sameSite: 'Lax',
        secure: new URL(c.req.url).protocol === 'https:',
        httpOnly: true,
      });
    }
    return c.redirect(safeAdminPath(c.req.query('next')), 303);
  })
  .use('*', localeMiddleware)
  .get('/', c => {
    const { locale, t } = c.var;
    return c.html(
      <Layout locale={locale} t={t} title={t('links.title')} path="/admin">
        <LinksPage t={t} />
      </Layout>,
    );
  });
