/** Where a click came from, derived from the Referer header. */
export type ReferrerType = 'direct' | 'social' | 'search' | 'email' | 'other';

/** Kind of device, derived from the user agent. */
export type DeviceType =
  'desktop' | 'mobile' | 'tablet' | 'tv' | 'console' | 'wearable' | 'other';

/** Approximate location of the visitor, as reported by the edge network. */
export interface GeoLocation {
  /** ISO 3166-1 alpha-2 country code. */
  country?: string;
  /** Region or state name. */
  region?: string;
  /** Region or state code. */
  regionCode?: string;
  /** City name. */
  city?: string;
  /** Postal code. */
  postalCode?: string;
  /** Two-letter continent code. */
  continent?: string;
  /** Approximate latitude. */
  latitude?: number;
  /** Approximate longitude. */
  longitude?: number;
  /** IANA time zone, e.g. "America/Santiago". */
  timezone?: string;
  /** Whether the country is in the European Union; undefined when unknown. */
  isEuCountry?: boolean;
}

/** Network the visitor connected from. */
export interface NetworkInfo {
  /** Autonomous system number. */
  asn?: number;
  /** Network owner, usually the ISP. */
  asOrganization?: string;
  /** Edge data center that served the request. */
  colo?: string;
  /** HTTP version, e.g. "HTTP/2". */
  httpProtocol?: string;
  /** TLS version, e.g. "TLSv1.3". */
  tlsVersion?: string;
}

/** Where the visitor came from. */
export interface TrafficSource {
  /** Raw Referer header. */
  referrer?: string;
  /** Referrer host without "www.". */
  referrerHost?: string;
  /** Coarse traffic source. */
  referrerType: ReferrerType;
  /** utm_source query parameter. */
  utmSource?: string;
  /** utm_medium query parameter. */
  utmMedium?: string;
  /** utm_campaign query parameter. */
  utmCampaign?: string;
  /** utm_term query parameter. */
  utmTerm?: string;
  /** utm_content query parameter. */
  utmContent?: string;
  /** Full query string of the short link request, without "?". */
  queryString?: string;
}

/** Browser, operating system and device details. */
export interface ClientInfo {
  /** Raw User-Agent header. */
  userAgent?: string;
  /** Browser name, e.g. "Chrome". */
  browserName?: string;
  /** Browser version. */
  browserVersion?: string;
  /** Rendering engine, e.g. "Blink". */
  engineName?: string;
  /** Operating system name. */
  osName?: string;
  /** Operating system version. */
  osVersion?: string;
  /** Kind of device. */
  deviceType?: DeviceType;
  /** Device maker, e.g. "Apple". */
  deviceVendor?: string;
  /** Device model, e.g. "iPhone". */
  deviceModel?: string;
  /** App whose embedded browser opened the link, e.g. "Instagram". */
  inAppBrowser?: string;
  /** Raw Accept-Language header. */
  acceptLanguage?: string;
  /** Preferred language tag, e.g. "es-CL". */
  language?: string;
}

/** Privacy preferences the browser announced. */
export interface PrivacySignals {
  /** Do Not Track (DNT); undefined when not sent. */
  doNotTrack?: boolean;
  /** Global Privacy Control (Sec-GPC); undefined when not sent. */
  globalPrivacyControl?: boolean;
}

/** One visit to a short link, with all the metadata captured from the request. */
export interface Click {
  /** Link that was clicked. */
  linkId: number;
  /** Click time, Unix epoch milliseconds (UTC). */
  clickedAt: number;
  /** Raw client IP address. */
  ipAddress?: string;
  /** Stable anonymous identifier used to count unique visitors. */
  visitorId?: string;
  /** Crawlers and link-preview fetchers, excluded from analytics. */
  isBot: boolean;
  /** Approximate location. */
  geo: GeoLocation;
  /** Network details. */
  network: NetworkInfo;
  /** Where the visit came from. */
  source: TrafficSource;
  /** Browser and device. */
  client: ClientInfo;
  /** Privacy signals. */
  privacy: PrivacySignals;
}
