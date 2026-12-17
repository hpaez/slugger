import type { ReferrerType } from '../db/models';

/** A Referer header broken down for analytics. */
export interface ClassifiedReferrer {
  /** Raw Referer header. */
  referrer: string | null;
  /** Host without "www.", or null when the referrer is missing or malformed. */
  referrerHost: string | null;
  /** Coarse traffic source. */
  referrerType: ReferrerType;
}

const SOCIAL_HOSTS = [
  'facebook.com',
  'fb.com',
  'fb.me',
  'instagram.com',
  'l.instagram.com',
  'threads.net',
  'x.com',
  'twitter.com',
  't.co',
  'linkedin.com',
  'lnkd.in',
  'tiktok.com',
  'youtube.com',
  'youtu.be',
  'reddit.com',
  'pinterest.com',
  'pin.it',
  'snapchat.com',
  'whatsapp.com',
  'wa.me',
  't.me',
  'telegram.org',
  'discord.com',
  'bsky.app',
  'mastodon.social',
];

const SEARCH_HOSTS = [
  'google.',
  'bing.com',
  'duckduckgo.com',
  'search.yahoo.com',
  'yandex.',
  'baidu.com',
  'ecosia.org',
  'search.brave.com',
  'perplexity.ai',
];

const EMAIL_HOSTS = [
  'mail.google.com',
  'outlook.live.com',
  'outlook.office.com',
  'outlook.office365.com',
  'mail.yahoo.com',
  'mail.proton.me',
  'icloud.com',
];

/**
 * Matches a host against an entry: exact host, any subdomain, or a "name." prefix such as "google.".
 *
 * @param host - Referrer host.
 * @param entry - Known host or prefix.
 * @returns Whether the host belongs to the entry.
 */
function hostMatches(host: string, entry: string): boolean {
  if (entry.endsWith('.')) {
    return host.startsWith(entry) || host.includes(`.${entry}`);
  }
  return host === entry || host.endsWith(`.${entry}`);
}

/**
 * Turns a Referer header into its host and a coarse traffic type.
 * Email is checked before search because webmail hosts such as mail.google.com
 * would otherwise count as Google search.
 */
export function classifyReferrer(
  referrer: string | null | undefined,
): ClassifiedReferrer {
  if (!referrer) {
    return { referrer: null, referrerHost: null, referrerType: 'direct' };
  }

  let host: string;
  try {
    host = new URL(referrer).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return { referrer, referrerHost: null, referrerType: 'other' };
  }

  const type: ReferrerType = EMAIL_HOSTS.some(e => hostMatches(host, e))
    ? 'email'
    : SOCIAL_HOSTS.some(e => hostMatches(host, e))
      ? 'social'
      : SEARCH_HOSTS.some(e => hostMatches(host, e))
        ? 'search'
        : 'other';

  return { referrer, referrerHost: host, referrerType: type };
}
