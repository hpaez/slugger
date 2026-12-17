import { errors, jwtVerify, type JWTVerifyGetKey } from 'jose';
import type { AdminIdentity } from '../../application/admin/types/admin-identity.types';
import type { AccessTokenVerifier } from '../../application/ports/access-token-verifier';

/** What a token must match to be accepted. */
export interface JoseAccessTokenVerifierOptions {
  /** Team domain URL, e.g. `https://team.cloudflareaccess.com`; the token's `iss`. */
  issuer: string;
  /** Application Audience (AUD) tag of the Access application; the token's `aud`. */
  audience: string;
  /** Public keys that signed the token, usually the team's remote key set. */
  keys: JWTVerifyGetKey;
}

/** Allowed clock difference between Cloudflare and the Worker, in seconds. */
const CLOCK_TOLERANCE_SECONDS = 30;

/**
 * Adapter: verifies the Cloudflare Access JWT (`Cf-Access-Jwt-Assertion`) with jose. The
 * signature, algorithm, issuer, audience, expiry and not-before time must all be valid, so
 * a request that reaches the Worker without passing through Access is refused.
 */
export class JoseAccessTokenVerifier implements AccessTokenVerifier {
  constructor(private readonly options: JoseAccessTokenVerifierOptions) {}

  async verify(token?: string): Promise<AdminIdentity | undefined> {
    if (!token) {
      return undefined;
    }
    try {
      const { payload } = await jwtVerify(token, this.options.keys, {
        issuer: this.options.issuer,
        audience: this.options.audience,
        algorithms: ['RS256'],
        clockTolerance: CLOCK_TOLERANCE_SECONDS,
        requiredClaims: ['exp', 'sub'],
      });
      const { email, sub } = payload;
      return typeof email === 'string' && email !== '' && sub
        ? { email, subject: sub }
        : undefined;
    } catch (error) {
      if (error instanceof errors.JOSEError) {
        return undefined;
      }
      throw error;
    }
  }
}
