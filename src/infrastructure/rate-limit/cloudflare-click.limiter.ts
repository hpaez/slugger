import type { ClickLimiter } from '../../application/ports/click-limiter';

/** Groups of an IPv6 address that identify a network; a visitor can use any address in it. */
const IPV6_NETWORK_GROUPS = 4;

/**
 * Reduces an address to what one visitor cannot easily change: an IPv4 address as it is, and
 * the /64 network of an IPv6 address.
 *
 * @param ipAddress - Client address.
 * @returns The key to count clicks by.
 */
export function clientNetwork(ipAddress: string): string {
  if (!ipAddress.includes(':') || ipAddress.includes('.')) {
    return ipAddress;
  }
  const [head = '', tail] = ipAddress.toLowerCase().split('::');
  const groups = head === '' ? [] : head.split(':');
  if (tail !== undefined) {
    const trailing = tail === '' ? [] : tail.split(':');
    while (groups.length + trailing.length < 8) {
      groups.push('0');
    }
    groups.push(...trailing);
  }
  return `${groups
    .slice(0, IPV6_NETWORK_GROUPS)
    .map(group => group.replace(/^0+(?=.)/, ''))
    .join(':')}::/64`;
}

/**
 * Adapter: Cloudflare's rate limiting binding, configured in `wrangler.jsonc`. Its counts are
 * approximate and separate in each Cloudflare location.
 */
export class CloudflareClickLimiter implements ClickLimiter {
  constructor(private readonly rateLimit: RateLimit) {}

  async allows(ipAddress?: string): Promise<boolean> {
    const { success } = await this.rateLimit.limit({
      key: ipAddress === undefined ? 'unknown' : clientNetwork(ipAddress),
    });
    return success;
  }
}
