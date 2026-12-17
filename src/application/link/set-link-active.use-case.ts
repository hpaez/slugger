import type { Link } from '../../domain/link/link';
import type { LinkRepository } from '../../domain/link/link.repository';
import type { Clock } from '../ports/clock';
import { GetLinkUseCase } from './get-link.use-case';

/** Use case: pause a link (it answers 404) or resume it. */
export class SetLinkActiveUseCase {
  private readonly getLink: GetLinkUseCase;

  constructor(
    private readonly links: LinkRepository,
    private readonly clock: Clock,
  ) {
    this.getLink = new GetLinkUseCase(links);
  }

  /**
   * Pauses or resumes a link; its clicks are kept either way.
   *
   * @throws LinkNotFoundError when the link does not exist.
   */
  async execute(id: number, isActive: boolean): Promise<Link> {
    const link = await this.getLink.execute(id);
    const updated = link.withActive(isActive, this.clock.now());
    await this.links.update(updated);
    return updated;
  }
}
