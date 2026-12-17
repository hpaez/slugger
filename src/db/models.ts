/**
 * Row shapes of the D1 tables, mirroring `migrations/`.
 * Timestamps are Unix epoch milliseconds; SQLite booleans are 0 or 1.
 */

export type SqlBoolean = 0 | 1;

export interface Link {
  id: number;
  slug: string;
  destination_url: string;
  title: string | null;
  is_active: SqlBoolean;
  expires_at: number | null;
  created_at: number;
  updated_at: number;
}

export type ReferrerType = "direct" | "social" | "search" | "email" | "other";

export type DeviceType = "desktop" | "mobile" | "tablet" | "tv" | "console" | "wearable" | "other";

export interface Click {
  id: number;
  link_id: number;
  clicked_at: number;

  ip_address: string | null;
  visitor_id: string | null;
  is_bot: SqlBoolean;

  country: string | null;
  region: string | null;
  region_code: string | null;
  city: string | null;
  postal_code: string | null;
  continent: string | null;
  latitude: number | null;
  longitude: number | null;
  timezone: string | null;
  is_eu_country: SqlBoolean | null;

  asn: number | null;
  as_organization: string | null;
  colo: string | null;
  http_protocol: string | null;
  tls_version: string | null;

  referrer: string | null;
  referrer_host: string | null;
  referrer_type: ReferrerType | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_term: string | null;
  utm_content: string | null;
  query_string: string | null;

  user_agent: string | null;
  browser_name: string | null;
  browser_version: string | null;
  engine_name: string | null;
  os_name: string | null;
  os_version: string | null;
  device_type: DeviceType | null;
  device_vendor: string | null;
  device_model: string | null;
  in_app_browser: string | null;
  accept_language: string | null;
  language: string | null;

  do_not_track: SqlBoolean | null;
  global_privacy_control: SqlBoolean | null;
}

/** A click as captured by the Worker, before the database assigns its id. */
export type NewClick = Omit<Click, "id">;
