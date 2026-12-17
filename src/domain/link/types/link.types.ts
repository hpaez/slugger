import type { DestinationUrl } from '../destination-url';
import type { Slug } from '../slug';

/** State of a short link. Times are Unix epoch milliseconds (UTC). */
export interface LinkProps {
  /** Identifier assigned by storage. */
  id: number;
  /** Path after the domain. */
  slug: Slug;
  /** Where the link redirects. */
  destinationUrl: DestinationUrl;
  /** Optional label shown in the admin panel. */
  title: string | null;
  /** False while the link is paused. */
  isActive: boolean;
  /** Optional time after which the link stops redirecting. */
  expiresAt: number | null;
  /** Creation time. */
  createdAt: number;
  /** Last update time. */
  updatedAt: number;
}
