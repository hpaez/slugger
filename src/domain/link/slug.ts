import { InvalidSlugError } from '../shared/errors';

/** Letters, digits, `-` and `_`, 1 to 64 characters, not starting with a symbol. */
const SLUG_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;

/**
 * The path after the domain in a short link, e.g. `launch` in `hpaez.link/launch`.
 * Value object: immutable, validated on creation and compared without regard to case.
 */
export class Slug {
  /**
   * Paths the application itself uses, which can never be slugs. Paths with a dot, such as
   * `favicon.ico`, are already excluded by the format rules.
   */
  static readonly RESERVED: ReadonlySet<string> = new Set([
    'admin',
    'api',
    'assets',
    'healthz',
  ]);

  private constructor(readonly value: string) {}

  /**
   * Creates a slug, enforcing the format and reserved-word rules.
   *
   * @throws InvalidSlugError when the value is not a valid slug.
   */
  static create(value: string): Slug {
    if (!SLUG_PATTERN.test(value)) {
      throw new InvalidSlugError(
        `"${value}" must be 1 to 64 letters, digits, "-" or "_", starting with a letter or digit`,
      );
    }
    if (Slug.RESERVED.has(value.toLowerCase())) {
      throw new InvalidSlugError(`"${value}" is reserved`);
    }
    return new Slug(value);
  }

  /** Like `create`, but returns undefined instead of throwing, for lookups of untrusted input. */
  static parse(value: string): Slug | undefined {
    try {
      return Slug.create(value);
    } catch {
      return undefined;
    }
  }

  /** Slugs are case-insensitive: `Launch` and `launch` are the same link. */
  equals(other: Slug): boolean {
    return this.value.toLowerCase() === other.value.toLowerCase();
  }

  toString(): string {
    return this.value;
  }
}
