import type { ClickRequestContext } from '../../application/click/types/record-click.types';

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
 * Reads a "1"/"0" header such as DNT.
 *
 * @param value - Header value.
 * @returns true, false, or null when absent or another value.
 */
function headerFlag(value: string | null): boolean | null {
  if (value === '1') {
    return true;
  }
  if (value === '0') {
    return false;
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
 * Translates a Cloudflare Workers request into the plain data the record-click use case
 * needs: headers, URL, and location and network details from `request.cf`.
 *
 * @param request - Incoming request.
 * @returns The request context.
 */
export function toClickRequestContext(request: Request): ClickRequestContext {
  const headers = request.headers;
  const cf = (request.cf ?? {}) as Record<string, unknown>;
  const mobileHint = headers.get('sec-ch-ua-mobile');

  return {
    url: request.url,
    ipAddress: headers.get('cf-connecting-ip') ?? headers.get('x-real-ip'),
    userAgent: headers.get('user-agent'),
    referrer: headers.get('referer'),
    acceptLanguage: headers.get('accept-language'),
    clientHints: {
      platform: unquote(headers.get('sec-ch-ua-platform')),
      mobile: mobileHint === null ? null : mobileHint === '?1',
      model: unquote(headers.get('sec-ch-ua-model')),
    },
    doNotTrack: headerFlag(headers.get('dnt')),
    globalPrivacyControl: headerFlag(headers.get('sec-gpc')),
    geo: {
      country: asString(cf.country),
      region: asString(cf.region),
      regionCode: asString(cf.regionCode),
      city: asString(cf.city),
      postalCode: asString(cf.postalCode),
      continent: asString(cf.continent),
      latitude: asNumber(cf.latitude),
      longitude: asNumber(cf.longitude),
      timezone: asString(cf.timezone),
      isEuCountry: cf.country === undefined ? null : cf.isEUCountry === '1',
    },
    network: {
      asn: asNumber(cf.asn),
      asOrganization: asString(cf.asOrganization),
      colo: asString(cf.colo),
      httpProtocol: asString(cf.httpProtocol),
      tlsVersion: asString(cf.tlsVersion),
    },
  };
}
