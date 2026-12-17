import type { NewClick, SqlBoolean } from '../db/models';
import { classifyReferrer } from './referrer';
import { isBotUserAgent, parseUserAgent } from './user-agent';

/** Fallback salt for local development; production sets the VISITOR_ID_SALT secret. */
const DEFAULT_VISITOR_ID_SALT = 'slugger-local-development';

/** Inputs needed to build a click record. */
export interface CaptureInput {
  /** Incoming redirect request. */
  request: Request;
  /** Link that was clicked. */
  linkId: number;
  /** Click time in Unix epoch milliseconds. */
  now: number;
  /** Secret salt for visitor IDs; defaults to a development value. */
  visitorIdSalt?: string;
}

/**
 * A stable, non-reversible visitor identifier used to count unique visitors.
 * It combines IP and user agent, so the same person on two devices counts twice.
 */
export async function computeVisitorId(
  ip: string | null,
  userAgent: string | null,
  salt: string,
): Promise<string> {
  const data = new TextEncoder().encode(
    `${salt}|${ip ?? ''}|${userAgent ?? ''}`,
  );
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  return Array.from(digest.subarray(0, 16), b =>
    b.toString(16).padStart(2, '0'),
  ).join('');
}

/** First language tag of an Accept-Language header, e.g. "es-CL" from "es-CL,es;q=0.9". */
export function preferredLanguage(
  acceptLanguage: string | null,
): string | null {
  const first = acceptLanguage?.split(',')[0]?.split(';')[0]?.trim();
  return first && first !== '*' ? first : null;
}

/**
 * Reads a "1"/"0" header such as DNT as a SQLite boolean.
 *
 * @param value - Header value.
 * @returns 1, 0, or null when the header is absent or has another value.
 */
function headerFlag(value: string | null): SqlBoolean | null {
  if (value === '1') {
    return 1;
  }
  if (value === '0') {
    return 0;
  }
  return null;
}

/**
 * Removes the quotes Client Hints put around values, e.g. `"Android"`.
 *
 * @param value - Header value.
 * @returns The unquoted value, or null when empty.
 */
function unquote(value: string | null): string | null {
  const trimmed = value?.trim().replace(/^"|"$/g, '');
  return trimmed === undefined || trimmed === '' ? null : trimmed;
}

/**
 * Narrows an unknown `request.cf` value to a non-empty string.
 *
 * @param value - Raw value.
 * @returns The string, or null.
 */
function asString(value: unknown): string | null {
  return typeof value === 'string' && value !== '' ? value : null;
}

/**
 * Narrows an unknown `request.cf` value to a finite number, parsing strings.
 *
 * @param value - Raw value.
 * @returns The number, or null.
 */
function asNumber(value: unknown): number | null {
  const n = typeof value === 'string' ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
}

/**
 * Builds the click record for a redirect request from everything the request carries:
 * Cloudflare's `request.cf` (location and network), headers (client, source, language,
 * privacy signals) and the URL (UTM parameters).
 */
export async function captureClick({
  request,
  linkId,
  now,
  visitorIdSalt = DEFAULT_VISITOR_ID_SALT,
}: CaptureInput): Promise<NewClick> {
  const headers = request.headers;
  const url = new URL(request.url);
  const cf = (request.cf ?? {}) as Record<string, unknown>;

  const userAgent = headers.get('user-agent');
  const ip = headers.get('cf-connecting-ip') ?? headers.get('x-real-ip');
  const acceptLanguage = headers.get('accept-language');
  const client = parseUserAgent(userAgent);
  const source = classifyReferrer(headers.get('referer'));
  const utm = (name: string) => url.searchParams.get(`utm_${name}`) ?? null;

  return {
    link_id: linkId,
    clicked_at: now,

    ip_address: ip,
    visitor_id: await computeVisitorId(ip, userAgent, visitorIdSalt),
    is_bot: isBotUserAgent(userAgent) ? 1 : 0,

    country: asString(cf.country),
    region: asString(cf.region),
    region_code: asString(cf.regionCode),
    city: asString(cf.city),
    postal_code: asString(cf.postalCode),
    continent: asString(cf.continent),
    latitude: asNumber(cf.latitude),
    longitude: asNumber(cf.longitude),
    timezone: asString(cf.timezone),
    is_eu_country: cf.isEUCountry === '1' ? 1 : cf.country ? 0 : null,

    asn: asNumber(cf.asn),
    as_organization: asString(cf.asOrganization),
    colo: asString(cf.colo),
    http_protocol: asString(cf.httpProtocol),
    tls_version: asString(cf.tlsVersion),

    referrer: source.referrer,
    referrer_host: source.referrerHost,
    referrer_type: source.referrerType,
    utm_source: utm('source'),
    utm_medium: utm('medium'),
    utm_campaign: utm('campaign'),
    utm_term: utm('term'),
    utm_content: utm('content'),
    query_string: url.search ? url.search.slice(1) : null,

    user_agent: userAgent,
    browser_name: client.browserName,
    browser_version: client.browserVersion,
    engine_name: client.engineName,
    os_name: client.osName ?? unquote(headers.get('sec-ch-ua-platform')),
    os_version: client.osVersion,
    device_type:
      client.deviceType ??
      (headers.get('sec-ch-ua-mobile') === '?1' ? 'mobile' : null),
    device_vendor: client.deviceVendor,
    device_model: client.deviceModel ?? unquote(headers.get('sec-ch-ua-model')),
    in_app_browser: client.inAppBrowser,
    accept_language: acceptLanguage,
    language: preferredLanguage(acceptLanguage),

    do_not_track: headerFlag(headers.get('dnt')),
    global_privacy_control: headerFlag(headers.get('sec-gpc')),
  };
}
