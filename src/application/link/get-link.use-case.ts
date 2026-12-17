import type { Link } from '../../domain/link/link';
import type { LinkRepository } from '../../domain/link/link.repository';
import { LinkNotFoundError } from '../../domain/shared/errors';

/** Use case: load one link for the admin panel. */
export class GetLinkUseCase {
  constructor(private readonly links: LinkRepository) {}

  /**
   * Finds a link by identifier.
   *
   * @throws LinkNotFoundError when there is none.
   */
  async execute(id: number): Promise<Link> {
    const link = await this.links.findById(id);
    if (!link) {
      throw new LinkNotFoundError(`No link with id ${id.toString()}`);
    }
    return link;
  }
}
