import type { LinkRepository } from '../../domain/link/link.repository';
import { LinkNotFoundError } from '../../domain/shared/errors';

/** Use case: delete a link and every click it received. */
export class DeleteLinkUseCase {
  constructor(private readonly links: LinkRepository) {}

  /**
   * Deletes the link; this cannot be undone.
   *
   * @throws LinkNotFoundError when the link does not exist.
   */
  async execute(id: number): Promise<void> {
    if (!(await this.links.delete(id))) {
      throw new LinkNotFoundError(`No link with id ${id.toString()}`);
    }
  }
}
