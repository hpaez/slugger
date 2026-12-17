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
  ipAddress?: string;
  /** User-Agent header. */
  userAgent?: string;
  /** Referer header. */
  referrer?: string;
  /** Accept-Language header. */
  acceptLanguage?: string;
  /** Client Hints sent by Chromium browsers, used when the user agent is not enough. */
  clientHints: {
    /** Sec-CH-UA-Platform, unquoted, e.g. "Android". */
    platform?: string;
    /** Sec-CH-UA-Mobile: true for "?1". */
    mobile?: boolean;
    /** Sec-CH-UA-Model, unquoted. */
    model?: string;
  };
  /** DNT header. */
  doNotTrack?: boolean;
  /** Sec-GPC header. */
  globalPrivacyControl?: boolean;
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
