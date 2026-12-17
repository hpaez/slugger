import { describe, expect, it } from 'vitest';
import { buildLink } from '../../../support/fakes';

describe('Link', () => {
  it.each([
    [{ isActive: false }, 0, 'paused'],
    [{ isActive: false, expiresAt: 10 }, 20, 'paused'],
    [{ expiresAt: 10 }, 10, 'expired'],
  ] as const)('[ERROR] reads %j at %i as %s', (props, now, status) => {
    expect(buildLink(props).statusAt(now)).toBe(status);
  });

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

  it('[SUCCESS] reads as active while it redirects', () => {
    expect(buildLink({ expiresAt: 10 }).statusAt(9)).toBe('active');
    expect(buildLink().statusAt(0)).toBe('active');
  });
});
