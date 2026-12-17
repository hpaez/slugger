/** SQLite has no boolean type: 0 is false and 1 is true. */
export type SqlBoolean = 0 | 1;

/** A row of the `links` table, as D1 returns it. */
export interface LinkRow {
  /** Primary key. */
  id: number;
  /** Path after the domain; unique regardless of case. */
  slug: string;
  /** Destination URL. */
  destination_url: string;
  /** Optional label. */
  title: string | null;
  /** 1 while active, 0 when paused. */
  is_active: SqlBoolean;
  /** Optional expiry, epoch milliseconds. */
  expires_at: number | null;
  /** Creation time, epoch milliseconds. */
  created_at: number;
  /** Last update time, epoch milliseconds. */
  updated_at: number;
}

/** A `links` row with the click counts the admin list adds to it. */
export interface LinkSummaryRow extends LinkRow {
  /** Clicks by people since creation. */
  total_clicks: number;
  /** Clicks by people in the recent window. */
  recent_clicks: number;
}

/** Counts per range: `clicks_N` and `visitors_N` for the range at index N. */
export type RangeCountsRow = Record<string, number>;
