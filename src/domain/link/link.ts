import type { DestinationUrl } from './destination-url';
import type { Slug } from './slug';
import type { LinkProps, LinkStatus } from './types/link.types';

/** A short link: a slug that redirects to a destination URL. */
export class Link {
  private constructor(private readonly props: LinkProps) {}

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
}
