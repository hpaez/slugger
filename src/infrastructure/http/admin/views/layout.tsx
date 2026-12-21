import { raw } from 'hono/html';
import { APP_VERSION } from '../../../../config/app-version';
import { LOCALES } from '../../../i18n/locale-negotiation';
import type { LayoutProps } from '../types/admin.types';

/** Cloudflare Access endpoint that ends the session for every application of the team. */
export const SIGN_OUT_PATH = '/cdn-cgi/access/logout';

/**
 * Shared admin page shell: header with navigation, theme and language controls, and footer.
 *
 * @param props - Signed-in admin, page language, translator, title, current path and content.
 * @returns The full HTML document, in standards mode.
 */
export function Layout({
  admin,
  locale,
  t,
  title,
  path,
  children,
}: LayoutProps) {
  return (
    <>
      {raw('<!DOCTYPE html>')}
      <html lang={locale}>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta name="robots" content="noindex, nofollow" />
          <meta name="color-scheme" content="light dark" />
          <title>{`${title} · ${t('app.name')}`}</title>
          <link rel="icon" href="/favicon.ico" sizes="48x48" />
          <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
          <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
          <link rel="stylesheet" href="/admin/assets/styles.css" />
          <script src="/admin/assets/theme.js"></script>
          <script src="/admin/assets/admin.js" defer></script>
        </head>
        <body>
          <a class="skip-link" href="#main">
            {t('nav.skipToContent')}
          </a>
          <header class="topbar">
            <div class="topbar-inner">
              <a class="brand" href="/admin">
                <img
                  class="brand-mark"
                  src="/favicon.svg"
                  alt=""
                  width="28"
                  height="28"
                />
                <span class="brand-name">{t('app.name')}</span>
              </a>
              <nav class="nav" aria-label={t('nav.label')}>
                <a
                  href="/admin"
                  aria-current={path === '/admin' ? 'page' : undefined}
                >
                  {t('nav.links')}
                </a>
              </nav>
              <div class="controls">
                <label class="control">
                  <span class="control-label">{t('theme.label')}</span>
                  <select id="theme-select">
                    <option value="system">{t('theme.system')}</option>
                    <option value="light">{t('theme.light')}</option>
                    <option value="dark">{t('theme.dark')}</option>
                  </select>
                </label>
                <div
                  class="control"
                  role="group"
                  aria-label={t('language.label')}
                >
                  <span class="control-label">{t('language.label')}</span>
                  <span class="segmented">
                    {LOCALES.map(code => (
                      <a
                        href={`/admin/locale/${code}?next=${encodeURIComponent(path)}`}
                        hreflang={code}
                        lang={code}
                        title={t(`language.${code}`)}
                        aria-current={code === locale ? 'true' : undefined}
                      >
                        {code.toUpperCase()}
                      </a>
                    ))}
                  </span>
                </div>
              </div>
            </div>
          </header>
          <main id="main">
            <div class="container">{children}</div>
          </main>
          <footer class="footer">
            <div class="container">
              <span class="account">
                {t('auth.signedInAs', { email: admin.email })}
                <a href={SIGN_OUT_PATH}>{t('auth.signOut')}</a>
              </span>
              <span class="version">
                {t('footer.version', { version: APP_VERSION })}
              </span>
            </div>
          </footer>
        </body>
      </html>
    </>
  );
}
