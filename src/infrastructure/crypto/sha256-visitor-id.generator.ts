import type { VisitorIdGenerator } from '../../application/ports/visitor-id-generator';

/**
 * Adapter: visitor IDs as the first 128 bits of SHA-256(salt | ip | user agent), in hex.
 * The salt is secret, so an ID cannot be recomputed from an IP address elsewhere.
 */
export class Sha256VisitorIdGenerator implements VisitorIdGenerator {
  constructor(private readonly salt: string) {}

  async generate(
    ipAddress: string | null,
    userAgent: string | null,
  ): Promise<string> {
    const data = new TextEncoder().encode(
      `${this.salt}|${ipAddress ?? ''}|${userAgent ?? ''}`,
    );
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
    return Array.from(digest.subarray(0, 16), byte =>
      byte.toString(16).padStart(2, '0'),
    ).join('');
  }
}
