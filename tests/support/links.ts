import type { DatabaseSync } from 'node:sqlite';

/** Values for a row of the `links` table; anything left out gets a default. */
export interface LinkSeed {
  /** Path after the domain. */
  slug: string;
  /** Destination URL. */
  destination?: string;
  /** Label. */
  title?: string;
  /** 1 while active. */
  isActive?: 0 | 1;
  /** Expiry, epoch milliseconds. */
  expiresAt?: number;
  /** Creation time, epoch milliseconds. */
  createdAt?: number;
}

/**
 * Inserts a link straight into SQLite.
 *
 * @param db - Migrated database.
 * @param seed - Row values.
 * @returns The new link's ID.
 */
export function insertLink(db: DatabaseSync, seed: LinkSeed): number {
  const result = db
    .prepare(
      `INSERT INTO links (slug, destination_url, title, is_active, expires_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      seed.slug,
      seed.destination ?? `https://example.com/${seed.slug}`,
      seed.title ?? null,
      seed.isActive ?? 1,
      seed.expiresAt ?? null,
      seed.createdAt ?? 0,
      seed.createdAt ?? 0,
    );
  return Number(result.lastInsertRowid);
}

/**
 * Inserts clicks for a link at the given times.
 *
 * @param db - Migrated database.
 * @param linkId - Link that was clicked.
 * @param times - Click times, epoch milliseconds.
 * @param isBot - Whether the clicks come from a bot.
 */
export function insertClicks(
  db: DatabaseSync,
  linkId: number,
  times: readonly number[],
  isBot: 0 | 1 = 0,
): void {
  const insert = db.prepare(
    'INSERT INTO clicks (link_id, clicked_at, is_bot) VALUES (?, ?, ?)',
  );
  for (const time of times) {
    insert.run(linkId, time, isBot);
  }
}

/** A click to insert, with the visitor that made it. */
export interface VisitSeed {
  /** Click time, epoch milliseconds. */
  at: number;
  /** Anonymous visitor hash; none when left out. */
  visitor?: string;
  /** Whether the click comes from a bot. */
  isBot?: boolean;
}

/**
 * Inserts clicks with their visitors, for unique-visitor counts.
 *
 * @param db - Migrated database.
 * @param linkId - Link that was clicked.
 * @param visits - The clicks.
 */
export function insertVisits(
  db: DatabaseSync,
  linkId: number,
  visits: readonly VisitSeed[],
): void {
  const insert = db.prepare(
    'INSERT INTO clicks (link_id, clicked_at, visitor_id, is_bot) VALUES (?, ?, ?, ?)',
  );
  for (const visit of visits) {
    insert.run(linkId, visit.at, visit.visitor ?? null, visit.isBot ? 1 : 0);
  }
}
