import { describe, expect, it } from 'vitest';
import { UaParserJsUserAgentParser } from '../../../../src/infrastructure/user-agent/ua-parser-js.user-agent-parser';
import { USER_AGENTS } from '../../../support/user-agents';

const parser = new UaParserJsUserAgentParser();

describe('UaParserJsUserAgentParser', () => {
  it('[ERROR] returns empty fields without a user agent', () => {
    expect(
      Object.values(parser.parse(null)).every(value => value === null),
    ).toBe(true);
  });

  it('[ERROR] leaves the device type empty when nothing identifies it', () => {
    expect(parser.parse('SomethingUnknown/1.0').deviceType).toBeNull();
  });

  it('[SUCCESS] reads a desktop browser', () => {
    expect(parser.parse(USER_AGENTS.chromeWindows)).toMatchObject({
      browserName: 'Chrome',
      browserVersion: '131.0.0.0',
      engineName: 'Blink',
      osName: 'Windows',
      osVersion: '10',
      deviceType: 'desktop',
    });
  });

  it('[SUCCESS] reads a phone', () => {
    expect(parser.parse(USER_AGENTS.instagramIphone)).toMatchObject({
      osName: 'iOS',
      osVersion: '17.5',
      deviceType: 'mobile',
      deviceVendor: 'Apple',
    });
  });

  it('[SUCCESS] reads a tablet', () => {
    expect(parser.parse(USER_AGENTS.safariIpad)).toMatchObject({
      deviceType: 'tablet',
      osName: 'iOS',
    });
  });

  it('[SUCCESS] reads the device maker of an Android phone', () => {
    expect(parser.parse(USER_AGENTS.facebookAndroid)).toMatchObject({
      osName: 'Android',
      deviceType: 'mobile',
      deviceVendor: 'Samsung',
    });
  });

  it('[SUCCESS] maps other device kinds', () => {
    const tv =
      'Mozilla/5.0 (SMART-TV; Linux; Tizen 6.0) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/4.0 Chrome/76.0.3809.146 TV Safari/537.36';
    expect(parser.parse(tv).deviceType).toBe('tv');
  });
});
