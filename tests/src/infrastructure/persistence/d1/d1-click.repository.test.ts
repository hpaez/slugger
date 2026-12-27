import { describe, expect, it } from 'vitest';
import { RecordClickUseCase } from '../../../../../src/application/click/record-click.use-case';
import { D1ClickRepository } from '../../../../../src/infrastructure/persistence/d1/d1-click.repository';
import { UnlimitedClickLimiter } from '../../../../../src/infrastructure/rate-limit/unlimited-click.limiter';
import { UaParserJsUserAgentParser } from '../../../../../src/infrastructure/user-agent/ua-parser-js.user-agent-parser';
import { createTestD1, migratedDatabase } from '../../../../support/d1';
import { buildRequestContext, FixedClock } from '../../../../support/fakes';
import { USER_AGENTS } from '../../../../support/user-agents';

/** Builds a database with one link, and a use case that stores clicks in it. */
function setup() {
  const sqlite = migratedDatabase();
  sqlite
    .prepare(
      "INSERT INTO links (id, slug, destination_url, created_at, updated_at) VALUES (1, 'promo', 'https://example.com', 0, 0)",
    )
    .run();
  const useCase = new RecordClickUseCase(
    new D1ClickRepository(createTestD1(sqlite)),
    new UaParserJsUserAgentParser(),
    { generate: () => Promise.resolve('abc') },
    new FixedClock(1234),
    new UnlimitedClickLimiter(),
  );
  return { sqlite, useCase };
}

describe('D1ClickRepository', () => {
  it('[ERROR] stores unknown values as NULL', async () => {
    const { sqlite, useCase } = setup();
    await useCase.execute({ linkId: 1, request: buildRequestContext() });

    expect(sqlite.prepare('SELECT * FROM clicks').get()).toMatchObject({
      clicked_at: 1234,
      is_bot: 1,
      country: null,
      is_eu_country: null,
      browser_name: null,
      do_not_track: null,
    });
  });

  it('[SUCCESS] stores every group of metadata in its columns', async () => {
    const { sqlite, useCase } = setup();
    await useCase.execute({
      linkId: 1,
      request: buildRequestContext({
        url: 'https://hpaez.link/promo?utm_source=ig',
        ipAddress: '203.0.113.7',
        userAgent: USER_AGENTS.chromeWindows,
        referrer: 'https://t.co/x',
        acceptLanguage: 'en-US',
        doNotTrack: false,
        globalPrivacyControl: true,
        geo: {
          country: 'CL',
          region: 'Santiago Metropolitan',
          regionCode: 'RM',
          city: 'Santiago',
          postalCode: '8320000',
          continent: 'SA',
          latitude: -33.45,
          longitude: -70.66,
          timezone: 'America/Santiago',
          isEuCountry: false,
        },
        network: {
          asn: 7418,
          asOrganization: 'Example ISP',
          colo: 'SCL',
          httpProtocol: 'HTTP/2',
          tlsVersion: 'TLSv1.3',
        },
      }),
    });

    expect(sqlite.prepare('SELECT * FROM clicks').get()).toMatchObject({
      link_id: 1,
      ip_address: '203.0.113.7',
      visitor_id: 'abc',
      is_bot: 0,
      country: 'CL',
      region_code: 'RM',
      city: 'Santiago',
      latitude: -33.45,
      timezone: 'America/Santiago',
      is_eu_country: 0,
      asn: 7418,
      as_organization: 'Example ISP',
      colo: 'SCL',
      tls_version: 'TLSv1.3',
      referrer_host: 't.co',
      referrer_type: 'social',
      utm_source: 'ig',
      query_string: 'utm_source=ig',
      browser_name: 'Chrome',
      os_name: 'Windows',
      device_type: 'desktop',
      language: 'en-US',
      do_not_track: 0,
      global_privacy_control: 1,
    });
  });
});
