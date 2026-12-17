import type { AccessTokenVerifier } from '../ports/access-token-verifier';
import type { AdminIdentity } from './types/admin-identity.types';

/** Use case: decide whether a request to the admin panel comes from a signed-in admin. */
export class AuthenticateAdminUseCase {
  constructor(private readonly verifier: AccessTokenVerifier) {}

  /** Resolves the admin behind a token; undefined means the request must be refused. */
  execute(token?: string): Promise<AdminIdentity | undefined> {
    return this.verifier.verify(token);
  }
}
