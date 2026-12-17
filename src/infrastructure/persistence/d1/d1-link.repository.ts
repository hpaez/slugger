import { DestinationUrl } from '../../../domain/link/destination-url';
import { Link } from '../../../domain/link/link';
import type { LinkRepository } from '../../../domain/link/link.repository';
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
}
