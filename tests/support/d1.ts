import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

const migrationsDir = join(import.meta.dirname, '..', '..', 'migrations');

/** A fresh in-memory SQLite database with every migration applied (D1 is SQLite). */
export function migratedDatabase(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  for (const file of readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .sort()) {
    db.exec(readFileSync(join(migrationsDir, file), 'utf8'));
  }
  return db;
}

/**
 * The subset of the D1 API the Worker uses, backed by node:sqlite, so route tests run
 * real SQL without Wrangler.
 */
export function createTestD1(
  db: DatabaseSync = migratedDatabase(),
): D1Database {
  const prepare = (sql: string) => {
    let params: SQLInputValue[] = [];
    const statement = {
      bind(...values: unknown[]) {
        if (values.includes(undefined)) {
          // Real D1 rejects undefined; mirror that so adapters must convert to null.
          throw new Error('D1_TYPE_ERROR: Type undefined is not supported');
        }
        params = values as SQLInputValue[];
        return statement;
      },
      first<T>() {
        return Promise.resolve(
          (db.prepare(sql).get(...params) as T | undefined) ?? null,
        );
      },
      all<T>() {
        return Promise.resolve({
          results: db.prepare(sql).all(...params) as T[],
          success: true,
          meta: {},
        });
      },
      run() {
        const result = db.prepare(sql).run(...params);
        return Promise.resolve({
          success: true,
          results: [],
          meta: { changes: Number(result.changes) },
        });
      },
    };
    return statement;
  };
  return { prepare } as unknown as D1Database;
}
