import type { Link } from './link';
import type { Slug } from './slug';

/** Port: storage of short links. */
export interface LinkRepository {
  /** Finds the link with this slug, ignoring case; null when there is none. */
  findBySlug(slug: Slug): Promise<Link | null>;
}
