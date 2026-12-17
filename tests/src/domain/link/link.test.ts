import { describe, expect, it } from 'vitest';
import { buildLink } from '../../../support/fakes';

describe('Link', () => {
  it('[ERROR] cannot redirect while paused', () => {
    expect(buildLink({ isActive: false }).canRedirectAt(0)).toBe(false);
  });

  it('[ERROR] cannot redirect once expired', () => {
    const link = buildLink({ expiresAt: 1000 });
    expect(link.isExpiredAt(1000)).toBe(true);
    expect(link.canRedirectAt(1000)).toBe(false);
  });

  it('[SUCCESS] redirects while active and before expiry', () => {
    expect(buildLink({ expiresAt: 1000 }).canRedirectAt(999)).toBe(true);
    expect(buildLink().canRedirectAt(Number.MAX_SAFE_INTEGER)).toBe(true);
  });

  it('[SUCCESS] exposes its state', () => {
    const link = buildLink({
      id: 7,
      title: 'Launch',
      createdAt: 10,
      updatedAt: 20,
    });
    expect(link).toMatchObject({
      id: 7,
      title: 'Launch',
      isActive: true,
      expiresAt: undefined,
      createdAt: 10,
      updatedAt: 20,
    });
    expect(link.slug.value).toBe('promo');
    expect(link.destinationUrl.value).toBe('https://example.com/landing');
  });
});
