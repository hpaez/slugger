import type { DestinationUrl } from '../destination-url';
import type { Slug } from '../slug';

/** Whether a link redirects right now, and if not, why. */
export type LinkStatus = 'active' | 'paused' | 'expired';

/** What an admin can set when creating or editing a link. */
export interface LinkDetails {
  /** Where the link redirects. */
  destinationUrl: DestinationUrl;
  /** Optional label; blank means none. */
  title?: string;
  /** Optional time after which the link stops redirecting. */
  expiresAt?: number;
}

/** A link that is ready to store but has no identifier yet. */
export type LinkDraft = Omit<LinkProps, 'id'>;

/** State of a short link. Times are Unix epoch milliseconds (UTC). */
export interface LinkProps {
  /** Identifier assigned by storage. */
  id: number;
  /** Path after the domain. */
  slug: Slug;
  /** Where the link redirects. */
  destinationUrl: DestinationUrl;
  /** Optional label shown in the admin panel. */
  title?: string;
  /** False while the link is paused. */
  isActive: boolean;
  /** Optional time after which the link stops redirecting. */
  expiresAt?: number;
  /** Creation time. */
  createdAt: number;
  /** Last update time. */
  updatedAt: number;
}
