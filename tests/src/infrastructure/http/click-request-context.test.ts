import { describe, expect, it } from 'vitest';
import { toClickRequestContext } from '../../../../src/infrastructure/http/click-request-context';

/** Attaches Cloudflare's `cf` object to a request, as the Workers runtime does. */
function withCf(request: Request, cf: Record<string, unknown>): Request {
  Object.defineProperty(request, 'cf', { value: cf });
  return request;
}

describe('toClickRequestContext', () => {
  it('[ERROR] leaves everything null when the request carries nothing', () => {
    const context = toClickRequestContext(
      new Request('https://hpaez.link/promo'),
    );

    expect(context).toMatchObject({
      ipAddress: null,
      userAgent: null,
      clientHints: { platform: null, mobile: null, model: null },
      doNotTrack: null,
      globalPrivacyControl: null,
    });
    expect(context.geo.isEuCountry).toBeNull();
    expect(Object.values(context.network).every(value => value === null)).toBe(
      true,
    );
  });

  it('[ERROR] ignores malformed cf values and unknown flag values', () => {
    const request = withCf(
      new Request('https://hpaez.link/promo', {
        headers: { 'dnt': 'yes', 'sec-ch-ua-platform': '""' },
      }),
      { country: '', latitude: 'north', asn: Number.NaN },
    );
    const context = toClickRequestContext(request);

    expect(context.doNotTrack).toBeNull();
    expect(context.clientHints.platform).toBeNull();
    expect(context.geo).toMatchObject({
      country: null,
      latitude: null,
      isEuCountry: false,
    });
    expect(context.network.asn).toBeNull();
  });

  it('[SUCCESS] reads headers, Client Hints and request.cf', () => {
    const request = withCf(
      new Request('https://hpaez.link/promo?utm_source=x', {
        headers: {
          'cf-connecting-ip': '203.0.113.7',
          'user-agent': 'UA',
          'referer': 'https://t.co/',
          'accept-language': 'es-CL',
          'sec-ch-ua-platform': '"Android"',
          'sec-ch-ua-mobile': '?1',
          'sec-ch-ua-model': '"Pixel 9"',
          'dnt': '1',
          'sec-gpc': '0',
        },
      }),
      {
        country: 'DE',
        isEUCountry: '1',
        region: 'Berlin',
        regionCode: 'BE',
        city: 'Berlin',
        postalCode: '10115',
        continent: 'EU',
        latitude: '52.52',
        longitude: '13.40',
        timezone: 'Europe/Berlin',
        asn: 3320,
        asOrganization: 'Deutsche Telekom',
        colo: 'FRA',
        httpProtocol: 'HTTP/3',
        tlsVersion: 'TLSv1.3',
      },
    );

    expect(toClickRequestContext(request)).toEqual({
      url: 'https://hpaez.link/promo?utm_source=x',
      ipAddress: '203.0.113.7',
      userAgent: 'UA',
      referrer: 'https://t.co/',
      acceptLanguage: 'es-CL',
      clientHints: { platform: 'Android', mobile: true, model: 'Pixel 9' },
      doNotTrack: true,
      globalPrivacyControl: false,
      geo: {
        country: 'DE',
        region: 'Berlin',
        regionCode: 'BE',
        city: 'Berlin',
        postalCode: '10115',
        continent: 'EU',
        latitude: 52.52,
        longitude: 13.4,
        timezone: 'Europe/Berlin',
        isEuCountry: true,
      },
      network: {
        asn: 3320,
        asOrganization: 'Deutsche Telekom',
        colo: 'FRA',
        httpProtocol: 'HTTP/3',
        tlsVersion: 'TLSv1.3',
      },
    });
  });

  it('[SUCCESS] falls back to X-Real-IP and reads a desktop hint', () => {
    const context = toClickRequestContext(
      new Request('https://hpaez.link/promo', {
        headers: { 'x-real-ip': '198.51.100.1', 'sec-ch-ua-mobile': '?0' },
      }),
    );
    expect(context.ipAddress).toBe('198.51.100.1');
    expect(context.clientHints.mobile).toBe(false);
  });
});
