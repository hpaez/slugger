import type { ReferrerType } from './types/click.types';

/** A Referer header broken down for analytics. */
export interface ClassifiedReferrer {
  /** Raw Referer header. */
  referrer: string | null;
  /** Host without "www.", or null when the referrer is missing or malformed. */
  referrerHost: string | null;
  /** Coarse traffic source. */
  referrerType: ReferrerType;
}

/** A traffic type and the hosts that belong to it. */
interface ReferrerRule {
  /** Type assigned when a host matches. */
  type: Exclude<ReferrerType, 'direct' | 'other'>;
  /** Exact hosts (subdomains included) or prefixes ending in "." such as "google.". */
  hosts: readonly string[];
}

/**
 * Rules checked in order (Strategy). Email comes before search so that webmail hosts such
 * as mail.google.com are not counted as Google search.
 */
const RULES: readonly ReferrerRule[] = [
  {
    type: 'email',
    hosts: [
      'mail.google.com',
      'outlook.live.com',
      'outlook.office.com',
      'outlook.office365.com',
      'mail.yahoo.com',
      'mail.proton.me',
      'icloud.com',
    ],
  },
  {
    type: 'social',
    hosts: [
      'facebook.com',
      'fb.com',
      'fb.me',
      'instagram.com',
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
    ],
  },
  {
    type: 'search',
    hosts: [
      'google.',
      'bing.com',
      'duckduckgo.com',
      'search.yahoo.com',
      'yandex.',
      'baidu.com',
      'ecosia.org',
      'search.brave.com',
      'perplexity.ai',
    ],
  },
];

/**
 * Matches a host against a rule entry: exact host, any subdomain, or a "name." prefix.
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
 *
 * @param referrer - Raw Referer header.
 * @returns The referrer, its host and its type.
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

  const rule = RULES.find(candidate =>
    candidate.hosts.some(entry => hostMatches(host, entry)),
  );
  return { referrer, referrerHost: host, referrerType: rule?.type ?? 'other' };
}
