import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PROFILE } from '../../../../../src/config/profile';
import { createApp } from '../../../../../src/infrastructure/http/app';
import { createTestD1 } from '../../../../support/d1';

const PUBLIC_DIR = join(
  import.meta.dirname,
  '..',
  '..',
  '..',
  '..',
  '..',
  'public',
);

/**
 * Requests the personal page.
 *
 * @param headers - Request headers, such as the browser's languages.
 * @returns The response.
 */
function getHome(headers: Record<string, string> = {}) {
  return createApp().request(
    'https://hpaez.link/',
    { headers },
    { DB: createTestD1() },
  );
}

describe('GET /', () => {
  it('[ERROR] allows no scripts, frames or forms', async () => {
    const res = await getHome();
    const policy = res.headers.get('content-security-policy') ?? '';

    expect(policy).toContain("default-src 'none'");
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).toContain("form-action 'none'");
    expect(policy).not.toContain('script-src');
    expect(await res.text()).not.toContain('<script');
  });

  it('[ERROR] every file the page links to exists in public/', async () => {
    const html = await (await getHome()).text();
    const files = [...html.matchAll(/(?:href|src)="(\/[^"]+\.[a-z]+)"/g)].map(
      match => match[1] ?? '',
    );

    expect(files).toContain('/assets/home.css');
    for (const path of files) {
      expect(existsSync(join(PUBLIC_DIR, path)), path).toBe(true);
    }
  });

  it('[SUCCESS] shows the profile in English by default', async () => {
    const res = await getHome();
    const html = await res.text();

    expect(res.status).toBe(200);
    expect(html).toContain('<html lang="en">');
    expect(html).toContain(PROFILE.name);
    expect(html).toContain(PROFILE.headline.en);
    expect(html).toContain('Projects');
  });

  it('[SUCCESS] follows the browser language', async () => {
    const html = await (
      await getHome({ 'Accept-Language': 'es-CL,es;q=0.9,en;q=0.8' })
    ).text();

    expect(html).toContain('<html lang="es">');
    expect(html).toContain(PROFILE.headline.es);
    expect(html).toContain('Proyectos');
  });

  it('[SUCCESS] links every entry through a short link on this host', async () => {
    const html = await (await getHome()).text();

    for (const { slug } of [...PROFILE.links, ...PROFILE.projects]) {
      expect(html).toContain(`href="/${slug}"`);
      expect(html).toContain(`hpaez.link/${slug}`);
    }
  });

  it('[SUCCESS] can be cached briefly and varies by language', async () => {
    const res = await getHome();

    expect(res.headers.get('cache-control')).toBe('public, max-age=300');
    expect(res.headers.get('vary')).toContain('Accept-Language');
  });
});
