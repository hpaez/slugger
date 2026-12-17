import { DestinationUrl } from '../../../domain/link/destination-url';
import { Link } from '../../../domain/link/link';
import type { LinkRepository } from '../../../domain/link/link.repository';
import { SlugTakenError } from '../../../domain/shared/errors';
import type { LinkDraft } from '../../../domain/link/types/link.types';
import { toSqlBoolean } from './sql-boolean';
import { Slug } from '../../../domain/link/slug';
import type { LinkRow } from './types/d1-rows.types';

/**
 * Maps a stored row to the domain entity (Data Mapper).
 *
 * @param row - Row of the `links` table.
 * @returns The link.
 */
export function toLink(row: LinkRow): Link {
  return Link.fromProps({
    id: row.id,
    slug: Slug.create(row.slug),
    destinationUrl: DestinationUrl.create(row.destination_url),
    title: row.title ?? undefined,
    isActive: row.is_active === 1,
    expiresAt: row.expires_at ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
}

/** SQLite's message when a UNIQUE constraint rejects a row. */
const UNIQUE_SLUG_VIOLATION = 'UNIQUE constraint failed: links.slug';

/** Adapter: links stored in Cloudflare D1. */
export class D1LinkRepository implements LinkRepository {
  constructor(private readonly db: D1Database) {}

  async findBySlug(slug: Slug): Promise<Link | undefined> {
    const row = await this.db
      .prepare('SELECT * FROM links WHERE slug = ?')
      .bind(slug.value)
      .first<LinkRow>();
    return row ? toLink(row) : undefined;
  }

  async findById(id: number): Promise<Link | undefined> {
    const row = await this.db
      .prepare('SELECT * FROM links WHERE id = ?')
      .bind(id)
      .first<LinkRow>();
    return row ? toLink(row) : undefined;
  }

  async create(draft: LinkDraft): Promise<Link> {
    try {
      const row = await this.db
        .prepare(
          `INSERT INTO links (slug, destination_url, title, is_active, expires_at, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           RETURNING *`,
        )
        .bind(
          draft.slug.value,
          draft.destinationUrl.value,
          draft.title ?? null,
          toSqlBoolean(draft.isActive),
          draft.expiresAt ?? null,
          draft.createdAt,
          draft.updatedAt,
        )
        .first<LinkRow>();
      if (!row) {
        throw new Error('INSERT ... RETURNING returned no row');
      }
      return toLink(row);
    } catch (error) {
      if (
        error instanceof Error &&
        error.message.includes(UNIQUE_SLUG_VIOLATION)
      ) {
        throw new SlugTakenError(`"${draft.slug.value}" is already in use`);
      }
      throw error;
    }
  }

  async update(link: Link): Promise<void> {
    await this.db
      .prepare(
        `UPDATE links
            SET destination_url = ?, title = ?, is_active = ?, expires_at = ?, updated_at = ?
          WHERE id = ?`,
      )
      .bind(
        link.destinationUrl.value,
        link.title ?? null,
        toSqlBoolean(link.isActive),
        link.expiresAt ?? null,
        link.updatedAt,
        link.id,
      )
      .run();
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db
      .prepare('DELETE FROM links WHERE id = ?')
      .bind(id)
      .run();
    return result.meta.changes > 0;
  }
}
