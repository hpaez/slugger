import { describe, expect, it, vi } from 'vitest';
import { RecordClickUseCase } from '../../../../src/application/click/record-click.use-case';
import type { ClickLimiter } from '../../../../src/application/ports/click-limiter';
import type { VisitorIdGenerator } from '../../../../src/application/ports/visitor-id-generator';
import { UaParserJsUserAgentParser } from '../../../../src/infrastructure/user-agent/ua-parser-js.user-agent-parser';
import {
  buildRequestContext,
  FixedClock,
  InMemoryClickRepository,
} from '../../../support/fakes';
import { USER_AGENTS } from '../../../support/user-agents';

const visitorIds: VisitorIdGenerator = {
  generate: (ip, ua) =>
    Promise.resolve(`visitor:${ip ?? ''}:${ua?.length ?? 0}`),
};

/** Builds the use case with in-memory storage, a fixed clock and an open or closed limiter. */
function setup(allowed = true) {
  const clicks = new InMemoryClickRepository();
  const allows = vi.fn<ClickLimiter['allows']>().mockResolvedValue(allowed);
  const useCase = new RecordClickUseCase(
    clicks,
    new UaParserJsUserAgentParser(),
    visitorIds,
    new FixedClock(5000),
    { allows },
  );
  return { allows, clicks, useCase };
}

describe('RecordClickUseCase', () => {
  it('[ERROR] records a request without metadata as a direct bot visit', async () => {
    const { clicks, useCase } = setup();
    await useCase.execute({ linkId: 1, request: buildRequestContext() });

    expect(clicks.saved).toHaveLength(1);
    expect(clicks.saved[0]).toMatchObject({
      linkId: 1,
      clickedAt: 5000,
      isBot: true,
      source: {
        referrerType: 'direct',
        queryString: undefined,
        utmSource: undefined,
      },
      client: {
        browserName: undefined,
        deviceType: undefined,
        inAppBrowser: undefined,
        language: undefined,
      },
    });
  });

  it('[ERROR] stores nothing for a visitor over the limit', async () => {
    const { allows, clicks, useCase } = setup(false);

    const click = await useCase.execute({
      linkId: 1,
      request: buildRequestContext({ ipAddress: '203.0.113.7' }),
    });

    expect(click).toBeUndefined();
    expect(clicks.saved).toHaveLength(0);
    expect(allows).toHaveBeenCalledWith('203.0.113.7');
  });

  it('[ERROR] bounds every text the visitor controls', async () => {
    const { clicks, useCase } = setup();
    const huge = 'x'.repeat(16_000);
    const utm = ['source', 'medium', 'campaign', 'term', 'content']
      .map(name => `utm_${name}=${huge}`)
      .join('&');
    await useCase.execute({
      linkId: 1,
      request: buildRequestContext({
        url: `https://hpaez.link/promo?${utm}`,
        userAgent: huge,
        referrer: `https://${huge}`,
        acceptLanguage: huge,
        clientHints: { platform: huge, model: huge },
      }),
    });

    const click = clicks.saved[0];
    expect(click?.source).toMatchObject({
      utmSource: 'x'.repeat(256),
      utmMedium: 'x'.repeat(256),
      utmCampaign: 'x'.repeat(256),
      utmTerm: 'x'.repeat(256),
      utmContent: 'x'.repeat(256),
    });
    expect(click?.source.queryString).toHaveLength(2048);
    expect(click?.source.referrer).toHaveLength(2048);
    expect(click?.client.userAgent).toHaveLength(1024);
    expect(click?.client.acceptLanguage).toHaveLength(256);
    expect(click?.client.osName).toHaveLength(128);
    expect(click?.client.deviceModel).toHaveLength(128);
    expect(JSON.stringify(click).length).toBeLessThan(12_000);
  });

  it('[SUCCESS] combines user agent, referrer, UTM, language and privacy signals', async () => {
    const { clicks, useCase } = setup();
    await useCase.execute({
      linkId: 3,
      clickedAt: 42,
      request: buildRequestContext({
        url: 'https://hpaez.link/promo?utm_source=instagram&utm_medium=story&utm_campaign=launch&utm_term=t&utm_content=c',
        ipAddress: '203.0.113.7',
        userAgent: USER_AGENTS.instagramIphone,
        referrer: 'https://www.google.com/',
        acceptLanguage: 'es-CL,es;q=0.9',
        doNotTrack: true,
        globalPrivacyControl: false,
      }),
    });

    expect(clicks.saved[0]).toMatchObject({
      linkId: 3,
      clickedAt: 42,
      ipAddress: '203.0.113.7',
      visitorId: `visitor:203.0.113.7:${USER_AGENTS.instagramIphone.length}`,
      isBot: false,
      source: {
        referrerHost: 'google.com',
        referrerType: 'search',
        utmSource: 'instagram',
        utmMedium: 'story',
        utmCampaign: 'launch',
        utmTerm: 't',
        utmContent: 'c',
      },
      client: {
        osName: 'iOS',
        deviceType: 'mobile',
        deviceVendor: 'Apple',
        inAppBrowser: 'Instagram',
        language: 'es-CL',
      },
      privacy: { doNotTrack: true, globalPrivacyControl: false },
    });
  });

  it('[SUCCESS] falls back to Client Hints when the user agent is reduced', async () => {
    const { clicks, useCase } = setup();
    await useCase.execute({
      linkId: 1,
      request: buildRequestContext({
        userAgent:
          'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        clientHints: { platform: 'Android', mobile: true, model: 'Pixel 9' },
      }),
    });

    expect(clicks.saved[0]?.client).toMatchObject({
      osName: 'Android',
      deviceType: 'mobile',
      deviceModel: 'Pixel 9',
    });
  });
});
