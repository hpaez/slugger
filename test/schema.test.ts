import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, expect, it } from "vitest";

const migrationsDir = join(import.meta.dirname, "..", "migrations");

/** Applies every migration, in order, to a fresh in-memory SQLite database (D1 is SQLite). */
function migratedDatabase(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON;");
  for (const file of readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    db.exec(readFileSync(join(migrationsDir, file), "utf8"));
  }
  return db;
}

function insertLink(db: DatabaseSync, slug: string): number {
  const now = Date.now();
  const result = db
    .prepare(
      "INSERT INTO links (slug, destination_url, created_at, updated_at) VALUES (?, ?, ?, ?)",
    )
    .run(slug, "https://example.com", now, now);
  return Number(result.lastInsertRowid);
}

describe("database schema", () => {
  let db: DatabaseSync;

  beforeEach(() => {
    db = migratedDatabase();
  });

  it("treats slugs as unique regardless of case", () => {
    insertLink(db, "Launch");
    expect(() => insertLink(db, "launch")).toThrow(/UNIQUE/);
  });

  it("stores a click with its full metadata", () => {
    const linkId = insertLink(db, "promo");
    db.prepare(
      `INSERT INTO clicks (link_id, clicked_at, ip_address, country, city, browser_name, browser_version, referrer_type)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(linkId, Date.now(), "203.0.113.7", "CL", "Santiago", "Chrome", "131.0", "social");

    const click = db.prepare("SELECT * FROM clicks WHERE link_id = ?").get(linkId);
    expect(click).toMatchObject({
      ip_address: "203.0.113.7",
      country: "CL",
      city: "Santiago",
      browser_name: "Chrome",
      is_bot: 0,
    });
  });

  it("deletes a link's clicks along with the link", () => {
    const linkId = insertLink(db, "temp");
    db.prepare("INSERT INTO clicks (link_id, clicked_at) VALUES (?, ?)").run(linkId, Date.now());
    db.prepare("DELETE FROM links WHERE id = ?").run(linkId);
    expect(db.prepare("SELECT COUNT(*) AS n FROM clicks").get()).toEqual({ n: 0 });
  });

  it("rejects values outside boolean columns", () => {
    expect(() =>
      db
        .prepare(
          "INSERT INTO links (slug, destination_url, is_active, created_at, updated_at) VALUES ('x', 'https://e.com', 2, 0, 0)",
        )
        .run(),
    ).toThrow(/CHECK/);
  });
});
