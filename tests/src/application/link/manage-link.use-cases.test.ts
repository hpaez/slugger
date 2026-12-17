import { describe, expect, it } from 'vitest';
import { DeleteLinkUseCase } from '../../../../src/application/link/delete-link.use-case';
import { LinkValidationError } from '../../../../src/application/link/errors/link-validation.error';
import { GetLinkUseCase } from '../../../../src/application/link/get-link.use-case';
import { SetLinkActiveUseCase } from '../../../../src/application/link/set-link-active.use-case';
import { UpdateLinkUseCase } from '../../../../src/application/link/update-link.use-case';
import { LinkNotFoundError } from '../../../../src/domain/shared/errors';
import {
  buildLink,
  FixedClock,
  InMemoryLinkRepository,
} from '../../../support/fakes';

const NOW = 1_000_000;

/**
 * Every link use case except create, over one in-memory repository holding link 1.
 *
 * @returns The use cases and the repository.
 */
function setup() {
  const repository = new InMemoryLinkRepository([
    buildLink({ id: 1, slug: 'promo', expiresAt: 10 }),
  ]);
  const clock = new FixedClock(NOW);
  return {
    repository,
    get: new GetLinkUseCase(repository),
    update: new UpdateLinkUseCase(repository, clock),
    setActive: new SetLinkActiveUseCase(repository, clock),
    remove: new DeleteLinkUseCase(repository),
  };
}

describe('link use cases', () => {
  it('[ERROR] report a missing link', async () => {
    const { get, update, setActive, remove } = setup();

    await expect(get.execute(9)).rejects.toThrow(LinkNotFoundError);
    await expect(
      update.execute(9, { destinationUrl: 'https://example.com' }),
    ).rejects.toThrow(LinkNotFoundError);
    await expect(setActive.execute(9, false)).rejects.toThrow(
      LinkNotFoundError,
    );
    await expect(remove.execute(9)).rejects.toThrow(LinkNotFoundError);
  });

  it('[ERROR] update reports every invalid field and stores nothing', async () => {
    const { update, repository } = setup();

    const error: unknown = await update
      .execute(1, {
        destinationUrl: 'ftp://example.com',
        title: 'x'.repeat(500),
        expiresAt: NOW - 1,
      })
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(LinkValidationError);
    expect((error as LinkValidationError).fields).toEqual({
      destinationUrl: 'invalid-destination-url',
      title: 'invalid-title',
      expiresAt: 'invalid-expiry',
    });
    expect(repository.links[0]?.destinationUrl.value).toBe(
      'https://example.com/landing',
    );
  });

  it('[SUCCESS] get returns the link', async () => {
    expect((await setup().get.execute(1)).slug.value).toBe('promo');
  });

  it('[SUCCESS] update stores new details and keeps a past expiry it already had', async () => {
    const { update, repository } = setup();

    const link = await update.execute(1, {
      destinationUrl: 'https://example.com/new',
      title: 'New',
      expiresAt: 10,
    });

    expect(link).toMatchObject({ title: 'New', expiresAt: 10, updatedAt: NOW });
    expect(repository.links[0]?.destinationUrl.value).toBe(
      'https://example.com/new',
    );
  });

  it('[SUCCESS] set active pauses and resumes', async () => {
    const { setActive, repository } = setup();

    await setActive.execute(1, false);
    expect(repository.links[0]?.isActive).toBe(false);

    await setActive.execute(1, true);
    expect(repository.links[0]?.isActive).toBe(true);
  });

  it('[SUCCESS] delete removes the link', async () => {
    const { remove, repository } = setup();

    await remove.execute(1);

    expect(repository.links).toEqual([]);
  });
});
