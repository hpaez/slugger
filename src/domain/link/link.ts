import { InvalidExpiryError, InvalidTitleError } from '../shared/errors';
import type { DestinationUrl } from './destination-url';
import type { Slug } from './slug';
import type {
  LinkDetails,
  LinkDraft,
  LinkProps,
  LinkStatus,
} from './types/link.types';

/** Longest title accepted. */
export const MAX_TITLE_LENGTH = 120;

/**
 * Trims a title and checks its length.
 *
 * @param title - Title as typed.
 * @returns The trimmed title, or undefined when blank.
 * @throws InvalidTitleError when it is too long.
 */
export function normalizeTitle(title?: string): string | undefined {
  const trimmed = title?.trim();
  if (!trimmed) {
    return undefined;
  }
  if (trimmed.length > MAX_TITLE_LENGTH) {
    throw new InvalidTitleError(
      `Titles are limited to ${MAX_TITLE_LENGTH.toString()} characters`,
    );
  }
  return trimmed;
}

/**
 * Checks that an expiry is a valid time in the future.
 *
 * @param expiresAt - Expiry, epoch milliseconds, if any.
 * @param now - Current time.
 * @throws InvalidExpiryError when the expiry is not a valid time or has already passed.
 */
export function assertFutureExpiry(
  expiresAt: number | undefined,
  now: number,
): void {
  if (expiresAt === undefined) {
    return;
  }
  if (!Number.isFinite(expiresAt)) {
    throw new InvalidExpiryError('The expiry is not a valid time');
  }
  if (expiresAt <= now) {
    throw new InvalidExpiryError('The expiry must be in the future');
  }
}

/** A short link: a slug that redirects to a destination URL. */
export class Link {
  private constructor(private readonly props: LinkProps) {}

  /**
   * Prepares a new, active link. The slug is already valid; this checks the title and that
   * any expiry is in the future.
   */
  static draft(slug: Slug, details: LinkDetails, now: number): LinkDraft {
    assertFutureExpiry(details.expiresAt, now);
    return {
      slug,
      destinationUrl: details.destinationUrl,
      title: normalizeTitle(details.title),
      isActive: true,
      expiresAt: details.expiresAt,
      createdAt: now,
      updatedAt: now,
    };
  }

  /** Rebuilds a link from stored state; storage is trusted to hold valid values. */
  static fromProps(props: LinkProps): Link {
    return new Link({ ...props });
  }

  get id(): number {
    return this.props.id;
  }

  get slug(): Slug {
    return this.props.slug;
  }

  get destinationUrl(): DestinationUrl {
    return this.props.destinationUrl;
  }

  get title(): string | undefined {
    return this.props.title;
  }

  get isActive(): boolean {
    return this.props.isActive;
  }

  get expiresAt(): number | undefined {
    return this.props.expiresAt;
  }

  get createdAt(): number {
    return this.props.createdAt;
  }

  get updatedAt(): number {
    return this.props.updatedAt;
  }

  /** Whether the link has expired at the given time. */
  isExpiredAt(now: number): boolean {
    return this.props.expiresAt !== undefined && this.props.expiresAt <= now;
  }

  /** A link redirects while it is active and not expired. */
  canRedirectAt(now: number): boolean {
    return this.statusAt(now) === 'active';
  }

  /** Status at the given time; a paused link reads as paused even after it expires. */
  statusAt(now: number): LinkStatus {
    if (!this.props.isActive) {
      return 'paused';
    }
    return this.isExpiredAt(now) ? 'expired' : 'active';
  }

  /**
   * Returns the link with new details. The slug never changes, so shared links keep working.
   * An expiry that is already past is accepted only if it is the one the link had.
   */
  edit(details: LinkDetails, now: number): Link {
    if (details.expiresAt !== this.props.expiresAt) {
      assertFutureExpiry(details.expiresAt, now);
    }
    return new Link({
      ...this.props,
      destinationUrl: details.destinationUrl,
      title: normalizeTitle(details.title),
      expiresAt: details.expiresAt,
      updatedAt: now,
    });
  }

  /** Returns the link paused (true) or resumed (false). */
  withActive(isActive: boolean, now: number): Link {
    return new Link({ ...this.props, isActive, updatedAt: now });
  }
}
