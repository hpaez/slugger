import { describe, expect, it, vi } from 'vitest';
import {
  clientNetwork,
  CloudflareClickLimiter,
} from '../../../../src/infrastructure/rate-limit/cloudflare-click.limiter';

describe('clientNetwork', () => {
  it.each([
    ['203.0.113.7', '203.0.113.7'],
    ['::ffff:203.0.113.7', '::ffff:203.0.113.7'],
    ['2001:db8:1:2:3:4:5:6', '2001:db8:1:2::/64'],
    ['2001:0DB8:0001:0002:ffff::1', '2001:db8:1:2::/64'],
    ['2001:db8::1', '2001:db8:0:0::/64'],
    ['2001:db8:1:2::', '2001:db8:1:2::/64'],
    ['::1', '0:0:0:0::/64'],
    ['1::2:3:4:5:6:7', '1:0:2:3::/64'],
  ])('[SUCCESS] reduces %s to %s', (address, network) => {
    expect(clientNetwork(address)).toBe(network);
  });
});

describe('CloudflareClickLimiter', () => {
  it('[ERROR] refuses a visitor over the limit', async () => {
    const limiter = new CloudflareClickLimiter({
      limit: () => Promise.resolve({ success: false }),
    });

    expect(await limiter.allows('203.0.113.7')).toBe(false);
  });

  it('[SUCCESS] counts requests without an address together', async () => {
    const limit = vi.fn().mockResolvedValue({ success: true });

    expect(await new CloudflareClickLimiter({ limit }).allows()).toBe(true);
    expect(limit).toHaveBeenCalledWith({ key: 'unknown' });
  });
});
