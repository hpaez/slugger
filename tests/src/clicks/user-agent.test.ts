import { describe, expect, it } from 'vitest';
import { isBotUserAgent, parseUserAgent } from '../../../src/clicks/user-agent';

const CHROME_WINDOWS =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const INSTAGRAM_IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 337.0.0.0.77 (iPhone15,2; iOS 17_5; es_CL; es; scale=3.00; 1179x2556; 618023787)';
const SAFARI_IPAD =
  'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const FACEBOOK_ANDROID =
  'Mozilla/5.0 (Linux; Android 14; SM-S918B Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.39 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/489.0.0.40.109;]';

describe('parseUserAgent', () => {
  it('[ERROR] returns empty fields without a user agent', () => {
    expect(parseUserAgent(null).browserName).toBeNull();
  });

  it('[SUCCESS] reads a desktop browser', () => {
    expect(parseUserAgent(CHROME_WINDOWS)).toMatchObject({
      browserName: 'Chrome',
      browserVersion: '131.0.0.0',
      engineName: 'Blink',
      osName: 'Windows',
      osVersion: '10',
      deviceType: 'desktop',
      inAppBrowser: null,
    });
  });

  it('[SUCCESS] reads a phone and its in-app browser', () => {
    expect(parseUserAgent(INSTAGRAM_IPHONE)).toMatchObject({
      osName: 'iOS',
      osVersion: '17.5',
      deviceType: 'mobile',
      deviceVendor: 'Apple',
      inAppBrowser: 'Instagram',
    });
  });

  it('[SUCCESS] reads a tablet', () => {
    expect(parseUserAgent(SAFARI_IPAD)).toMatchObject({
      deviceType: 'tablet',
      osName: 'iOS',
    });
  });

  it('[SUCCESS] detects the Facebook in-app browser and the device model', () => {
    expect(parseUserAgent(FACEBOOK_ANDROID)).toMatchObject({
      osName: 'Android',
      deviceType: 'mobile',
      deviceVendor: 'Samsung',
      inAppBrowser: 'Facebook',
    });
  });
});

describe('isBotUserAgent', () => {
  it.each([
    'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
    'WhatsApp/2.23.20.0 A',
    'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)',
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    'TelegramBot (like TwitterBot)',
    'curl/8.5.0',
    '',
  ])('[SUCCESS] flags %j as a bot', ua => {
    expect(isBotUserAgent(ua)).toBe(true);
  });

  it.each([CHROME_WINDOWS, INSTAGRAM_IPHONE, FACEBOOK_ANDROID])(
    '[SUCCESS] lets %j through',
    ua => {
      expect(isBotUserAgent(ua)).toBe(false);
    },
  );
});
