import type { Clock } from '../../src/application/ports/clock';
import type { ClickRequestContext } from '../../src/application/click/types/record-click.types';
import type { ClickRepository } from '../../src/domain/click/click.repository';
import type { Click } from '../../src/domain/click/types/click.types';
import { DestinationUrl } from '../../src/domain/link/destination-url';
import { Link } from '../../src/domain/link/link';
import type { LinkRepository } from '../../src/domain/link/link.repository';
import { Slug } from '../../src/domain/link/slug';
import type { LinkProps } from '../../src/domain/link/types/link.types';

/** A clock that always returns the same time. */
export class FixedClock implements Clock {
  constructor(public time: number) {}

  now(): number {
    return this.time;
  }
}

/** Link repository kept in memory, for use-case tests. */
export class InMemoryLinkRepository implements LinkRepository {
  constructor(private readonly links: Link[] = []) {}

  findBySlug(slug: Slug): Promise<Link | undefined> {
    return Promise.resolve(this.links.find(link => link.slug.equals(slug)));
  }
}

/** Click repository kept in memory, for use-case tests. */
export class InMemoryClickRepository implements ClickRepository {
  readonly saved: Click[] = [];

  save(click: Click): Promise<void> {
    this.saved.push(click);
    return Promise.resolve();
  }
}

/** Builds a link with sensible defaults. */
export function buildLink(
  overrides: Partial<Omit<LinkProps, 'slug' | 'destinationUrl'>> & {
    slug?: string;
    destinationUrl?: string;
  } = {},
): Link {
  const {
    slug = 'promo',
    destinationUrl = 'https://example.com/landing',
    ...rest
  } = overrides;
  return Link.fromProps({
    id: 1,
    isActive: true,
    createdAt: 0,
    updatedAt: 0,
    ...rest,
    slug: Slug.create(slug),
    destinationUrl: DestinationUrl.create(destinationUrl),
  });
}

/** Builds a request context with no metadata, to override field by field. */
export function buildRequestContext(
  overrides: Partial<ClickRequestContext> = {},
): ClickRequestContext {
  return {
    url: 'https://hpaez.link/promo',
    clientHints: {},
    geo: {},
    network: {},
    ...overrides,
  };
}
