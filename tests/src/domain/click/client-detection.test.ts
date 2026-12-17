import { describe, expect, it } from 'vitest';
import {
  detectInAppBrowser,
  isBotUserAgent,
  preferredLanguage,
} from '../../../../src/domain/click/client-detection';
import { USER_AGENTS } from '../../../support/user-agents';

describe('isBotUserAgent', () => {
  it.each([
    'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
    USER_AGENTS.whatsappPreview,
    'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)',
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    'TelegramBot (like TwitterBot)',
    'curl/8.5.0',
    '',
    '   ',
    undefined,
  ])('[SUCCESS] flags %j as a bot', userAgent => {
    expect(isBotUserAgent(userAgent)).toBe(true);
  });

  it.each([
    USER_AGENTS.chromeWindows,
    USER_AGENTS.instagramIphone,
    USER_AGENTS.facebookAndroid,
  ])('[SUCCESS] lets %j through', userAgent => {
    expect(isBotUserAgent(userAgent)).toBe(false);
  });
});

describe('detectInAppBrowser', () => {
  it('[ERROR] returns undefined without a user agent', () => {
    expect(detectInAppBrowser(undefined)).toBeUndefined();
  });

  it.each([
    [USER_AGENTS.instagramIphone, 'Instagram'],
    [USER_AGENTS.facebookAndroid, 'Facebook'],
    [USER_AGENTS.chromeWindows, undefined],
  ])('[SUCCESS] reads %j as %j', (userAgent, app) => {
    expect(detectInAppBrowser(userAgent)).toBe(app);
  });
});

describe('preferredLanguage', () => {
  it.each([
    ['*', undefined],
    [undefined, undefined],
    ['', undefined],
  ])('[ERROR] reads %j as %j', (header, expected) => {
    expect(preferredLanguage(header)).toBe(expected);
  });

  it.each([
    ['es-CL,es;q=0.9,en;q=0.8', 'es-CL'],
    ['en', 'en'],
  ])('[SUCCESS] reads %j as %j', (header, expected) => {
    expect(preferredLanguage(header)).toBe(expected);
  });
});
