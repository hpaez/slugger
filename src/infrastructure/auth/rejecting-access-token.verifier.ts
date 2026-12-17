import type { AccessTokenVerifier } from '../../application/ports/access-token-verifier';

/**
 * Adapter used when Access is not configured: refuses every token, so a missing setting
 * locks the panel instead of opening it.
 */
export class RejectingAccessTokenVerifier implements AccessTokenVerifier {
  verify(): Promise<undefined> {
    return Promise.resolve(undefined);
  }
}
