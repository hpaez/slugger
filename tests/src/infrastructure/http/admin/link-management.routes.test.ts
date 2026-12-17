import type { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Env } from '../../../../../src/config/types/env.types';
import { csvFileName } from '../../../../../src/infrastructure/http/admin/link-management.routes';
import { signedInApp } from '../../../../support/access';
import { createTestD1, migratedDatabase } from '../../../../support/d1';
import { executionContext } from '../../../../support/http';
import {
  insertClicks,
  insertLink,
  insertVisits,
} from '../../../../support/links';

let sqlite: DatabaseSync;
let env: Env;

/** A signed-in browser session: it keeps the CSRF cookie and reads the token from pages. */
class Session {
  private cookie = '';
  private token = '';

  /**
   * Sends a request through the whole app.
   *
   * @param path - Request path.
   * @param init - Request options.
   * @returns The response.
   */
  async request(path: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers);
    if (this.cookie) {
      headers.set('cookie', this.cookie);
    }
    if (init.method === 'POST' && !headers.has('origin')) {
      // Browsers always send Origin on a form post; hono/csrf rejects one without it.
      headers.set('origin', 'http://localhost');
    }
    const res = await signedInApp().request(
      path,
      { ...init, headers },
      env,
      executionContext().ctx,
    );
    const setCookie = res.headers.get('set-cookie');
    const token = /slugger_csrf=([0-9a-f]{64})/.exec(setCookie ?? '')?.[1];
    if (token) {
      this.cookie = `slugger_csrf=${token}`;
      this.token = token;
    }
    return res;
  }

  /**
   * Loads a page, as a browser would before posting its form.
   *
   * @param path - Page path.
   * @returns The response.
   */
  get(path: string) {
    return this.request(path);
  }

  /**
   * Posts a form with the session's CSRF token.
   *
   * @param path - Form action.
   * @param fields - Form fields.
   * @param token - Token to send instead of the session's.
   * @returns The response.
   */
  post(path: string, fields: Record<string, string> = {}, token = this.token) {
    return this.request(path, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ ...fields, _csrf: token }).toString(),
    });
  }
}

/**
 * Reads one link row.
 *
 * @param slug - Its slug.
 * @returns The row, if any.
 */
function row(slug: string) {
  return sqlite.prepare('SELECT * FROM links WHERE slug = ?').get(slug);
}

beforeEach(() => {
  sqlite = migratedDatabase();
  env = { DB: createTestD1(sqlite), ADMIN_TIME_ZONE: 'America/Santiago' };
});

describe('CSRF protection', () => {
  it('[ERROR] refuses a post with no token cookie', async () => {
    const res = await new Session().post('/admin/links', {}, 'a'.repeat(64));

    expect(res.status).toBe(403);
    expect(res.headers.get('cache-control')).toBe('private, no-store');
  });

  it('[ERROR] refuses a post whose token does not match the cookie', async () => {
    const session = new Session();
    await session.get('/admin/links/new');

    const res = await session.post(
      '/admin/links',
      { destinationUrl: 'https://example.com' },
      'b'.repeat(64),
    );

    expect(res.status).toBe(403);
    expect(sqlite.prepare('SELECT COUNT(*) AS n FROM links').get()).toEqual({
      n: 0,
    });
  });

  it('[ERROR] refuses a post with no token field', async () => {
    const session = new Session();
    await session.get('/admin/links/new');

    const res = await session.request('/admin/links', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: 'destinationUrl=https%3A%2F%2Fexample.com',
    });

    expect(res.status).toBe(403);
  });

  it('[ERROR] replaces a malformed token cookie', async () => {
    const res = await signedInApp().request(
      '/admin',
      { headers: { cookie: 'slugger_csrf=forged' } },
      env,
      executionContext().ctx,
    );

    expect(res.headers.get('set-cookie')).toMatch(/slugger_csrf=[0-9a-f]{64}/);
  });

  it('[ERROR] refuses a form post that does not say where it comes from', async () => {
    const res = await signedInApp().request(
      '/admin/links',
      {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: 'destinationUrl=x',
      },
      env,
      executionContext().ctx,
    );

    expect(res.status).toBe(403);
  });

  it('[ERROR] refuses a form posted from another site', async () => {
    const session = new Session();
    await session.get('/admin/links/new');

    const res = await session.request('/admin/links', {
      method: 'POST',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        'origin': 'https://evil.example',
      },
      body: 'destinationUrl=x',
    });

    expect(res.status).toBe(403);
  });

  it('[SUCCESS] sets a strict, HTTP-only token cookie once', async () => {
    const session = new Session();
    const first = await session.get('/admin');
    const second = await session.get('/admin');

    expect(first.headers.get('set-cookie')).toMatch(
      /slugger_csrf=[0-9a-f]{64}; Path=\/admin; HttpOnly; SameSite=Strict/,
    );
    expect(second.headers.get('set-cookie')).toBeNull();
  });
});

