import type { LinkRepository } from '../../domain/link/link.repository';
import { Slug } from '../../domain/link/slug';
import type { Clock } from '../ports/clock';
import type { RedirectResolution } from './types/resolve-redirect.types';

/** Use case: find where a short link should send a visitor right now. */
export class ResolveRedirectUseCase {
  constructor(
    private readonly links: LinkRepository,
    private readonly clock: Clock,
  ) {}

  /**
   * Resolves a raw path segment. Invalid or reserved slugs, unknown slugs, paused links and
   * expired links all resolve to "not found", so visitors cannot tell them apart.
   */
  async execute(rawSlug: string): Promise<RedirectResolution> {
    const slug = Slug.parse(rawSlug);
    if (!slug) {
      return { found: false };
    }

    const link = await this.links.findBySlug(slug);
    const now = this.clock.now();
    if (!link?.canRedirectAt(now)) {
      return { found: false };
    }
    return { found: true, link, resolvedAt: now };
  }
}
