import { describe, expect, it } from 'vitest';
import {
  captureClick,
  computeVisitorId,
  preferredLanguage,
} from '../../../src/clicks/capture';

describe('captureClick', () => {
  it('[SUCCESS] copies location and network data from request.cf', async () => {
    const request = new Request('https://hpaez.link/promo', {
      headers: {
        'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) Firefox/133.0',
        'dnt': '1',
      },
    });
    Object.defineProperty(request, 'cf', {
      value: {
        country: 'CL',
        region: 'Santiago Metropolitan',
        regionCode: 'RM',
        city: 'Santiago',
        postalCode: '8320000',
        continent: 'SA',
        latitude: '-33.45',
        longitude: '-70.66',
        timezone: 'America/Santiago',
        asn: 7418,
        asOrganization: 'Example ISP',
        colo: 'SCL',
        httpProtocol: 'HTTP/2',
        tlsVersion: 'TLSv1.3',
      },
    });

    const click = await captureClick({ request, linkId: 1, now: 1000 });

    expect(click).toMatchObject({
      country: 'CL',
      region_code: 'RM',
      city: 'Santiago',
      latitude: -33.45,
      longitude: -70.66,
      timezone: 'America/Santiago',
      is_eu_country: 0,
      asn: 7418,
      as_organization: 'Example ISP',
      colo: 'SCL',
      referrer_type: 'direct',
      query_string: null,
      do_not_track: 1,
      global_privacy_control: null,
    });
  });
});

describe('computeVisitorId', () => {
  it('[SUCCESS] is stable for the same visitor and differs across visitors', async () => {
    const a = await computeVisitorId('203.0.113.7', 'UA', 'salt');
    expect(await computeVisitorId('203.0.113.7', 'UA', 'salt')).toBe(a);
    expect(await computeVisitorId('203.0.113.8', 'UA', 'salt')).not.toBe(a);
    expect(await computeVisitorId('203.0.113.7', 'UA', 'other-salt')).not.toBe(
      a,
    );
  });
});

describe('preferredLanguage', () => {
  it.each([
    ['es-CL,es;q=0.9,en;q=0.8', 'es-CL'],
    ['en', 'en'],
    ['*', null],
    [null, null],
  ])('[SUCCESS] reads %j as %j', (header, expected) => {
    expect(preferredLanguage(header)).toBe(expected);
  });
});
