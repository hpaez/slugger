import type { Link } from './link';
import type { Slug } from './slug';
import type { LinkDraft } from './types/link.types';

/** Port: storage of short links. */
export interface LinkRepository {
  /** Finds the link with this slug, ignoring case; undefined when there is none. */
  findBySlug(slug: Slug): Promise<Link | undefined>;
  /** Finds the link with this identifier; undefined when there is none. */
  findById(id: number): Promise<Link | undefined>;
  /**
   * Stores a new link and returns it with its identifier.
   *
   * @throws SlugTakenError when another link already uses the slug.
   */
  create(draft: LinkDraft): Promise<Link>;
  /** Stores the new state of an existing link. */
  update(link: Link): Promise<void>;
  /** Deletes a link and its clicks; returns false when it did not exist. */
  delete(id: number): Promise<boolean>;
}