describe('creating a link', () => {
  it('[ERROR] shows every problem and keeps what was typed', async () => {
    const session = new Session();
    await session.get('/admin/links/new');

    const res = await session.post('/admin/links', {
      slug: 'admin',
      destinationUrl: 'javascript:alert(1)',
      title: 'Kept title',
      expiresAt: '2000-01-01T00:00',
    });
    const html = await res.text();

    expect(res.status).toBe(422);
    expect(html).toContain('admin, api, assets and healthz are reserved');
    expect(html).toContain('value="Kept title"');
    expect(html).toContain('aria-invalid="true"');
    expect(sqlite.prepare('SELECT COUNT(*) AS n FROM links').get()).toEqual({
      n: 0,
    });
  });

  it('[ERROR] reports a slug that is taken, ignoring case', async () => {
    insertLink(sqlite, { slug: 'promo' });
    const session = new Session();
    await session.get('/admin/links/new');

    const res = await session.post('/admin/links', {
      slug: 'PROMO',
      destinationUrl: 'https://example.com',
    });

    expect(res.status).toBe(422);
    expect(await res.text()).toContain('Another link already uses this slug.');
  });

  it('[SUCCESS] shows an empty form', async () => {
    const res = await new Session().get('/admin/links/new');
    const html = await res.text();

    expect(res.status).toBe(200);
    expect(html).toContain('<title>New link · slugger</title>');
    expect(html).toMatch(/name="_csrf" value="[0-9a-f]{64}"/);
    expect(html).toContain('action="/admin/links"');
  });

  it('[SUCCESS] creates the link and announces it on the list', async () => {
    const session = new Session();
    await session.get('/admin/links/new');

    const res = await session.post('/admin/links', {
      slug: 'promo',
      destinationUrl: 'https://example.com/sale',
      title: ' Sale ',
      expiresAt: '2099-01-01T09:00',
    });

    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe(
      '/admin?notice=created&slug=promo',
    );
    expect(row('promo')).toMatchObject({
      destination_url: 'https://example.com/sale',
      title: 'Sale',
      is_active: 1,
      expires_at: Date.UTC(2099, 0, 1, 12, 0),
    });

    const list = await (
      await session.get(res.headers.get('location') ?? '')
    ).text();
    expect(list).toContain('role="status"');
    expect(list).toContain('promo');
  });

  it('[SUCCESS] picks a random slug when none is given', async () => {
    const session = new Session();
    await session.get('/admin/links/new');

    const res = await session.post('/admin/links', {
      destinationUrl: 'https://example.com',
    });

    expect(res.headers.get('location')).toMatch(
      /^\/admin\?notice=created&slug=[A-Za-z0-9]{7}$/,
    );
  });
});

