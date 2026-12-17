import type { ClickRequestContext } from '../../application/click/types/record-click.types';

/**
 * Narrows an unknown `request.cf` value to a non-empty string.
 *
 * @param value - Raw value.
 * @returns The string, or undefined.
 */
function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined;
}

/**
 * Narrows an unknown `request.cf` value to a finite number, parsing strings.
 *
 * @param value - Raw value.
 * @returns The number, or undefined.
 */
function asNumber(value: unknown): number | undefined {
  const n = typeof value === 'string' ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) ? n : undefined;
}

/**
 * Reads a "1"/"0" header such as DNT.
 *
 * @param value - Header value.
 * @returns true, false, or undefined when absent or another value.
 */
function headerFlag(value?: string): boolean | undefined {
  if (value === '1') {
    return true;
  }
  if (value === '0') {
    return false;
  }
  return undefined;
}

/**
 * Removes the quotes Client Hints put around values, e.g. `"Android"`.
 *
 * @param value - Header value.
 * @returns The unquoted value, or undefined when empty.
 */
function unquote(value?: string): string | undefined {
  const trimmed = value?.trim().replace(/^"|"$/g, '');
  return trimmed === undefined || trimmed === '' ? undefined : trimmed;
}

/**
 * Translates a Cloudflare Workers request into the plain data the record-click use case
 * needs: headers, URL, and location and network details from `request.cf`.
 *
 * @param request - Incoming request.
 * @returns The request context.
 */
export function toClickRequestContext(request: Request): ClickRequestContext {
  const header = (name: string) => request.headers.get(name) ?? undefined;
  const cf = (request.cf ?? {}) as Record<string, unknown>;
  const mobileHint = header('sec-ch-ua-mobile');

  return {
    url: request.url,
    ipAddress: header('cf-connecting-ip') ?? header('x-real-ip'),
    userAgent: header('user-agent'),
    referrer: header('referer'),
    acceptLanguage: header('accept-language'),
    clientHints: {
      platform: unquote(header('sec-ch-ua-platform')),
      mobile: mobileHint === undefined ? undefined : mobileHint === '?1',
      model: unquote(header('sec-ch-ua-model')),
    },
    doNotTrack: headerFlag(header('dnt')),
    globalPrivacyControl: headerFlag(header('sec-gpc')),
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
      isEuCountry:
        cf.country === undefined ? undefined : cf.isEUCountry === '1',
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
