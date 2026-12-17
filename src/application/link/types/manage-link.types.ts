/** Fields of the link form. */
export type LinkField = 'slug' | 'destinationUrl' | 'title' | 'expiresAt';

/** Error code of each field that failed, e.g. `{ slug: 'slug-taken' }`. */
export type LinkFieldErrors = Partial<Record<LinkField, string>>;

/** What an admin sets on an existing link. The slug cannot change. */
export interface UpdateLinkInput {
  /** Where the link redirects, as typed. */
  destinationUrl: string;
  /** Optional label. */
  title?: string;
  /** Optional expiry, epoch milliseconds; NaN when the typed value could not be read. */
  expiresAt?: number;
}

/** What an admin sets on a new link. */
export interface CreateLinkInput extends UpdateLinkInput {
  /** Path after the domain; a random one is generated when blank. */
  slug?: string;
}
