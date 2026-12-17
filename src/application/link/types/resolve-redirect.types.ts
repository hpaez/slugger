import type { Link } from '../../../domain/link/link';

/** Outcome of resolving a slug: the link to redirect to, or nothing. */
export type RedirectResolution =
  | {
      /** A redirectable link exists for the slug. */
      found: true;
      /** The link to redirect to. */
      link: Link;
      /** Time of the resolution, reused as the click time. */
      resolvedAt: number;
    }
  | {
      /** No active, unexpired link has this slug. */
      found: false;
    };