describe('editing a link', () => {
  it('[ERROR] shows the not-found page for a missing link', async () => {
    const session = new Session();
    const page = await session.get('/admin/links/99/edit');
    const post = await session.post('/admin/links/99', {
      destinationUrl: 'https://example.com',
    });

    expect(page.status).toBe(404);
    expect(await page.text()).toContain('Link not found');
    expect(post.status).toBe(404);
  });

  it('[ERROR] does not route an identifier that is not a number', async () => {
    const res = await new Session().get('/admin/links/abc/edit');

    expect(res.status).toBe(404);
  });

  it('[ERROR] shows problems and keeps the stored slug', async () => {
    const id = insertLink(sqlite, { slug: 'promo' });
    const session = new Session();
    await session.get(`/admin/links/${id.toString()}/edit`);

    const res = await session.post(`/admin/links/${id.toString()}`, {
      slug: 'renamed',
      destinationUrl: 'ftp://example.com',
    });
    const html = await res.text();

    expect(res.status).toBe(422);
    expect(html).toContain('value="promo"');
    expect(html).not.toContain('renamed');
  });

  it('[SUCCESS] fills the form from the link', async () => {
    const id = insertLink(sqlite, {
      slug: 'promo',
      title: 'Promo',
      expiresAt: Date.UTC(2099, 0, 1, 12, 0),
    });

    const html = await (
      await new Session().get(`/admin/links/${id.toString()}/edit`)
    ).text();

    expect(html).toContain('<title>Edit promo · slugger</title>');
    expect(html).toContain('value="2099-01-01T09:00"');
    expect(html).toContain('readonly');
  });

  it('[SUCCESS] saves the changes but never the slug', async () => {
    const id = insertLink(sqlite, { slug: 'promo', title: 'Old' });
    const session = new Session();
    await session.get(`/admin/links/${id.toString()}/edit`);

    const res = await session.post(`/admin/links/${id.toString()}`, {
      slug: 'renamed',
      destinationUrl: 'https://example.com/new',
      title: '',
    });

    expect(res.headers.get('location')).toBe(
      '/admin?notice=updated&slug=promo',
    );
    expect(row('promo')).toMatchObject({
      destination_url: 'https://example.com/new',
      title: null,
    });
  });
});

describe('pausing and resuming a link', () => {
  it('[ERROR] shows the not-found page for a missing link', async () => {
    const session = new Session();
    await session.get('/admin');

    expect((await session.post('/admin/links/99/pause')).status).toBe(404);
    expect((await session.post('/admin/links/99/resume')).status).toBe(404);
  });

  it('[SUCCESS] pauses and resumes the link', async () => {
    const id = insertLink(sqlite, { slug: 'promo' });
    const session = new Session();
    await session.get('/admin');

    const paused = await session.post(`/admin/links/${id.toString()}/pause`);
    expect(paused.headers.get('location')).toBe(
      '/admin?notice=paused&slug=promo',
    );
    expect(row('promo')).toMatchObject({ is_active: 0 });

    const resumed = await session.post(`/admin/links/${id.toString()}/resume`);
    expect(resumed.headers.get('location')).toBe(
      '/admin?notice=resumed&slug=promo',
    );
    expect(row('promo')).toMatchObject({ is_active: 1 });
  });
});

describe('deleting a link', () => {
  it('[ERROR] shows the not-found page for a missing link', async () => {
    const session = new Session();
    const page = await session.get('/admin/links/99/delete');
    const post = await session.post('/admin/links/99/delete');

    expect(page.status).toBe(404);
    expect(post.status).toBe(404);
  });

  it('[SUCCESS] asks before deleting', async () => {
    const id = insertLink(sqlite, { slug: 'promo' });

    const html = await (
      await new Session().get(`/admin/links/${id.toString()}/delete`)
    ).text();

    expect(html).toContain(`action="/admin/links/${id.toString()}/delete"`);
    expect(row('promo')).toBeDefined();
  });

  it('[SUCCESS] deletes the link and its clicks', async () => {
    const id = insertLink(sqlite, { slug: 'promo' });
    insertClicks(sqlite, id, [1, 2]);
    const session = new Session();
    await session.get('/admin');

    const res = await session.post(`/admin/links/${id.toString()}/delete`);

    expect(res.headers.get('location')).toBe(
      '/admin?notice=deleted&slug=promo',
    );
    expect(row('promo')).toBeUndefined();
    expect(sqlite.prepare('SELECT COUNT(*) AS n FROM clicks').get()).toEqual({
      n: 0,
    });
  });
});

