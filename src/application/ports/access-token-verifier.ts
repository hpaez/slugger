import type { AdminIdentity } from '../admin/types/admin-identity.types';

/** Checks a sign-in token issued by the identity provider in front of the panel. */
export interface AccessTokenVerifier {
  /** Returns who the token belongs to, or undefined when it is missing, invalid or expired. */
  verify(token?: string): Promise<AdminIdentity | undefined>;
}
