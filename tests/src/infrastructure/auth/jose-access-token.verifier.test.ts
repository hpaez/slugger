import { base64url } from 'jose';
import { beforeAll, describe, expect, it } from 'vitest';
import { JoseAccessTokenVerifier } from '../../../../src/infrastructure/auth/jose-access-token.verifier';
import {
  createTestAccessTeam,
  TEST_AUDIENCE,
  TEST_ISSUER,
  type TestAccessTeam,
} from '../../../support/access';

describe('JoseAccessTokenVerifier', () => {
  let team: TestAccessTeam;
  let verifier: JoseAccessTokenVerifier;

  beforeAll(async () => {
    team = await createTestAccessTeam();
    verifier = new JoseAccessTokenVerifier({
      issuer: TEST_ISSUER,
      audience: TEST_AUDIENCE,
      keys: team.keys,
    });
  });

  it.each([[undefined], [''], ['not-a-jwt'], ['a.b.c']])(
    '[ERROR] refuses the token %j',
    async token => {
      expect(await verifier.verify(token)).toBeUndefined();
    },
  );

  it('[ERROR] refuses an expired token', async () => {
    const token = await team.sign({}, { expiresIn: '-5 minutes' });

    expect(await verifier.verify(token)).toBeUndefined();
  });

  it('[ERROR] refuses a token that is not valid yet', async () => {
    const token = await team.sign({}, { notBefore: '5 minutes' });

    expect(await verifier.verify(token)).toBeUndefined();
  });

  it('[ERROR] refuses a token for another application', async () => {
    const token = await team.sign({ aud: 'another-application' });

    expect(await verifier.verify(token)).toBeUndefined();
  });

  it('[ERROR] refuses a token from another team', async () => {
    const token = await team.sign({
      iss: 'https://someone-else.cloudflareaccess.com',
    });

    expect(await verifier.verify(token)).toBeUndefined();
  });

  it('[ERROR] refuses a token signed with another key', async () => {
    const forger = await createTestAccessTeam();
    const token = await forger.sign();

    expect(await verifier.verify(token)).toBeUndefined();
  });

  it('[ERROR] refuses a token whose payload was changed', async () => {
    const [header, , signature] = (await team.sign()).split('.');
    const payload = base64url.encode(
      JSON.stringify({
        email: 'attacker@example.com',
        sub: 'x',
        iss: TEST_ISSUER,
        aud: TEST_AUDIENCE,
        exp: Math.floor(Date.now() / 1000) + 3600,
      }),
    );

    expect(
      await verifier.verify(`${header ?? ''}.${payload}.${signature ?? ''}`),
    ).toBeUndefined();
  });

  it('[ERROR] refuses an unsigned token', async () => {
    const [, payload] = (await team.sign()).split('.');
    const header = base64url.encode(
      JSON.stringify({ alg: 'none', typ: 'JWT' }),
    );

    expect(
      await verifier.verify(`${header}.${payload ?? ''}.`),
    ).toBeUndefined();
  });

  it.each([[{ email: undefined }], [{ email: '' }], [{ email: 42 }]])(
    '[ERROR] refuses a token without a usable email: %j',
    async claims => {
      const token = await team.sign(claims);

      expect(await verifier.verify(token)).toBeUndefined();
    },
  );

  it('[ERROR] lets unexpected failures surface', async () => {
    const broken = new JoseAccessTokenVerifier({
      issuer: TEST_ISSUER,
      audience: TEST_AUDIENCE,
      keys: () => Promise.reject(new Error('network down')),
    });

    await expect(broken.verify(await team.sign())).rejects.toThrow(
      'network down',
    );
  });

  it('[SUCCESS] returns the identity of a valid token', async () => {
    const token = await team.sign();

    expect(await verifier.verify(token)).toEqual({
      email: 'hugo@example.com',
      subject: 'user-123',
    });
  });

  it('[SUCCESS] tolerates a small clock difference', async () => {
    const token = await team.sign({}, { expiresIn: '-10 seconds' });

    expect(await verifier.verify(token)).toBeDefined();
  });
});
