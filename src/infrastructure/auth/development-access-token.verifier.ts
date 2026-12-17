import type { AdminIdentity } from '../../application/admin/types/admin-identity.types';
import type { AccessTokenVerifier } from '../../application/ports/access-token-verifier';

/** Identity used when sign-in is disabled for local development. */
export const DEVELOPMENT_ADMIN: Readonly<AdminIdentity> = {
  email: 'developer@localhost',
  subject: 'local-development',
};

/**
 * Adapter for local development only: accepts every request as {@link DEVELOPMENT_ADMIN}.
 * The HTTP layer also refuses to use it for any host other than the local machine.
 */
export class DevelopmentAccessTokenVerifier implements AccessTokenVerifier {
  verify(): Promise<AdminIdentity> {
    return Promise.resolve({ ...DEVELOPMENT_ADMIN });
  }
}
