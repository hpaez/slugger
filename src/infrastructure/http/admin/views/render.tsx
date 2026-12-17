import type { Context } from 'hono';
import type { Child } from 'hono/jsx';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { resolveTimeZone } from '../../../i18n/formatters';
import type { AdminEnv, PageProps } from '../types/admin.types';
import { Layout } from './layout';

/**
 * Settings every page needs, read from the request.
 *
 * @param c - Request context.
 * @returns Locale, translator and time zone.
 */
export function pageProps(c: Context<AdminEnv>): PageProps {
  return {
    locale: c.var.locale,
    t: c.var.t,
    timeZone: resolveTimeZone(c.env.ADMIN_TIME_ZONE),
  };
}

/**
 * Renders a page inside the shared layout.
 *
 * @param c - Request context.
 * @param title - Text for the browser tab.
 * @param content - Page content.
 * @param status - HTTP status; 200 by default.
 * @returns The HTML response.
 */
export function renderPage(
  c: Context<AdminEnv>,
  title: string,
  content: Child,
  status: ContentfulStatusCode = 200,
) {
  const { admin, locale, t } = c.var;
  return c.html(
    <Layout admin={admin} locale={locale} t={t} title={title} path="/admin">
      {content}
    </Layout>,
    status,
  );
}
