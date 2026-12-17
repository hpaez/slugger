import type { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import app, { type Env } from '../../src/index';
import { createTestD1, migratedDatabase } from '../support/d1';

const IPHONE_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';

/** Collects waitUntil promises so tests can await the background click write. */
function executionContext() {
  const pending: Promise<unknown>[] = [];
  const ctx = {
    waitUntil: (p: Promise<unknown>) => pending.push(p),
    passThroughOnException: () => undefined,
    props: {},
  } as unknown as ExecutionContext;
  return { ctx, settle: () => Promise.all(pending) };
}

describe('GET /:slug', () => {
  let sqlite: DatabaseSync;
  let env: Env;

  beforeEach(() => {
    sqlite = migratedDatabase();
    env = { DB: createTestD1(sqlite), VISITOR_ID_SALT: 'test-salt' };
    const insert = sqlite.prepare(
      `INSERT INTO links (slug, destination_url, is_active, expires_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, 0, 0)`,
    );
    insert.run('promo', 'https://example.com/landing', 1, null);
    insert.run('paused', 'https://example.com/paused', 0, null);
    insert.run('old', 'https://example.com/old', 1, 1);
  });

  async function get(path: string, headers: Record<string, string> = {}) {
    const { ctx, settle } = executionContext();
    const res = await app.request(path, { headers }, env, ctx);
    await settle();
    return res;
  }

  it.each(['/missing', '/paused', '/old'])(
    '[ERROR] returns 404 for %s without recording',
    async path => {
      const res = await get(path);
      expect(res.status).toBe(404);
      expect(sqlite.prepare('SELECT COUNT(*) AS n FROM clicks').get()).toEqual({
        n: 0,
      });
    },
  );

  it('[SUCCESS] redirects with a non-cacheable 302', async () => {
    const res = await get('/promo');
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('https://example.com/landing');
    expect(res.headers.get('cache-control')).toContain('no-store');
  });

  it('[SUCCESS] matches slugs regardless of case', async () => {
    expect((await get('/PROMO')).status).toBe(302);
  });

  it('[SUCCESS] records the click with request metadata', async () => {
    await get('/promo?utm_source=instagram&utm_campaign=launch', {
      'user-agent': IPHONE_SAFARI,
      'cf-connecting-ip': '203.0.113.7',
      'referer': 'https://www.google.com/',
      'accept-language': 'es-CL,es;q=0.9,en;q=0.8',
      'sec-gpc': '1',
    });

    const click = sqlite.prepare('SELECT * FROM clicks').get();
    expect(click).toMatchObject({
      ip_address: '203.0.113.7',
      is_bot: 0,
      referrer_host: 'google.com',
      referrer_type: 'search',
      utm_source: 'instagram',
      utm_campaign: 'launch',
      query_string: 'utm_source=instagram&utm_campaign=launch',
      browser_name: 'Mobile Safari',
      os_name: 'iOS',
      device_type: 'mobile',
      language: 'es-CL',
      global_privacy_control: 1,
    });
    expect(click?.visitor_id).toMatch(/^[0-9a-f]{32}$/);
  });

  it('[SUCCESS] flags link-preview bots', async () => {
    await get('/promo', { 'user-agent': 'WhatsApp/2.23.20.0 A' });
    expect(sqlite.prepare('SELECT is_bot FROM clicks').get()).toEqual({
      is_bot: 1,
    });
  });
});

describe('GET /healthz', () => {
  it('[SUCCESS] reports the service as up', async () => {
    const res = await app.request('/healthz');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok' });
  });
});
