import type { Link } from '../../domain/link/link';
import type { LinkRepository } from '../../domain/link/link.repository';
import type { Clock } from '../ports/clock';
import { GetLinkUseCase } from './get-link.use-case';
import { readDetails } from './link-fields';
import type { UpdateLinkInput } from './types/manage-link.types';

/** Use case: change a link's destination, title or expiry. */
export class UpdateLinkUseCase {
  private readonly getLink: GetLinkUseCase;

  constructor(
    private readonly links: LinkRepository,
    private readonly clock: Clock,
  ) {
    this.getLink = new GetLinkUseCase(links);
  }

  /**
   * Validates every field, then stores the change.
   *
   * @throws LinkNotFoundError when the link does not exist.
   * @throws LinkValidationError with each failing field.
   */
  async execute(id: number, input: UpdateLinkInput): Promise<Link> {
    const link = await this.getLink.execute(id);
    const now = this.clock.now();
    const details = readDetails(input, {}, now, link.expiresAt);
    const updated = link.edit(details, now);
    await this.links.update(updated);
    return updated;
  }
}
