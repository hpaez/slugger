import {
  createLocalJWKSet,
  exportJWK,
  generateKeyPair,
  SignJWT,
  type JWTPayload,
  type JWTVerifyGetKey,
} from 'jose';
import { AuthenticateAdminUseCase } from '../../src/application/admin/authenticate-admin.use-case';
import { buildContainer } from '../../src/config/container';
import type { Env } from '../../src/config/types/env.types';
import { DevelopmentAccessTokenVerifier } from '../../src/infrastructure/auth/development-access-token.verifier';
import { createApp } from '../../src/infrastructure/http/app';

export const TEST_ISSUER = 'https://slugger-test.cloudflareaccess.com';
export const TEST_AUDIENCE = 'test-application-aud-tag';
export const TEST_KEY_ID = 'test-key';

/** An Access team stand-in: a signing key and the public key set to verify with. */
export interface TestAccessTeam {
  /** Public keys, as `createRemoteJWKSet` would return them. */
  keys: JWTVerifyGetKey;
  /** Signs a token with valid claims, letting a test change any of them. */
  sign: (
    claims?: JWTPayload,
    options?: { expiresIn?: string | number; notBefore?: string | number },
  ) => Promise<string>;
}

/**
 * Creates an RSA key pair and a signer that issues tokens shaped like Cloudflare Access's.
 *
 * @returns The test team.
 */
export async function createTestAccessTeam(): Promise<TestAccessTeam> {
  const { privateKey, publicKey } = await generateKeyPair('RS256');
  const jwk = {
    ...(await exportJWK(publicKey)),
    kid: TEST_KEY_ID,
    alg: 'RS256',
  };
  return {
    keys: createLocalJWKSet({ keys: [jwk] }),
    sign: async (claims = {}, options = {}) => {
      const jwt = new SignJWT({
        email: 'hugo@example.com',
        type: 'app',
        iss: TEST_ISSUER,
        aud: TEST_AUDIENCE,
        sub: 'user-123',
        ...claims,
      })
        .setProtectedHeader({ alg: 'RS256', kid: TEST_KEY_ID })
        .setIssuedAt()
        .setExpirationTime(options.expiresIn ?? '1h');
      if (options.notBefore !== undefined) {
        jwt.setNotBefore(options.notBefore);
      }
      return jwt.sign(privateKey);
    },
  };
}

/**
 * The app with sign-in satisfied, for tests of what the panel does once inside.
 *
 * @returns The HTTP application.
 */
export function signedInApp() {
  return createApp((env: Env) => ({
    ...buildContainer(env),
    authenticateAdmin: new AuthenticateAdminUseCase(
      new DevelopmentAccessTokenVerifier(),
    ),
  }));
}
