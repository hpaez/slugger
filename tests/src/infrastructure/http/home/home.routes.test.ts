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
 * @param query - Query string, e.g. `?lang=en`.
 * @returns The response.
 */
function getHome(headers: Record<string, string> = {}, query = '') {
  return createApp().request(
    `https://hpaez.link/${query}`,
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

  it.each(['', '?lang=fr', '?lang=EN'])(
    '[ERROR] falls back to Spanish for "%s"',
    async query => {
      const html = await (await getHome({}, query)).text();

      expect(html).toContain('<html lang="es">');
      expect(html).toContain(PROFILE.headline.es);
    },
  );

  it('[SUCCESS] shows the profile in Spanish by default, whatever the browser asks', async () => {
    const res = await getHome({ 'Accept-Language': 'en-US,en;q=0.9' });
    const html = await res.text();

    expect(res.status).toBe(200);
    expect(html).toContain('<html lang="es">');
    expect(html).toContain(PROFILE.name);
    expect(html).toContain(PROFILE.headline.es);
    expect(html).toContain('Proyectos');
  });

  it('[SUCCESS] shows English with ?lang=en', async () => {
    const html = await (await getHome({}, '?lang=en')).text();

    expect(html).toContain('<html lang="en">');
    expect(html).toContain(PROFILE.headline.en);
    expect(html).toContain('Projects');
    expect(html).toContain(
      '<link rel="canonical" href="https://hpaez.link/?lang=en"/>',
    );
  });

  it('[SUCCESS] the footer switch lists ES first, links both and marks the current one', async () => {
    const html = await (await getHome()).text();

    expect(html).toMatch(
      /<a href="\/" hreflang="es" lang="es" aria-current="true">ES<\/a>/,
    );
    expect(html).toMatch(
      /<a href="\/\?lang=en" hreflang="en" lang="en">EN<\/a>/,
    );
    expect(html.indexOf('>ES</a>')).toBeLessThan(html.indexOf('>EN</a>'));
  });

  it('[SUCCESS] links every entry through a short link on this host', async () => {
    const html = await (await getHome()).text();

    for (const { slug } of [...PROFILE.links, ...PROFILE.projects]) {
      expect(html).toContain(`href="/${slug}"`);
      expect(html).toContain(`hpaez.link/${slug}`);
    }
  });

  it('[SUCCESS] can be cached briefly, one URL per language', async () => {
    const res = await getHome();

    expect(res.headers.get('cache-control')).toBe('public, max-age=300');
    expect(res.headers.get('vary') ?? '').not.toContain('Accept-Language');
  });
});
