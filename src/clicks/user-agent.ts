import { UAParser } from 'ua-parser-js';
import type { DeviceType } from '../db/models';

/** Client details extracted from a User-Agent header; null when unknown. */
export interface ParsedUserAgent {
  /** Browser name, e.g. "Chrome". */
  browserName: string | null;
  /** Browser version. */
  browserVersion: string | null;
  /** Rendering engine, e.g. "Blink". */
  engineName: string | null;
  /** Operating system name. */
  osName: string | null;
  /** Operating system version. */
  osVersion: string | null;
  /** Kind of device. */
  deviceType: DeviceType | null;
  /** Device maker. */
  deviceVendor: string | null;
  /** Device model. */
  deviceModel: string | null;
  /** App whose embedded browser opened the link. */
  inAppBrowser: string | null;
}

/**
 * Apps that open links in their own embedded browser. They often omit the Referer
 * header, so detecting them is the best remaining signal of where a click came from.
 * Order matters: the first match wins.
 */
const IN_APP_BROWSERS: readonly (readonly [name: string, pattern: RegExp])[] = [
  ['Instagram', /\bInstagram\b/i],
  [
    'Facebook Messenger',
    /\b(FB_IAB\/MESSENGER|MessengerForiOS|FBAN\/Messenger)\b/i,
  ],
  ['Facebook', /\b(FBAN|FBAV|FB_IAB|FBIOS)\b/],
  ['WhatsApp', /\bWhatsApp\b/i],
  ['TikTok', /\b(musical_ly|BytedanceWebview|TikTok)\b/i],
  ['Snapchat', /\bSnapchat\b/i],
  ['X', /\bTwitter(Android|iPhone)?\b/i],
  ['LinkedIn', /\bLinkedInApp\b/i],
  ['Telegram', /\bTelegram(Bot)?\b/i],
  ['LINE', /\bLine\/\d/],
  ['Pinterest', /\bPinterest\b/i],
  ['Threads', /\bBarcelona\b/],
];

/**
 * Crawlers and link-preview fetchers (the request a chat app makes to build a
 * preview card). These visits are stored but flagged so analytics can exclude them.
 */
const BOT_PATTERN =
  /bot\b|crawl|spider|slurp|facebookexternalhit|facebookcatalog|meta-externalagent|WhatsApp\/[\d.]+\s*[A-Z]?$|TelegramBot|Slack(-ImgProxy|bot)|Discordbot|Twitterbot|LinkedInBot|SkypeUriPreview|Embedly|Iframely|preview|HeadlessChrome|Lighthouse|curl\/|wget\/|python-requests|python-urllib|Go-http-client|okhttp|axios\/|node-fetch|undici/i;

const DEVICE_TYPES: Record<string, DeviceType> = {
  mobile: 'mobile',
  tablet: 'tablet',
  smarttv: 'tv',
  console: 'console',
  wearable: 'wearable',
};

/** True for automated clients. A missing user agent is treated as automated too. */
export function isBotUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent?.trim()) {
    return true;
  }
  return BOT_PATTERN.test(userAgent);
}

/**
 * Names the app whose embedded browser sent the request.
 *
 * @param userAgent - User-Agent header.
 * @returns The app name, or null for a regular browser.
 */
export function detectInAppBrowser(userAgent: string): string | null {
  for (const [name, pattern] of IN_APP_BROWSERS) {
    if (pattern.test(userAgent)) {
      return name;
    }
  }
  return null;
}

/** Extracts browser, engine, operating system and device details from a User-Agent header. */
export function parseUserAgent(
  userAgent: string | null | undefined,
): ParsedUserAgent {
  if (!userAgent) {
    return {
      browserName: null,
      browserVersion: null,
      engineName: null,
      osName: null,
      osVersion: null,
      deviceType: null,
      deviceVendor: null,
      deviceModel: null,
      inAppBrowser: null,
    };
  }

  const { browser, engine, os, device } = new UAParser(userAgent).getResult();

  // ua-parser-js leaves the device type empty for desktops; only infer "desktop"
  // when the operating system confirms it.
  const desktopOs =
    /^(Windows|Mac OS|macOS|Linux|Ubuntu|Debian|Fedora|Chrome OS|Chromium OS)/;
  let deviceType: DeviceType | null = device.type
    ? (DEVICE_TYPES[device.type] ?? 'other')
    : null;
  if (!deviceType && os.name && desktopOs.test(os.name)) {
    deviceType = 'desktop';
  }

  return {
    browserName: browser.name ?? null,
    browserVersion: browser.version ?? null,
    engineName: engine.name ?? null,
    osName: os.name ?? null,
    osVersion: os.version ?? null,
    deviceType,
    deviceVendor: device.vendor ?? null,
    deviceModel: device.model ?? null,
    inAppBrowser: detectInAppBrowser(userAgent),
  };
}
