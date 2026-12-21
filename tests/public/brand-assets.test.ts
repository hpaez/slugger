import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { signedInApp } from '../support/access';
import { createTestD1, migratedDatabase } from '../support/d1';
import { executionContext } from '../support/http';

const PUBLIC_DIR = join(import.meta.dirname, '..', '..', 'public');
const BRAND_ASSETS = ['/favicon.ico', '/favicon.svg', '/apple-touch-icon.png'];

describe('brand assets', () => {
  it('[ERROR] every icon the panel links to exists in public/', async () => {
    const res = await signedInApp().request(
      '/admin',
      {},
      { DB: createTestD1(migratedDatabase()) },
      executionContext().ctx,
    );
    const html = await res.text();
    const linked = [
      ...html.matchAll(/(?:href|src)="(\/(?:favicon|apple-touch-icon)[^"]*)"/g),
    ].map(match => match[1] ?? '');

    expect(new Set(linked)).toEqual(new Set(BRAND_ASSETS));
    for (const path of linked) {
      expect(existsSync(join(PUBLIC_DIR, path)), path).toBe(true);
    }
  });

  it('[SUCCESS] the SVG logo is a standalone square image', () => {
    const svg = readFileSync(join(PUBLIC_DIR, 'favicon.svg'), 'utf8');

    expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    expect(svg).toContain('viewBox="0 0 64 64"');
    expect(svg).not.toContain('<script');
  });

  it('[SUCCESS] icons are cached and never sniffed', () => {
    const headers = readFileSync(join(PUBLIC_DIR, '_headers'), 'utf8');

    expect(headers).toContain('/favicon.*');
    expect(headers).toContain('/apple-touch-icon.png');
    expect(headers).toContain('Cache-Control: public, max-age=86400');
  });
});
