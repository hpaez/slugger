import type { NewClick } from '../db/models';

/** Every column written for a click, in a fixed order (never derived from input). */
const CLICK_COLUMNS = [
  'link_id',
  'clicked_at',
  'ip_address',
  'visitor_id',
  'is_bot',
  'country',
  'region',
  'region_code',
  'city',
  'postal_code',
  'continent',
  'latitude',
  'longitude',
  'timezone',
  'is_eu_country',
  'asn',
  'as_organization',
  'colo',
  'http_protocol',
  'tls_version',
  'referrer',
  'referrer_host',
  'referrer_type',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'query_string',
  'user_agent',
  'browser_name',
  'browser_version',
  'engine_name',
  'os_name',
  'os_version',
  'device_type',
  'device_vendor',
  'device_model',
  'in_app_browser',
  'accept_language',
  'language',
  'do_not_track',
  'global_privacy_control',
] as const satisfies readonly (keyof NewClick)[];

const INSERT_CLICK_SQL = `INSERT INTO clicks (${CLICK_COLUMNS.join(', ')})
  VALUES (${CLICK_COLUMNS.map(() => '?').join(', ')})`;

/**
 * Stores a click.
 *
 * @param db - D1 database.
 * @param click - Click to insert.
 */
export async function insertClick(
  db: D1Database,
  click: NewClick,
): Promise<void> {
  await db
    .prepare(INSERT_CLICK_SQL)
    .bind(...CLICK_COLUMNS.map(column => click[column]))
    .run();
}
