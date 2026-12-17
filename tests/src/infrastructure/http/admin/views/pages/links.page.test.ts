import type { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Env } from '../../../../../../../src/config/types/env.types';
import { signedInApp } from '../../../../../../support/access';
import { createTestD1, migratedDatabase } from '../../../../../../support/d1';
import { executionContext } from '../../../../../../support/http';
import { insertClicks, insertLink } from '../../../../../../support/links';

const CREATED = Date.UTC(2026, 11, 1, 15, 30);

describe('links page', () => {
  let sqlite: DatabaseSync;

  /**
   * Requests the link list.
   *
   * @param query - Query string, without `?`.
   * @param options - Extra bindings and headers.
   * @param options.env - Bindings to add.
   * @param options.headers - Request headers.
   * @returns The page HTML.
   */
  async function page(
    query = '',
    options: { env?: Partial<Env>; headers?: Record<string, string> } = {},
  ): Promise<string> {
    const res = await signedInApp().request(
      `https://hpaez.link/admin${query ? `?${query}` : ''}`,
      { headers: options.headers ?? {} },
      { DB: createTestD1(sqlite), ...options.env },
      executionContext().ctx,
    );
    expect(res.status).toBe(200);
    return res.text();
  }

  beforeEach(() => {
    sqlite = migratedDatabase();
  });

  it('[ERROR] ignores an unknown notice', async () => {
    const html = await page('notice=hacked&slug=x');

    expect(html).not.toContain('class="notice"');
  });

  it('[ERROR] shows the empty state when there are no links', async () => {
    const html = await page();

    expect(html).toContain('No links yet');
    expect(html).not.toContain('<table');
  });

  it('[ERROR] says when a search matches nothing', async () => {
    insertLink(sqlite, { slug: 'promo' });

    const html = await page('q=nothing');

    expect(html).toContain('No links match “nothing”');
    expect(html).toContain('value="nothing"');
    expect(html).toMatch(/class="button-secondary" href="\/admin"/);
    // The summary describes every link, so it hides while searching.
    expect(html).not.toContain('class="stat-tiles"');
  });

  it('[ERROR] says when no link has the picked status', async () => {
    insertLink(sqlite, { slug: 'promo' });

    const html = await page('status=paused');

    expect(html).toContain('No links with this status.');
    expect(html).toMatch(/href="\/admin\?status=paused" aria-current="true"/);
  });

  it('[ERROR] escapes stored text', async () => {
    insertLink(sqlite, {
      slug: 'xss',
      title: '<script>alert(1)</script>',
    });

    const html = await page();

    expect(html).not.toContain('<script>alert(1)');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  it('[ERROR] falls back to the default order for an unknown column', async () => {
    insertLink(sqlite, { slug: 'promo' });

    const html = await page('sort=nope&dir=asc');

    expect(html).toMatch(/aria-sort="descending"[^>]*>\s*<a[^>]*sort=created/);
  });

  it('[SUCCESS] lists each link with its status and click counts', async () => {
    const promo = insertLink(sqlite, {
      slug: 'promo',
      title: 'Launch',
      createdAt: CREATED,
    });
    insertLink(sqlite, { slug: 'paused', isActive: 0, createdAt: CREATED });
    insertLink(sqlite, { slug: 'old', expiresAt: 1, createdAt: CREATED });
    insertClicks(sqlite, promo, [1, 2, Date.now()]);

    const html = await page();

    expect(html).toContain('3 total');
    expect(html).toContain(
      `<a class="short-link" href="/admin/links/${promo.toString()}" title="Stats"><span class="short-host">/</span>promo</a>`,
    );
    expect(html).toContain('data-copy="https://hpaez.link/promo"');
    expect(html).toContain('<div class="cell-note">Launch</div>');
    expect(html).toContain('href="https://example.com/promo"');
    expect(html).toContain(
      '<span class="destination-host">example.com</span><span class="destination-rest">/promo</span>',
    );
    expect(html).toContain('aria-label="1 clicks in the last 30 days"');
    expect(html).toContain('<span class="badge badge-active">Active</span>');
    expect(html).toContain('<span class="badge badge-paused">Paused</span>');
    expect(html).toContain('<span class="badge badge-expired">Expired</span>');
    expect(html).toMatch(
      /data-label="Last 24 h">1<\/td><td class="numeric strong" data-label="Clicks">3<\/td>/,
    );
    expect(html).toContain(`datetime="${new Date(CREATED).toISOString()}"`);
  });

  it('[SUCCESS] uses the configured time zone and the page language', async () => {
    const id = insertLink(sqlite, { slug: 'promo', createdAt: CREATED });
    insertClicks(
      sqlite,
      id,
      Array.from({ length: 12345 }, () => 0),
    );

    const html = await page('', {
      env: { ADMIN_TIME_ZONE: 'America/Santiago' },
      headers: { 'accept-language': 'es-CL' },
    });

    expect(html).toContain('1 dic 2026, 12:30');
    expect(html).toContain('12.345');
    expect(html).toContain('Enlace corto');
  });

  it('[SUCCESS] links each column header to its order, keeping the search', async () => {
    insertLink(sqlite, { slug: 'promo' });

    const html = await page('q=pro&sort=clicks&dir=desc');

    expect(html).toContain('href="/admin?q=pro&amp;sort=clicks&amp;dir=asc"');
    expect(html).toContain('href="/admin?q=pro&amp;sort=slug"');
    expect(html).toMatch(/aria-sort="descending"[^>]*>\s*<a[^>]*sort=clicks/);
    expect(html).toContain('<input type="hidden" name="sort" value="clicks"/>');
  });

  it('[SUCCESS] offers to edit, pause or resume, and delete each link', async () => {
    const active = insertLink(sqlite, { slug: 'promo' });
    const paused = insertLink(sqlite, { slug: 'paused', isActive: 0 });

    const html = await page();

    expect(html).toContain('href="/admin/links/new"');
    expect(html).toContain(`href="/admin/links/${active.toString()}"`);
    expect(html).toContain(`href="/admin/links/${active.toString()}/edit"`);
    expect(html).toContain(`action="/admin/links/${active.toString()}/pause"`);
    expect(html).toContain(`action="/admin/links/${paused.toString()}/resume"`);
    expect(html).toContain(`href="/admin/links/${active.toString()}/delete"`);
    expect(html).toMatch(/name="_csrf" value="[0-9a-f]{64}"/);
  });

  it('[SUCCESS] sums up every link and offers a tab per status', async () => {
    const busy = insertLink(sqlite, { slug: 'busy' });
    insertLink(sqlite, { slug: 'paused', isActive: 0 });
    insertClicks(sqlite, busy, [Date.now(), Date.now()]);

    const html = await page('sort=slug');

    expect(html).toMatch(/Clicks, last 24 h<\/h2><p class="stat-value">2</);
    expect(html).toMatch(/Active links<\/h2><p class="stat-value">1</);
    expect(html).toContain('1 paused · 0 expired');
    expect(html).toContain(`href="/admin/links/${busy.toString()}">/busy</a>`);
    expect(html).toMatch(
      /href="\/admin\?sort=slug&amp;dir=asc" aria-current="true">All/,
    );
    expect(html).toContain(
      'href="/admin?status=paused&amp;sort=slug&amp;dir=asc"',
    );
    expect(html).toContain('<span class="tab-count">2</span>');
  });

  it('[SUCCESS] says when no link has been clicked yet', async () => {
    insertLink(sqlite, { slug: 'promo' });

    const html = await page();

    expect(html).toContain('No clicks yet');
  });

  it('[SUCCESS] announces what just happened', async () => {
    const html = await page('notice=paused&slug=promo');

    expect(html).toContain('<p class="notice" role="status">Paused promo.');
  });
});
