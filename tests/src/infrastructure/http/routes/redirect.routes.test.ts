import type { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../../../../../src/config/types/env.types';
import { buildContainer } from '../../../../../src/config/container';
import { createApp } from '../../../../../src/infrastructure/http/app';
import { createTestD1, migratedDatabase } from '../../../../support/d1';
import { executionContext } from '../../../../support/http';
import { USER_AGENTS } from '../../../../support/user-agents';

describe('GET /:slug', () => {
  let sqlite: DatabaseSync;
  let env: Env;

  beforeEach(() => {
    sqlite = migratedDatabase();
    env = {
      DB: createTestD1(sqlite),
      VISITOR_ID_SALT: 'test-salt',
      REDIRECT_RATE_LIMITER: {
        limit: async () => ({ success: true }),
      },
    };
    const insert = sqlite.prepare(
      `INSERT INTO links (slug, destination_url, is_active, expires_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, 0, 0)`,
    );
    insert.run('promo', 'https://example.com/landing', 1, null);
    insert.run('paused', 'https://example.com/paused', 0, null);
    insert.run('old', 'https://example.com/old', 1, 1);
  });

  /** Sends a request through the app and waits for the background click write. */
  async function get(
    path: string,
    headers: Record<string, string> = {},
    app = createApp(),
  ) {
    const { ctx, settle } = executionContext();
    const res = await app.request(path, { headers }, env, ctx);
    await settle();
    return res;
  }

  it.each(['/missing', '/paused', '/old', '/api'])(
    '[ERROR] returns 404 for %s without recording',
    async path => {
      const res = await get(path);
      expect(res.status).toBe(404);
      expect(await res.text()).toBe('Not found');
      expect(sqlite.prepare('SELECT COUNT(*) AS n FROM clicks').get()).toEqual({
        n: 0,
      });
    },
  );

  it('[ERROR] still redirects when recording the click fails', async () => {
    const error = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    const failing = createApp(bindings => {
      const container = buildContainer(bindings);
      vi.spyOn(container.recordClick, 'execute').mockRejectedValue(
        new Error('D1 is down'),
      );
      return container;
    });

    const res = await get('/promo', {}, failing);

    expect(res.status).toBe(302);
    expect(error).toHaveBeenCalledWith(
      'Failed to record click',
      expect.objectContaining({ slug: 'promo' }),
    );
  });

  it('[SUCCESS] redirects with a non-cacheable 302', async () => {
    const res = await get('/promo');
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('https://example.com/landing');
    expect(res.headers.get('cache-control')).toBe(
      'private, no-store, max-age=0',
    );
    expect(res.headers.get('x-robots-tag')).toBe('noindex');
  });

  it('[ERROR] rejects throttled redirects without recording a click', async () => {
    const limit = vi.fn().mockResolvedValue({ success: false });
    env.REDIRECT_RATE_LIMITER = { limit };

    const res = await get('/promo', {
      'cf-connecting-ip': '203.0.113.8',
    });

    expect(res.status).toBe(429);
    expect(res.headers.get('retry-after')).toBe('60');
    expect(limit).toHaveBeenCalledWith({ key: '203.0.113.8' });
    expect(sqlite.prepare('SELECT COUNT(*) AS n FROM clicks').get()).toEqual({
      n: 0,
    });
  });

  it('[ERROR] does not record clicks when the rate limiter is unavailable', async () => {
    env.REDIRECT_RATE_LIMITER = undefined;

    const res = await get('/promo');

    expect(res.status).toBe(503);
    expect(sqlite.prepare('SELECT COUNT(*) AS n FROM clicks').get()).toEqual({
      n: 0,
    });
  });

  it('[SUCCESS] matches slugs regardless of case', async () => {
    expect((await get('/PROMO')).status).toBe(302);
  });

  it('[SUCCESS] records the click with request metadata', async () => {
    await get('/promo?utm_source=instagram&utm_campaign=launch', {
      'user-agent': USER_AGENTS.safariIphone,
      'cf-connecting-ip': '203.0.113.7',
      'referer': 'https://www.google.com/',
      'accept-language': 'es-CL,es;q=0.9,en;q=0.8',
      'sec-gpc': '1',
    });

    const click = sqlite.prepare('SELECT * FROM clicks').get();
    expect(click).toMatchObject({
      ip_address: '203.0.113.7',
      is_bot: 0,
      referrer_type: 'search',
      utm_source: 'instagram',
      utm_campaign: 'launch',
      browser_name: 'Mobile Safari',
      device_type: 'mobile',
      language: 'es-CL',
      global_privacy_control: 1,
    });
    expect(click?.visitor_id).toMatch(/^[0-9a-f]{32}$/);
  });

  it('[SUCCESS] flags link-preview bots', async () => {
    await get('/promo', { 'user-agent': USER_AGENTS.whatsappPreview });
    expect(sqlite.prepare('SELECT is_bot FROM clicks').get()).toEqual({
      is_bot: 1,
    });
  });
});
