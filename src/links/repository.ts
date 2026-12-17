import type { Link } from "../db/models";

/**
 * The link a slug should redirect to right now: it must exist, be active and not be
 * expired. Slugs match case-insensitively (the column uses COLLATE NOCASE).
 */
export async function findRedirectTarget(
  db: D1Database,
  slug: string,
  now: number,
): Promise<Link | null> {
  return db
    .prepare(
      `SELECT * FROM links
       WHERE slug = ? AND is_active = 1 AND (expires_at IS NULL OR expires_at > ?)`,
    )
    .bind(slug, now)
    .first<Link>();
}
