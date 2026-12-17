/** Makes slugs for links created without one. */
export interface SlugGenerator {
  /** Returns a new random slug that passes the slug rules. */
  generate(): string;
}
