import { Link } from '../../domain/link/link';
import type { LinkRepository } from '../../domain/link/link.repository';
import { Slug } from '../../domain/link/slug';
import type { LinkDetails } from '../../domain/link/types/link.types';
import { SlugTakenError } from '../../domain/shared/errors';
import type { Clock } from '../ports/clock';
import type { SlugGenerator } from '../ports/slug-generator';
import { LinkValidationError } from './errors/link-validation.error';
import { collect, readDetails } from './link-fields';
import type {
  CreateLinkInput,
  LinkFieldErrors,
} from './types/manage-link.types';

/** Attempts at a random slug before giving up; a clash is already very unlikely. */
export const GENERATED_SLUG_ATTEMPTS = 5;

/** Use case: create a short link, with the admin's slug or a random one. */
export class CreateLinkUseCase {
  constructor(
    private readonly links: LinkRepository,
    private readonly slugs: SlugGenerator,
    private readonly clock: Clock,
  ) {}

  /**
   * Validates every field, then stores the link.
   *
   * @throws LinkValidationError with each failing field, including a slug already in use.
   */
  async execute(input: CreateLinkInput): Promise<Link> {
    const now = this.clock.now();
    const errors: LinkFieldErrors = {};
    const requested = input.slug?.trim();
    const slug = requested
      ? collect(errors, 'slug', () => Slug.create(requested))
      : undefined;
    const details = readDetails(input, errors, now);

    if (slug) {
      try {
        return await this.links.create(Link.draft(slug, details, now));
      } catch (error) {
        if (error instanceof SlugTakenError) {
          throw new LinkValidationError({ slug: error.code });
        }
        throw error;
      }
    }
    return this.createWithGeneratedSlug(details, now);
  }

  /** Retries with a fresh random slug while the generated one is taken. */
  private async createWithGeneratedSlug(
    details: LinkDetails,
    now: number,
  ): Promise<Link> {
    for (let attempt = 1; ; attempt++) {
      try {
        const slug = Slug.create(this.slugs.generate());
        // Attempts depend on the previous one failing, so they cannot run in parallel.
        // eslint-disable-next-line no-await-in-loop
        return await this.links.create(Link.draft(slug, details, now));
      } catch (error) {
        if (
          !(error instanceof SlugTakenError) ||
          attempt >= GENERATED_SLUG_ATTEMPTS
        ) {
          throw error;
        }
      }
    }
  }
}
