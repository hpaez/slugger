import { describe, expect, it } from 'vitest';
import type { Env } from '../../../../../src/config/types/env.types';
import { createApp } from '../../../../../src/infrastructure/http/app';
import { createTestD1, migratedDatabase } from '../../../../support/d1';
import { executionContext } from '../../../../support/http';

const env: Env = { DB: createTestD1(migratedDatabase()) };

/**
 * Sends a GET request through the whole app.
 *
 * @param path - Request path.
 * @param headers - Request headers.
 * @returns The response.
 */
function get(path: string, headers: Record<string, string> = {}) {
  return createApp().request(path, { headers }, env, executionContext().ctx);
}

describe('GET /admin', () => {
  it('[ERROR] ignores an unsupported language cookie', async () => {
    const res = await get('/admin', {
      'accept-language': 'es-CL',
      'cookie': 'slugger_locale=de',
    });

    expect(await res.text()).toContain('<html lang="es">');
  });

  it('[SUCCESS] renders in English by default', async () => {
    const res = await get('/admin');
    const html = await res.text();

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/html');
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('No links yet');
    expect(html).toContain('<title>Links · slugger</title>');
  });

  it('[SUCCESS] follows the browser language', async () => {
    const res = await get('/admin', { 'accept-language': 'es-CL,es;q=0.9' });
    const html = await res.text();

    expect(html).toContain('<html lang="es">');
    expect(html).toContain('Aún no hay enlaces');
    expect(html).toContain('Versión 0.1.0');
  });

  it('[SUCCESS] lets the language cookie override the browser', async () => {
    const res = await get('/admin', {
      'accept-language': 'es-CL',
      'cookie': 'slugger_locale=en',
    });

    expect(await res.text()).toContain('<html lang="en">');
  });

  it('[SUCCESS] marks the current language and links the switch back', async () => {
    const html = await (await get('/admin')).text();

    expect(html).toMatch(
      /href="\/admin\/locale\/en\?next=%2Fadmin"[^>]*aria-current="true"/,
    );
    expect(html).toContain('href="/admin/locale/es?next=%2Fadmin"');
  });

  it('[SUCCESS] offers the theme selector and loads the theme first', async () => {
    const html = await (await get('/admin')).text();

    expect(html).toContain('id="theme-select"');
    expect(html).toMatch(
      /<script src="\/admin\/assets\/theme.js"><\/script>\s*<\/head>/,
    );
  });

  it('[SUCCESS] sends security headers and is never cached', async () => {
    const res = await get('/admin');

    expect(res.headers.get('content-security-policy')).toContain(
      "default-src 'self'",
    );
    expect(res.headers.get('content-security-policy')).toContain(
      "frame-ancestors 'none'",
    );
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    expect(res.headers.get('vary')).toBe('Accept-Language, Cookie');
  });
});

describe('GET /admin/locale/:locale', () => {
  it('[ERROR] ignores an unsupported language', async () => {
    const res = await get('/admin/locale/de');

    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('/admin');
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('[ERROR] never returns outside the panel', async () => {
    const res = await get('/admin/locale/es?next=https%3A%2F%2Fevil.example');

    expect(res.headers.get('location')).toBe('/admin');
  });

  it('[SUCCESS] stores the choice and returns to the page', async () => {
    const res = await get('/admin/locale/es?next=%2Fadmin%2Flinks');
    const cookie = res.headers.get('set-cookie') ?? '';

    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('/admin/links');
    expect(cookie).toMatch(/^slugger_locale=es;/);
    expect(cookie).toContain('Path=/admin');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).not.toContain('Secure');
  });

  it('[SUCCESS] marks the cookie secure over HTTPS', async () => {
    const res = await get('https://hpaez.link/admin/locale/en');

    expect(res.headers.get('set-cookie')).toContain('Secure');
  });
});

describe('admin assets', () => {
  it('[SUCCESS] serves the stylesheet with light and dark palettes', async () => {
    const res = await get('/admin/assets/styles.css');
    const css = await res.text();

    expect(res.headers.get('content-type')).toContain('text/css');
    expect(res.headers.get('cache-control')).toBe('public, max-age=3600');
    expect(css).toContain('[data-theme="dark"]');
    expect(css).toContain('prefers-color-scheme: dark');
  });

  it('[SUCCESS] serves the theme script', async () => {
    const res = await get('/admin/assets/theme.js');

    expect(res.headers.get('content-type')).toContain('text/javascript');
    expect(res.headers.get('cache-control')).toBe('public, max-age=3600');
    expect(await res.text()).toContain("'slugger-theme'");
  });
});
