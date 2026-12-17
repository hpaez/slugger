import type {
  GeoLocation,
  NetworkInfo,
} from '../../../domain/click/types/click.types';

/**
 * What the delivery mechanism knows about a redirect request, as plain data. The HTTP
 * adapter fills it; the use case never sees a Request object.
 */
export interface ClickRequestContext {
  /** Full URL of the short link request, including the query string. */
  url: string;
  /** Raw client IP address. */
  ipAddress: string | null;
  /** User-Agent header. */
  userAgent: string | null;
  /** Referer header. */
  referrer: string | null;
  /** Accept-Language header. */
  acceptLanguage: string | null;
  /** Client Hints sent by Chromium browsers, used when the user agent is not enough. */
  clientHints: {
    /** Sec-CH-UA-Platform, unquoted, e.g. "Android". */
    platform: string | null;
    /** Sec-CH-UA-Mobile: true for "?1". */
    mobile: boolean | null;
    /** Sec-CH-UA-Model, unquoted. */
    model: string | null;
  };
  /** DNT header. */
  doNotTrack: boolean | null;
  /** Sec-GPC header. */
  globalPrivacyControl: boolean | null;
  /** Location from the edge network. */
  geo: GeoLocation;
  /** Network details from the edge network. */
  network: NetworkInfo;
}

/** Input of the record-click use case. */
export interface RecordClickInput {
  /** Link that was clicked. */
  linkId: number;
  /** Click time, Unix epoch milliseconds; defaults to the clock. */
  clickedAt?: number;
  /** Request details. */
  request: ClickRequestContext;
}
