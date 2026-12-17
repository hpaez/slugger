/** The person signed in to the admin panel, as the identity provider vouches for them. */
export interface AdminIdentity {
  /** Email address the person signed in with. */
  email: string;
  /** Stable identifier of the person at the identity provider. */
  subject: string;
}
