import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { signedInApp } from '../support/access';
import { createTestD1, migratedDatabase } from '../support/d1';
import { executionContext } from '../support/http';

const PUBLIC_DIR = join(import.meta.dirname, '..', '..', 'public');

/**
 * Reads a file served as a static asset.
 *
 * @param path - Path as requested, e.g. `/admin/assets/styles.css`.
 * @returns The file's text.
 */
function asset(path: string): string {
  return readFileSync(join(PUBLIC_DIR, path), 'utf8');
}

describe('admin static assets', () => {
  it('[ERROR] every asset the panel links to exists in public/', async () => {
    const res = await signedInApp().request(
      '/admin',
      {},
      { DB: createTestD1(migratedDatabase()) },
      executionContext().ctx,
    );
    const html = await res.text();
    const linked = [
      ...html.matchAll(/(?:href|src)="(\/admin\/assets\/[^"]+)"/g),
    ].map(match => match[1] ?? '');

    expect(linked).toEqual([
      '/admin/assets/styles.css',
      '/admin/assets/theme.js',
      '/admin/assets/admin.js',
    ]);
    for (const path of linked) {
      expect(existsSync(join(PUBLIC_DIR, path)), path).toBe(true);
    }
  });

  it('[SUCCESS] the stylesheet has light and dark palettes', () => {
    const css = asset('/admin/assets/styles.css');

    expect(css).toContain(':root {');
    expect(css).toContain(":root[data-theme='dark']");
    expect(css).toContain('prefers-color-scheme: dark');
  });

  it('[SUCCESS] the theme script stores the choice under its key', () => {
    expect(asset('/admin/assets/theme.js')).toContain('slugger-theme');
  });

  it('[SUCCESS] the panel script wires copy buttons and menus', () => {
    const script = asset('/admin/assets/admin.js');

    expect(script).toContain('button[data-copy]');
    expect(script).toContain('details.menu[open]');
  });

  it('[SUCCESS] assets are cached and never sniffed', () => {
    const headers = asset('/_headers');

    expect(headers).toContain('/admin/assets/*');
    expect(headers).toContain('Cache-Control: public, max-age=3600');
    expect(headers).toContain('X-Content-Type-Options: nosniff');
  });
});
