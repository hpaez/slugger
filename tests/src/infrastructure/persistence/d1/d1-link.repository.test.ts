import type { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import { Slug } from '../../../../../src/domain/link/slug';
import { D1LinkRepository } from '../../../../../src/infrastructure/persistence/d1/d1-link.repository';
import { createTestD1, migratedDatabase } from '../../../../support/d1';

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
});
