/** Where a click came from, derived from the Referer header. */
export type ReferrerType = 'direct' | 'social' | 'search' | 'email' | 'other';

/** Kind of device, derived from the user agent. */
export type DeviceType =
  'desktop' | 'mobile' | 'tablet' | 'tv' | 'console' | 'wearable' | 'other';

/** Approximate location of the visitor, as reported by the edge network. */
export interface GeoLocation {
  /** ISO 3166-1 alpha-2 country code. */
  country: string | null;
  /** Region or state name. */
  region: string | null;
  /** Region or state code. */
  regionCode: string | null;
  /** City name. */
  city: string | null;
  /** Postal code. */
  postalCode: string | null;
  /** Two-letter continent code. */
  continent: string | null;
  /** Approximate latitude. */
  latitude: number | null;
  /** Approximate longitude. */
  longitude: number | null;
  /** IANA time zone, e.g. "America/Santiago". */
  timezone: string | null;
  /** Whether the country is in the European Union; null when unknown. */
  isEuCountry: boolean | null;
}

/** Network the visitor connected from. */
export interface NetworkInfo {
  /** Autonomous system number. */
  asn: number | null;
  /** Network owner, usually the ISP. */
  asOrganization: string | null;
  /** Edge data center that served the request. */
  colo: string | null;
  /** HTTP version, e.g. "HTTP/2". */
  httpProtocol: string | null;
  /** TLS version, e.g. "TLSv1.3". */
  tlsVersion: string | null;
}

/** Where the visitor came from. */
export interface TrafficSource {
  /** Raw Referer header. */
  referrer: string | null;
  /** Referrer host without "www.". */
  referrerHost: string | null;
  /** Coarse traffic source. */
  referrerType: ReferrerType;
  /** utm_source query parameter. */
  utmSource: string | null;
  /** utm_medium query parameter. */
  utmMedium: string | null;
  /** utm_campaign query parameter. */
  utmCampaign: string | null;
  /** utm_term query parameter. */
  utmTerm: string | null;
  /** utm_content query parameter. */
  utmContent: string | null;
  /** Full query string of the short link request, without "?". */
  queryString: string | null;
}

/** Browser, operating system and device details. */
export interface ClientInfo {
  /** Raw User-Agent header. */
  userAgent: string | null;
  /** Browser name, e.g. "Chrome". */
  browserName: string | null;
  /** Browser version. */
  browserVersion: string | null;
  /** Rendering engine, e.g. "Blink". */
  engineName: string | null;
  /** Operating system name. */
  osName: string | null;
  /** Operating system version. */
  osVersion: string | null;
  /** Kind of device. */
  deviceType: DeviceType | null;
  /** Device maker, e.g. "Apple". */
  deviceVendor: string | null;
  /** Device model, e.g. "iPhone". */
  deviceModel: string | null;
  /** App whose embedded browser opened the link, e.g. "Instagram". */
  inAppBrowser: string | null;
  /** Raw Accept-Language header. */
  acceptLanguage: string | null;
  /** Preferred language tag, e.g. "es-CL". */
  language: string | null;
}

/** Privacy preferences the browser announced. */
export interface PrivacySignals {
  /** Do Not Track (DNT); null when not sent. */
  doNotTrack: boolean | null;
  /** Global Privacy Control (Sec-GPC); null when not sent. */
  globalPrivacyControl: boolean | null;
}

/** One visit to a short link, with all the metadata captured from the request. */
export interface Click {
  /** Link that was clicked. */
  linkId: number;
  /** Click time, Unix epoch milliseconds (UTC). */
  clickedAt: number;
  /** Raw client IP address. */
  ipAddress: string | null;
  /** Stable anonymous identifier used to count unique visitors. */
  visitorId: string | null;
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
