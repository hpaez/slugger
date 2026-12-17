import { describe, expect, it } from 'vitest';
import { DestinationUrl } from '../../../../src/domain/link/destination-url';
import { Link, MAX_TITLE_LENGTH } from '../../../../src/domain/link/link';
import { Slug } from '../../../../src/domain/link/slug';
import {
  InvalidExpiryError,
  InvalidTitleError,
} from '../../../../src/domain/shared/errors';
import { buildLink } from '../../../support/fakes';

const NOW = 1_000_000;
const URL_A = DestinationUrl.create('https://example.com/a');
const URL_B = DestinationUrl.create('https://example.com/b');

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

describe('Link.draft', () => {
  const slug = Slug.create('promo');

  it('[ERROR] rejects a title over the limit', () => {
    expect(() =>
      Link.draft(
        slug,
        { destinationUrl: URL_A, title: 'x'.repeat(MAX_TITLE_LENGTH + 1) },
        NOW,
      ),
    ).toThrow(InvalidTitleError);
  });

  it.each([[NOW], [NOW - 1], [Number.NaN], [Number.POSITIVE_INFINITY]])(
    '[ERROR] rejects the expiry %d',
    expiresAt => {
      expect(() =>
        Link.draft(slug, { destinationUrl: URL_A, expiresAt }, NOW),
      ).toThrow(InvalidExpiryError);
    },
  );

  it('[SUCCESS] prepares an active link stamped with the current time', () => {
    const draft = Link.draft(
      slug,
      {
        destinationUrl: URL_A,
        title: '  Launch  ',
        expiresAt: NOW + 1,
      },
      NOW,
    );

    expect(draft).toEqual({
      slug,
      destinationUrl: URL_A,
      title: 'Launch',
      isActive: true,
      expiresAt: NOW + 1,
      createdAt: NOW,
      updatedAt: NOW,
    });
  });

  it.each([[''], ['   '], [undefined]])(
    '[SUCCESS] stores the blank title %j as none',
    title => {
      expect(
        Link.draft(slug, { destinationUrl: URL_A, title }, NOW).title,
      ).toBeUndefined();
    },
  );
});

describe('Link.edit', () => {
  it('[ERROR] rejects a new expiry in the past', () => {
    expect(() =>
      buildLink().edit({ destinationUrl: URL_B, expiresAt: NOW - 1 }, NOW),
    ).toThrow(InvalidExpiryError);
  });

  it('[ERROR] rejects a title over the limit', () => {
    expect(() =>
      buildLink().edit(
        { destinationUrl: URL_B, title: 'x'.repeat(MAX_TITLE_LENGTH + 1) },
        NOW,
      ),
    ).toThrow(InvalidTitleError);
  });

  it('[SUCCESS] changes details and keeps the slug, status and creation time', () => {
    const link = buildLink({ id: 3, isActive: false, createdAt: 5 });

    const edited = link.edit(
      { destinationUrl: URL_B, title: ' New ', expiresAt: NOW + 10 },
      NOW,
    );

    expect(edited).not.toBe(link);
    expect(edited).toMatchObject({
      id: 3,
      title: 'New',
      isActive: false,
      expiresAt: NOW + 10,
      createdAt: 5,
      updatedAt: NOW,
    });
    expect(edited.slug.equals(link.slug)).toBe(true);
    expect(edited.destinationUrl).toBe(URL_B);
    expect(link.destinationUrl.value).toBe('https://example.com/landing');
  });

  it('[SUCCESS] keeps an expiry that has already passed', () => {
    const link = buildLink({ expiresAt: 10 });

    expect(
      link.edit({ destinationUrl: URL_B, expiresAt: 10 }, NOW).expiresAt,
    ).toBe(10);
  });
});

describe('Link.withActive', () => {
  it('[SUCCESS] pauses and resumes, stamping the change', () => {
    const paused = buildLink().withActive(false, NOW);
    const resumed = paused.withActive(true, NOW + 1);

    expect(paused).toMatchObject({ isActive: false, updatedAt: NOW });
    expect(resumed).toMatchObject({ isActive: true, updatedAt: NOW + 1 });
  });
});
