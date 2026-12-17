import type { Clock } from '../../src/application/ports/clock';
import type { ClickRequestContext } from '../../src/application/click/types/record-click.types';
import type { ClickRepository } from '../../src/domain/click/click.repository';
import type { Click } from '../../src/domain/click/types/click.types';
import { DestinationUrl } from '../../src/domain/link/destination-url';
import { Link } from '../../src/domain/link/link';
import type { LinkRepository } from '../../src/domain/link/link.repository';
import { Slug } from '../../src/domain/link/slug';
import type {
  LinkDraft,
  LinkProps,
} from '../../src/domain/link/types/link.types';
import { SlugTakenError } from '../../src/domain/shared/errors';
import type { SlugGenerator } from '../../src/application/ports/slug-generator';

/** A clock that always returns the same time. */
export class FixedClock implements Clock {
  constructor(public time: number) {}

  now(): number {
    return this.time;
  }
}

/** Link repository kept in memory, for use-case tests. */
export class InMemoryLinkRepository implements LinkRepository {
  private nextId: number;

  constructor(readonly links: Link[] = []) {
    this.nextId = Math.max(0, ...links.map(link => link.id)) + 1;
  }

  findBySlug(slug: Slug): Promise<Link | undefined> {
    return Promise.resolve(this.links.find(link => link.slug.equals(slug)));
  }

  findById(id: number): Promise<Link | undefined> {
    return Promise.resolve(this.links.find(link => link.id === id));
  }

  create(draft: LinkDraft): Promise<Link> {
    if (this.links.some(link => link.slug.equals(draft.slug))) {
      return Promise.reject(
        new SlugTakenError(`"${draft.slug.value}" is already in use`),
      );
    }
    const link = Link.fromProps({ ...draft, id: this.nextId++ });
    this.links.push(link);
    return Promise.resolve(link);
  }

  update(link: Link): Promise<void> {
    const index = this.links.findIndex(stored => stored.id === link.id);
    this.links[index] = link;
    return Promise.resolve();
  }

  delete(id: number): Promise<boolean> {
    const index = this.links.findIndex(link => link.id === id);
    if (index === -1) {
      return Promise.resolve(false);
    }
    this.links.splice(index, 1);
    return Promise.resolve(true);
  }
}

/** Slug generator that returns the given slugs in order, then repeats the last one. */
export class SequenceSlugGenerator implements SlugGenerator {
  private index = 0;

  constructor(private readonly slugs: readonly string[]) {}

  generate(): string {
    const slug = this.slugs[Math.min(this.index, this.slugs.length - 1)];
    this.index++;
    return slug ?? 'generated';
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

/**
 * Builds a click with every field known, to override field by field.
 *
 * @param overrides - Top-level fields to replace.
 * @returns The click.
 */
export function buildFullClick(overrides: Partial<Click> = {}): Click {
  return {
    linkId: 1,
    clickedAt: 1_700_000_000_000,
    ipAddress: '203.0.113.7',
    visitorId: 'visitor-1',
    isBot: false,
    geo: {
      country: 'CL',
      region: 'Santiago Metropolitan',
      regionCode: 'RM',
      city: 'Santiago',
      postalCode: '8320000',
      continent: 'SA',
      latitude: -33.45,
      longitude: -70.66,
      timezone: 'America/Santiago',
      isEuCountry: false,
    },
    network: {
      asn: 7418,
      asOrganization: 'Example ISP',
      colo: 'SCL',
      httpProtocol: 'HTTP/2',
      tlsVersion: 'TLSv1.3',
    },
    source: {
      referrer: 'https://t.co/x',
      referrerHost: 't.co',
      referrerType: 'social',
      utmSource: 'ig',
      utmMedium: 'story',
      utmCampaign: 'launch',
      utmTerm: 'shoes',
      utmContent: 'v1',
      queryString: 'utm_source=ig',
    },
    client: {
      userAgent: 'Mozilla/5.0',
      browserName: 'Chrome',
      browserVersion: '131.0',
      engineName: 'Blink',
      osName: 'Windows',
      osVersion: '10',
      deviceType: 'desktop',
      deviceVendor: 'Dell',
      deviceModel: 'XPS',
      inAppBrowser: 'Instagram',
      acceptLanguage: 'es-CL,es;q=0.9',
      language: 'es-CL',
    },
    privacy: { doNotTrack: false, globalPrivacyControl: true },
    ...overrides,
  };
}

/**
 * Builds a click with nothing known beyond what every click has.
 *
 * @param overrides - Top-level fields to replace.
 * @returns The click.
 */
export function buildBareClick(overrides: Partial<Click> = {}): Click {
  return {
    linkId: 1,
    clickedAt: 1_700_000_000_000,
    isBot: false,
    geo: {},
    network: {},
    source: { referrerType: 'direct' },
    client: {},
    privacy: {},
    ...overrides,
  };
}
