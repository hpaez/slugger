import { Hono } from 'hono';
import { setCookie } from 'hono/cookie';
import { isLocale } from '../../i18n/locale-negotiation';
import { parseNotice } from './link-form';
import { linkManagementRoutes } from './link-management.routes';
import { parseListLinksParams } from './list-links-params';
import { accessMiddleware } from './middleware/access.middleware';
import { csrfTokenMiddleware, originCheck } from './middleware/csrf.middleware';
import {
  LOCALE_COOKIE,
  localeMiddleware,
} from './middleware/locale.middleware';
import { adminSecurityHeaders } from './middleware/security-headers.middleware';
import { safeAdminPath } from './safe-admin-path';
import type { AdminEnv } from './types/admin.types';
import { LinksPage } from './views/pages/links.page';
import { pageProps, renderPage } from './views/render';

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/**
 * Admin panel routes, mounted at `/admin`. Every route requires a signed-in admin, and every
 * form post must come from this site and carry the CSRF token. The language switch comes
 * before the locale middleware, which only the pages need. The stylesheet and theme script are static files
 * in `public/admin/assets/`, served by Cloudflare without running the Worker.
 */
export const adminRoutes = new Hono<AdminEnv>()
  .use('*', adminSecurityHeaders)
  .use('*', accessMiddleware)
  .use('*', originCheck)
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
  .use('*', csrfTokenMiddleware)
  .get('/', async c => {
    const props = pageProps(c);
    const result = await c.var.container.listLinks.execute(
      parseListLinksParams(c.req.query()),
    );
    const kind = parseNotice(c.req.query('notice'));
    const slug = c.req.query('slug');
    return renderPage(
      c,
      props.t('links.title'),
      <LinksPage
        {...props}
        shortHost={new URL(c.req.url).host}
        result={result}
        csrfToken={c.var.csrfToken}
        notice={kind && slug ? { kind, slug: slug.slice(0, 64) } : undefined}
      />,
    );
  })
  .route('/links', linkManagementRoutes);
