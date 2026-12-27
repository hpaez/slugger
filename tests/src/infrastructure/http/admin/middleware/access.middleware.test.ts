import { beforeAll, describe, expect, it } from 'vitest';
import { AuthenticateAdminUseCase } from '../../../../../../src/application/admin/authenticate-admin.use-case';
import { buildContainer } from '../../../../../../src/config/container';
import type { Env } from '../../../../../../src/config/types/env.types';
import { JoseAccessTokenVerifier } from '../../../../../../src/infrastructure/auth/jose-access-token.verifier';
import { createApp } from '../../../../../../src/infrastructure/http/app';
import {
  createTestAccessTeam,
  TEST_AUDIENCE,
  TEST_ISSUER,
  type TestAccessTeam,
} from '../../../../../support/access';
import { createTestD1, migratedDatabase } from '../../../../../support/d1';
import { executionContext } from '../../../../../support/http';

const PRODUCTION = 'https://hpaez.link';
const LOCAL = 'http://localhost:8787';

describe('access middleware', () => {
  let team: TestAccessTeam;
  const db = createTestD1(migratedDatabase());

  beforeAll(async () => {
    team = await createTestAccessTeam();
  });

  /**
   * Sends a request through the app, verifying tokens against the test team.
   *
   * @param url - Full request URL.
   * @param headers - Request headers.
   * @param env - Extra bindings.
   * @returns The response.
   */
  function request(
    url: string,
    headers: Record<string, string> = {},
    env: Partial<Env> = {},
  ) {
    const app = createApp(bindings => ({
      ...buildContainer(bindings),
      ...(bindings.ADMIN_AUTH
        ? {}
        : {
            authenticateAdmin: new AuthenticateAdminUseCase(
              new JoseAccessTokenVerifier({
                issuer: TEST_ISSUER,
                audience: TEST_AUDIENCE,
                keys: team.keys,
              }),
            ),
          }),
    }));
    return app.request(
      url,
      { headers: { Host: new URL(url).host, ...headers } },
      { DB: db, ...env },
      executionContext().ctx,
    );
  }

  it.each(['/admin', '/admin/locale/es'])(
    '[ERROR] refuses %s without a token',
    async path => {
      const res = await request(`${PRODUCTION}${path}`);

      expect(res.status).toBe(403);
      expect(await res.text()).toBe('Forbidden');
      expect(res.headers.get('cache-control')).toBe('private, no-store');
      expect(res.headers.get('set-cookie')).toBeNull();
    },
  );

  it('[ERROR] refuses an expired token', async () => {
    const token = await team.sign({}, { expiresIn: '-1 hour' });

    const res = await request(`${PRODUCTION}/admin`, {
      'Cf-Access-Jwt-Assertion': token,
    });

    expect(res.status).toBe(403);
  });

  it('[ERROR] refuses a forged token', async () => {
    const forger = await createTestAccessTeam();

    const res = await request(`${PRODUCTION}/admin`, {
      'Cf-Access-Jwt-Assertion': await forger.sign(),
    });

    expect(res.status).toBe(403);
  });

  it('[ERROR] ignores disabled sign-in outside the local machine', async () => {
    const res = await request(
      `${PRODUCTION}/admin`,
      {},
      { ADMIN_AUTH: 'disabled' },
    );

    expect(res.status).toBe(403);
    expect(await res.text()).toBe('Forbidden');
  });

  it('[ERROR] rejects a non-local Host even when the request URL is localhost', async () => {
    const res = await request(
      `${LOCAL}/admin`,
      { Host: 'rebinding.example' },
      { ADMIN_AUTH: 'disabled' },
    );

    expect(res.status).toBe(403);
    expect(await res.text()).toBe('Forbidden');
  });

  it('[ERROR] tells a local developer how to sign in', async () => {
    const res = await request(`${LOCAL}/admin`);

    expect(res.status).toBe(403);
    expect(await res.text()).toContain('ADMIN_AUTH=disabled');
  });

  it('[SUCCESS] lets a valid token in and shows who is signed in', async () => {
    const res = await request(`${PRODUCTION}/admin`, {
      'Cf-Access-Jwt-Assertion': await team.sign(),
    });

    expect(res.status).toBe(200);
    expect(await res.text()).toContain('Signed in as hugo@example.com');
  });

  it.each([
    'http://localhost:8787',
    'http://127.0.0.1:8787',
    'http://[::1]:8787',
  ])('[SUCCESS] skips sign-in on %s when disabled', async origin => {
    const res = await request(
      `${origin}/admin`,
      {},
      { ADMIN_AUTH: 'disabled' },
    );

    expect(res.status).toBe(200);
    expect(await res.text()).toContain('Signed in as developer@localhost');
  });

  it('[SUCCESS] leaves redirects and the health check open', async () => {
    const res = await request(`${PRODUCTION}/healthz`);

    expect(res.status).toBe(200);
  });
});
