import { describe, expect, it } from 'vitest';
import { Sha256VisitorIdGenerator } from '../../../../src/infrastructure/crypto/sha256-visitor-id.generator';

describe('Sha256VisitorIdGenerator', () => {
  it('[ERROR] still produces an ID without IP or user agent', async () => {
    expect(
      await new Sha256VisitorIdGenerator('salt').generate(undefined, undefined),
    ).toMatch(/^[0-9a-f]{32}$/);
  });

  it('[SUCCESS] is stable for the same visitor and differs across visitors and salts', async () => {
    const generator = new Sha256VisitorIdGenerator('salt');
    const id = await generator.generate('203.0.113.7', 'UA');

    expect(id).toMatch(/^[0-9a-f]{32}$/);
    expect(await generator.generate('203.0.113.7', 'UA')).toBe(id);
    expect(await generator.generate('203.0.113.8', 'UA')).not.toBe(id);
    expect(
      await new Sha256VisitorIdGenerator('other').generate('203.0.113.7', 'UA'),
    ).not.toBe(id);
  });
});
