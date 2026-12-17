import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { migratedDatabase } from '../support/d1';

const SEED = readFileSync(
  join(import.meta.dirname, '..', '..', 'seeds', 'development.sql'),
  'utf8',
);

describe('development seed', () => {
  it('[ERROR] can run twice without duplicating data', () => {
    const db = migratedDatabase();

    db.exec(SEED);
    db.exec(SEED);

    expect(db.prepare('SELECT COUNT(*) AS n FROM links').get()).toEqual({
      n: 6,
    });
    expect(db.prepare('SELECT COUNT(*) AS n FROM clicks').get()).toEqual({
      n: 979,
    });
  });

  it('[SUCCESS] covers every status and never clicks in the future', () => {
    const db = migratedDatabase();
    db.exec(SEED);
    const now = Date.now();

    const statuses = db
      .prepare(
        `SELECT slug FROM links
          WHERE is_active = 0 OR (expires_at IS NOT NULL AND expires_at <= ?)`,
      )
      .all(now)
      .map(row => row.slug);
    const future = db
      .prepare('SELECT COUNT(*) AS n FROM clicks WHERE clicked_at > ?')
      .get(now);

    expect(statuses).toEqual(['black-friday', 'old-promo']);
    expect(future).toEqual({ n: 0 });
  });
});