describe("showing a link's statistics", () => {
  it('[ERROR] shows the not-found page for a missing link', async () => {
    const res = await new Session().get('/admin/links/99');

    expect(res.status).toBe(404);
  });

  it('[SUCCESS] shows the link and its totals of all time by default', async () => {
    const hour = 3_600_000;
    const created = Date.now() - 2 * hour;
    const id = insertLink(sqlite, {
      slug: 'promo',
      title: 'Launch',
      createdAt: created,
    });
    insertVisits(sqlite, id, [
      { at: created + 1000, visitor: 'a' },
      { at: created + 2000, visitor: 'a' },
      { at: created + hour + 1000, visitor: 'b' },
      { at: created + hour + 2000, visitor: 'bot', isBot: true },
    ]);

    const res = await new Session().get(`/admin/links/${id.toString()}`);
    const html = await res.text();

    expect(res.status).toBe(200);
    expect(html).toContain('<title>Statistics for promo · slugger</title>');
    expect(html).toContain('Launch');
    expect(html).toMatch(/Clicks<\/h2><p class="stat-value">3<\/p><\/section>/);
    expect(html).toMatch(/Unique visitors<\/h2><p class="stat-value">2</);
    expect(html).toMatch(
      /href="\/admin\/links\/\d+" aria-current="true" title="All time">All time/,
    );
    expect(html).toMatch(/Bot clicks<\/h2><p class="stat-value">1</);
    expect(html).toMatch(/Top country<\/h2>/);
    expect(html).toContain('12 months');
    expect(html).not.toContain('Since creation');
    expect(html).toContain(`action="/admin/links/${id.toString()}/pause"`);
  });

  it('[SUCCESS] speaks the page language', async () => {
    const id = insertLink(sqlite, { slug: 'promo', isActive: 0 });
    const old = insertLink(sqlite, { slug: 'old', expiresAt: 1 });
    const soon = insertLink(sqlite, {
      slug: 'soon',
      expiresAt: Date.UTC(2099, 0, 1),
    });
    const page = async (linkId: number) =>
      (await new Session().get(`/admin/links/${linkId.toString()}`)).text();

    expect(await page(old)).toContain('Expired Dec 31, 1969');
    expect(await page(soon)).toContain('Expires Dec 31, 2098');

    const html = await (
      await signedInApp().request(
        `/admin/links/${id.toString()}`,
        { headers: { 'accept-language': 'es' } },
        env,
        executionContext().ctx,
      )
    ).text();

    expect(html).toContain('Estadísticas de promo');
    expect(html).toContain('Todo el historial');
    expect(html).toContain('12 meses');
    expect(html).toContain(`action="/admin/links/${id.toString()}/resume"`);
  });
});

