/**
 * Row shapes of the D1 tables, mirroring `migrations/`.
 * Timestamps are Unix epoch milliseconds; SQLite booleans are 0 or 1.
 */

/** SQLite has no boolean type: 0 is false and 1 is true. */
export type SqlBoolean = 0 | 1;

/** A short link. */
export interface Link {
  /** Primary key. */
  id: number;
  /** Path after the domain, unique regardless of case (e.g. "launch"). */
  slug: string;
  /** http(s) URL the slug redirects to. */
  destination_url: string;
  /** Optional label shown in the admin panel. */
  title: string | null;
  /** 1 while the link redirects; 0 when paused. */
  is_active: SqlBoolean;
  /** Optional expiry; after it the link stops redirecting. */
  expires_at: number | null;
  /** Creation time. */
  created_at: number;
  /** Last update time. */
  updated_at: number;
}

/** Where a click came from, derived from the Referer header. */
export type ReferrerType = 'direct' | 'social' | 'search' | 'email' | 'other';

/** Kind of device, derived from the user agent. */
export type DeviceType =
  'desktop' | 'mobile' | 'tablet' | 'tv' | 'console' | 'wearable' | 'other';

/** A recorded click with all the metadata captured from the request. */
export interface Click {
  /** Primary key. */
  id: number;
  /** Link that was clicked. */
  link_id: number;
  /** Click time. */
  clicked_at: number;

  /** Raw client IP address (CF-Connecting-IP). */
  ip_address: string | null;
  /** Salted hash of IP and user agent, used to count unique visitors. */
  visitor_id: string | null;
  /** 1 for crawlers and link-preview fetchers, excluded from analytics. */
  is_bot: SqlBoolean;

  /** ISO 3166-1 alpha-2 country code. */
  country: string | null;
  /** Region or state name. */
  region: string | null;
  /** Region or state code. */
  region_code: string | null;
  /** City name. */
  city: string | null;
  /** Postal code. */
  postal_code: string | null;
  /** Two-letter continent code. */
  continent: string | null;
  /** Approximate latitude. */
  latitude: number | null;
  /** Approximate longitude. */
  longitude: number | null;
  /** IANA time zone, e.g. "America/Santiago". */
  timezone: string | null;
  /** 1 when the country is in the European Union. */
  is_eu_country: SqlBoolean | null;

  /** Autonomous system number of the network. */
  asn: number | null;
  /** Network owner, usually the ISP. */
  as_organization: string | null;
  /** Cloudflare data center that served the request. */
  colo: string | null;
  /** HTTP version, e.g. "HTTP/2". */
  http_protocol: string | null;
  /** TLS version, e.g. "TLSv1.3". */
  tls_version: string | null;

  /** Raw Referer header. */
  referrer: string | null;
  /** Referrer host without "www.". */
  referrer_host: string | null;
  /** Coarse traffic source. */
  referrer_type: ReferrerType | null;
  /** utm_source query parameter. */
  utm_source: string | null;
  /** utm_medium query parameter. */
  utm_medium: string | null;
  /** utm_campaign query parameter. */
  utm_campaign: string | null;
  /** utm_term query parameter. */
  utm_term: string | null;
  /** utm_content query parameter. */
  utm_content: string | null;
  /** Full query string of the short link request, without "?". */
  query_string: string | null;

  /** Raw User-Agent header. */
  user_agent: string | null;
  /** Browser name, e.g. "Chrome". */
  browser_name: string | null;
  /** Browser version. */
  browser_version: string | null;
  /** Rendering engine, e.g. "Blink". */
  engine_name: string | null;
  /** Operating system name. */
  os_name: string | null;
  /** Operating system version. */
  os_version: string | null;
  /** Kind of device. */
  device_type: DeviceType | null;
  /** Device maker, e.g. "Apple". */
  device_vendor: string | null;
  /** Device model, e.g. "iPhone". */
  device_model: string | null;
  /** App whose embedded browser opened the link, e.g. "Instagram". */
  in_app_browser: string | null;
  /** Raw Accept-Language header. */
  accept_language: string | null;
  /** Preferred language tag, e.g. "es-CL". */
  language: string | null;

  /** Do Not Track header (DNT). */
  do_not_track: SqlBoolean | null;
  /** Global Privacy Control header (Sec-GPC). */
  global_privacy_control: SqlBoolean | null;
}

/** A click as captured by the Worker, before the database assigns its id. */
export type NewClick = Omit<Click, 'id'>;
