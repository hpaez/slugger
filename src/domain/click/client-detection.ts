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
 * Crawlers and link-preview fetchers (the request a chat app makes to build a preview
 * card). These visits are stored but flagged so analytics can exclude them.
 */
const BOT_PATTERN =
  /bot\b|crawl|spider|slurp|facebookexternalhit|facebookcatalog|meta-externalagent|WhatsApp\/[\d.]+\s*[A-Z]?$|TelegramBot|Slack(-ImgProxy|bot)|Discordbot|Twitterbot|LinkedInBot|SkypeUriPreview|Embedly|Iframely|preview|HeadlessChrome|Lighthouse|curl\/|wget\/|python-requests|python-urllib|Go-http-client|okhttp|axios\/|node-fetch|undici/i;

/**
 * Tells automated clients from people. A missing user agent is treated as automated.
 *
 * @param userAgent - User-Agent header.
 * @returns Whether the request comes from a bot.
 */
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
export function detectInAppBrowser(
  userAgent: string | null | undefined,
): string | null {
  if (!userAgent) {
    return null;
  }
  return (
    IN_APP_BROWSERS.find(([, pattern]) => pattern.test(userAgent))?.[0] ?? null
  );
}

/**
 * First language tag of an Accept-Language header, e.g. "es-CL" from "es-CL,es;q=0.9".
 *
 * @param acceptLanguage - Accept-Language header.
 * @returns The preferred tag, or null when absent or a wildcard.
 */
export function preferredLanguage(
  acceptLanguage: string | null | undefined,
): string | null {
  const first = acceptLanguage?.split(',')[0]?.split(';')[0]?.trim();
  return first && first !== '*' ? first : null;
}
