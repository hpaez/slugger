import type { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import { DestinationUrl } from '../../../../../src/domain/link/destination-url';
import { Link } from '../../../../../src/domain/link/link';
import { Slug } from '../../../../../src/domain/link/slug';
import { SlugTakenError } from '../../../../../src/domain/shared/errors';
import { D1LinkRepository } from '../../../../../src/infrastructure/persistence/d1/d1-link.repository';
import { createTestD1, migratedDatabase } from '../../../../support/d1';
import { insertClicks } from '../../../../support/links';

describe('D1LinkRepository', () => {
  let sqlite: DatabaseSync;
  let repository: D1LinkRepository;

  beforeEach(() => {
    sqlite = migratedDatabase();
    repository = new D1LinkRepository(createTestD1(sqlite));
    sqlite
      .prepare(
        `INSERT INTO links (slug, destination_url, title, is_active, expires_at, created_at, updated_at)
         VALUES ('Promo', 'https://example.com/landing', 'Launch', 0, 99, 10, 20)`,
      )
      .run();
  });

  it('[ERROR] returns undefined for an unknown slug', async () => {
    expect(await repository.findBySlug(Slug.create('missing'))).toBeUndefined();
  });

  /**
   * Prepares a new link.
   *
   * @param slug - Its slug.
   * @returns The draft.
   */
  function draft(slug: string) {
    return Link.draft(
      Slug.create(slug),
      {
        destinationUrl: DestinationUrl.create('https://example.com/new'),
        title: 'New',
      },
      100,
    );
  }

  it('[ERROR] refuses a slug that is taken, ignoring case', async () => {
    await expect(repository.create(draft('PROMO'))).rejects.toThrow(
      SlugTakenError,
    );
  });

  it('[ERROR] lets other storage errors surface', async () => {
    sqlite.exec('DROP TABLE clicks; DROP TABLE links;');

    await expect(repository.create(draft('fresh'))).rejects.toThrow(
      /no such table/,
    );
  });

  it('[ERROR] reports a missing link by identifier', async () => {
    expect(await repository.findById(999)).toBeUndefined();
    expect(await repository.delete(999)).toBe(false);
  });

  it('[SUCCESS] finds a link ignoring case and maps every column', async () => {
    const link = await repository.findBySlug(Slug.create('promo'));

    expect(link).not.toBeUndefined();
    expect(link?.slug.value).toBe('Promo');
    expect(link?.destinationUrl.value).toBe('https://example.com/landing');
    expect(link).toMatchObject({
      title: 'Launch',
      isActive: false,
      expiresAt: 99,
      createdAt: 10,
      updatedAt: 20,
    });
  });

  it('[SUCCESS] creates a link and returns it with its identifier', async () => {
    const link = await repository.create(draft('fresh'));

    expect(link.id).toBe(2);
    expect(link).toMatchObject({
      title: 'New',
      isActive: true,
      expiresAt: undefined,
      createdAt: 100,
      updatedAt: 100,
    });
    expect((await repository.findById(2))?.slug.value).toBe('fresh');
  });

  it('[SUCCESS] stores every change of an existing link', async () => {
    const link = await repository.findById(1);
    if (!link) {
      throw new Error('The seeded link is missing');
    }
    const edited = link
      .edit(
        { destinationUrl: DestinationUrl.create('https://example.com/b') },
        500,
      )
      .withActive(true, 600);

    await repository.update(edited);

    expect(await repository.findById(1)).toMatchObject({
      title: undefined,
      isActive: true,
      expiresAt: undefined,
      updatedAt: 600,
    });
    expect((await repository.findById(1))?.destinationUrl.value).toBe(
      'https://example.com/b',
    );
  });

  it('[SUCCESS] deletes a link with its clicks', async () => {
    insertClicks(sqlite, 1, [1, 2, 3]);

    expect(await repository.delete(1)).toBe(true);
    expect(await repository.findById(1)).toBeUndefined();
    expect(sqlite.prepare('SELECT COUNT(*) AS n FROM clicks').get()).toEqual({
      n: 0,
    });
  });
});