describe('link insights on the statistics page', () => {
  it('[ERROR] falls back to all time for an unknown period', async () => {
    const id = insertLink(sqlite, { slug: 'promo' });
    const html = await (
      await new Session().get(`/admin/links/${id.toString()}?window=7y`)
    ).text();

    expect(html).toMatch(/aria-current="true" title="All time">All time</);
  });

  it('[SUCCESS] counts only the picked window and says when it is still running', async () => {
    const hour = 3_600_000;
    const created = Date.now() - 2 * hour;
    const id = insertLink(sqlite, { slug: 'promo', createdAt: created });
    insertVisits(sqlite, id, [
      { at: created + 1000, visitor: 'a' },
      { at: created + 2000, visitor: 'a' },
      { at: created + hour + 1000, visitor: 'b' },
    ]);
    const page = async (query: string) =>
      (await new Session().get(`/admin/links/${id.toString()}${query}`)).text();

    const first = await page('?window=1h&anchor=creation');
    const running = await page('?window=3h&anchor=creation');

    expect(first).toMatch(
      /Clicks<\/h2><p class="stat-value">2<\/p><p class="hint">of 3 in total/,
    );
    expect(first).toMatch(/Unique visitors<\/h2><p class="stat-value">1</);
    expect(first).toMatch(/window=1h&amp;anchor=creation" aria-current="true"/);
    expect(first).toContain('A month is 30 days');
    expect(first).not.toContain('badge-progress');
    expect(running).toContain('<span class="badge badge-progress"');
  });

  it('[SUCCESS] shows the chart, the breakdowns and the latest clicks', async () => {
    const id = insertLink(sqlite, { slug: 'promo', createdAt: 0 });
    const now = Date.now();
    sqlite
      .prepare(
        `INSERT INTO clicks (link_id, clicked_at, ip_address, visitor_id, is_bot, country, city, browser_name, device_type, referrer_type)
         VALUES (?1, ?2, '203.0.113.9', 'v1', 0, 'CL', 'Santiago', 'Firefox', 'mobile', 'direct'),
                (?1, ?2, '198.51.100.1', 'bot', 1, 'US', NULL, NULL, NULL, 'direct')`,
      )
      .run(id, now - 60_000);

    const html = await (
      await new Session().get(`/admin/links/${id.toString()}?window=24h`)
    ).text();

    expect(html).toMatch(/href="[^"]*window=24h" aria-current="true"/);
    expect(html).toContain('1 clicks in this period');
    expect(html).toMatch(/<title>[^<]*: 1 clicks<\/title>/);
    expect(html).toMatch(
      /<g class="tip" aria-hidden="true"><rect [^>]*><\/rect><text [^>]*>[^<]*: 1 clicks<\/text>/,
    );
    expect(html).toContain('<h3>Countries</h3>');
    expect(html).toMatch(
      /<input class="tab-radio" type="radio" name="breakdown" id="breakdown-city" checked/,
    );
    expect(html).toContain('<label class="tab" for="breakdown-device">');
    expect(html).toMatch(/Chile<\/span><span class="barlist-value">1</);
    expect(html).toContain('Santiago, Chile');
    expect(html).toContain('Mobile');
    expect(html).toContain('<span class="mono">198.51.100.1</span>');
    expect(html).toContain('<span class="badge badge-bot">Bot</span>');
    expect(html).toContain(`href="/admin/links/${id.toString()}/clicks.csv"`);
  });
});

describe('exporting clicks as CSV', () => {
  it('[ERROR] shows the not-found page for a missing link', async () => {
    const res = await new Session().get('/admin/links/99/clicks.csv');

    expect(res.status).toBe(404);
  });

  it('[SUCCESS] downloads every click, bots included', async () => {
    expect(csvFileName('promo')).toBe('promo-clicks.csv');
    const id = insertLink(sqlite, { slug: 'promo' });
    insertVisits(sqlite, id, [
      { at: Date.UTC(2026, 0, 1), visitor: 'a' },
      { at: Date.UTC(2026, 0, 2), visitor: 'b', isBot: true },
    ]);

    const res = await new Session().get(
      `/admin/links/${id.toString()}/clicks.csv`,
    );
    const lines = (await res.text()).trim().split('\r\n');

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/csv; charset=utf-8');
    expect(res.headers.get('content-disposition')).toBe(
      'attachment; filename="promo-clicks.csv"',
    );
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain('2026-01-01T00:00:00.000Z');
    expect(lines[2]).toMatch(/,true,,b,/);
  });
});
