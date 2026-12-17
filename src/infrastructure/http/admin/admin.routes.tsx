import { Hono } from 'hono';
import { setCookie } from 'hono/cookie';
import { resolveTimeZone } from '../../i18n/formatters';
import { isLocale } from '../../i18n/locale-negotiation';
import { parseListLinksParams } from './list-links-params';
import { accessMiddleware } from './middleware/access.middleware';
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

/**
 * Admin panel routes, mounted at `/admin`. Every route requires a signed-in admin. The
 * language switch comes before the locale
 * middleware, which only the pages need. The stylesheet and theme script are static files
 * in `public/admin/assets/`, served by Cloudflare without running the Worker.
 */
export const adminRoutes = new Hono<AdminEnv>()
  .use('*', adminSecurityHeaders)
  .use('*', accessMiddleware)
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
  .get('/', async c => {
    const { admin, container, locale, t } = c.var;
    const result = await container.listLinks.execute(
      parseListLinksParams(c.req.query()),
    );
    return c.html(
      <Layout
        admin={admin}
        locale={locale}
        t={t}
        title={t('links.title')}
        path="/admin"
      >
        <LinksPage
          locale={locale}
          t={t}
          timeZone={resolveTimeZone(c.env.ADMIN_TIME_ZONE)}
          shortHost={new URL(c.req.url).host}
          result={result}
        />
      </Layout>,
    );
  });
