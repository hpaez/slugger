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

/** Human clicks of one link in one day of the list's daily series. */
export interface DailyClicksRow {
  /** The link. */
  link_id: number;
  /** Days since the start of the series. */
  day: number;
  /** Clicks that day. */
  clicks: number;
}

/** Counts per range: `clicks_N` and `visitors_N` for the range at index N. */
export type RangeCountsRow = Record<string, number>;

/** A row of the `clicks` table, as D1 returns it; see the migration for each column. */
export interface ClickRow {
  /** Primary key. */
  id: number;
  /** Clicked link. */
  link_id: number;
  /** Click time, epoch milliseconds. */
  clicked_at: number;
  /** Raw client IP. */
  ip_address: string | null;
  /** Anonymous visitor hash. */
  visitor_id: string | null;
  /** 1 for bots. */
  is_bot: SqlBoolean;
  /** ISO country code. */
  country: string | null;
  /** Region name. */
  region: string | null;
  /** Region code. */
  region_code: string | null;
  /** City. */
  city: string | null;
  /** Postal code. */
  postal_code: string | null;
  /** Continent code. */
  continent: string | null;
  /** Latitude. */
  latitude: number | null;
  /** Longitude. */
  longitude: number | null;
  /** IANA time zone. */
  timezone: string | null;
  /** 1 inside the EU. */
  is_eu_country: SqlBoolean | null;
  /** Autonomous system number. */
  asn: number | null;
  /** Network owner. */
  as_organization: string | null;
  /** Edge data center. */
  colo: string | null;
  /** HTTP version. */
  http_protocol: string | null;
  /** TLS version. */
  tls_version: string | null;
  /** Raw Referer. */
  referrer: string | null;
  /** Referrer host. */
  referrer_host: string | null;
  /** Coarse traffic source. */
  referrer_type: string | null;
  /** utm_source. */
  utm_source: string | null;
  /** utm_medium. */
  utm_medium: string | null;
  /** utm_campaign. */
  utm_campaign: string | null;
  /** utm_term. */
  utm_term: string | null;
  /** utm_content. */
  utm_content: string | null;
  /** Query string. */
  query_string: string | null;
  /** Raw User-Agent. */
  user_agent: string | null;
  /** Browser name. */
  browser_name: string | null;
  /** Browser version. */
  browser_version: string | null;
  /** Rendering engine. */
  engine_name: string | null;
  /** Operating system. */
  os_name: string | null;
  /** Operating system version. */
  os_version: string | null;
  /** Kind of device. */
  device_type: string | null;
  /** Device maker. */
  device_vendor: string | null;
  /** Device model. */
  device_model: string | null;
  /** In-app browser. */
  in_app_browser: string | null;
  /** Raw Accept-Language. */
  accept_language: string | null;
  /** Preferred language. */
  language: string | null;
  /** Do Not Track. */
  do_not_track: SqlBoolean | null;
  /** Global Privacy Control. */
  global_privacy_control: SqlBoolean | null;
}

/** One value of a breakdown with its counts. */
export interface BreakdownRow {
  /** Which dimension the row belongs to. */
  dimension: string;
  /** The value; NULL when unknown. */
  value: string | null;
  /** Human clicks. */
  clicks: number;
  /** Distinct visitors. */
  visitors: number;
}

/** Clicks in one hour. */
export interface IntervalRow {
  /** Intervals since the epoch. */
  slot: number;
  /** Human clicks. */
  clicks: number;
}
