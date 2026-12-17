import { describe, expect, it } from 'vitest';
import {
  CreateLinkUseCase,
  GENERATED_SLUG_ATTEMPTS,
} from '../../../../src/application/link/create-link.use-case';
import { LinkValidationError } from '../../../../src/application/link/errors/link-validation.error';
import type { CreateLinkInput } from '../../../../src/application/link/types/manage-link.types';
import type { LinkRepository } from '../../../../src/domain/link/link.repository';
import { SlugTakenError } from '../../../../src/domain/shared/errors';
import {
  buildLink,
  FixedClock,
  InMemoryLinkRepository,
  SequenceSlugGenerator,
} from '../../../support/fakes';

const NOW = 1_000_000;

/**
 * A use case over an in-memory repository.
 *
 * @param options - Existing links and generated slugs.
 * @param options.repository - Repository to use instead of the in-memory one.
 * @param options.generated - Slugs the generator returns, in order.
 * @returns The use case and its repository.
 */
function setup(
  options: { repository?: LinkRepository; generated?: string[] } = {},
) {
  const repository =
    options.repository ??
    new InMemoryLinkRepository([buildLink({ id: 1, slug: 'taken' })]);
  const useCase = new CreateLinkUseCase(
    repository,
    new SequenceSlugGenerator(options.generated ?? ['random1']),
    new FixedClock(NOW),
  );
  return { useCase, repository };
}

/**
 * Runs the use case and returns the validation error it throws.
 *
 * @param input - Form input.
 * @returns The field errors.
 */
async function fieldErrors(input: CreateLinkInput) {
  const error: unknown = await setup()
    .useCase.execute(input)
    .catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(LinkValidationError);
  return (error as LinkValidationError).fields;
}

describe('CreateLinkUseCase', () => {
  it('[ERROR] reports every invalid field at once', async () => {
    expect(
      await fieldErrors({
        slug: 'admin',
        destinationUrl: 'javascript:alert(1)',
        title: 'x'.repeat(500),
        expiresAt: NOW - 1,
      }),
    ).toEqual({
      slug: 'invalid-slug',
      destinationUrl: 'invalid-destination-url',
      title: 'invalid-title',
      expiresAt: 'invalid-expiry',
    });
  });

  it('[ERROR] reports a slug already in use, ignoring case', async () => {
    expect(
      await fieldErrors({
        slug: 'TAKEN',
        destinationUrl: 'https://example.com',
      }),
    ).toEqual({ slug: 'slug-taken' });
  });

  it('[ERROR] reports an expiry that could not be read', async () => {
    expect(
      await fieldErrors({
        destinationUrl: 'https://example.com',
        expiresAt: Number.NaN,
      }),
    ).toEqual({ expiresAt: 'invalid-expiry' });
  });

  it('[ERROR] gives up after several clashing random slugs', async () => {
    const { useCase } = setup({
      generated: ['taken'],
    });

    await expect(
      useCase.execute({ destinationUrl: 'https://example.com' }),
    ).rejects.toThrow(SlugTakenError);
    expect(GENERATED_SLUG_ATTEMPTS).toBe(5);
  });

  it.each([['custom'], [undefined]])(
    '[ERROR] lets storage failures surface (slug %j)',
    async slug => {
      const failing = new InMemoryLinkRepository();
      failing.create = () => Promise.reject(new Error('D1 is down'));

      await expect(
        setup({ repository: failing }).useCase.execute({
          slug,
          destinationUrl: 'https://example.com',
        }),
      ).rejects.toThrow('D1 is down');
    },
  );

  it('[SUCCESS] creates a link with the chosen slug and trimmed fields', async () => {
    const { useCase } = setup();

    const link = await useCase.execute({
      slug: ' launch ',
      destinationUrl: ' https://example.com/a ',
      title: ' Launch ',
      expiresAt: NOW + 1,
    });

    expect(link).toMatchObject({
      id: 2,
      title: 'Launch',
      isActive: true,
      expiresAt: NOW + 1,
      createdAt: NOW,
    });
    expect(link.slug.value).toBe('launch');
    expect(link.destinationUrl.value).toBe('https://example.com/a');
  });

  it.each([[undefined], [''], ['  ']])(
    '[SUCCESS] generates a slug when it is %j',
    async slug => {
      const link = await setup().useCase.execute({
        slug,
        destinationUrl: 'https://example.com',
      });

      expect(link.slug.value).toBe('random1');
    },
  );

  it('[SUCCESS] retries when a random slug is taken', async () => {
    const { useCase } = setup({ generated: ['taken', 'taken', 'fresh'] });

    const link = await useCase.execute({
      destinationUrl: 'https://example.com',
    });

    expect(link.slug.value).toBe('fresh');
  });
});
