import { describe, expect, it } from 'vitest';
import { DestinationUrl } from '../../../../../src/domain/link/destination-url';
import { Link } from '../../../../../src/domain/link/link';
import { Slug } from '../../../../../src/domain/link/slug';
import {
  EMPTY_LINK_FORM,
  linkFormValues,
  noticeHref,
  parseNotice,
  readLinkForm,
  toLinkInput,
} from '../../../../../src/infrastructure/http/admin/link-form';

const SANTIAGO = 'America/Santiago';

describe('readLinkForm', () => {
  it('[ERROR] ignores missing fields, files and repeated fields', () => {
    expect(
      readLinkForm({
        slug: ['a', 'b'],
        destinationUrl: new File(['x'], 'x.txt'),
      }),
    ).toEqual(EMPTY_LINK_FORM);
  });

  it('[ERROR] cuts a field that is far too long', () => {
    expect(readLinkForm({ title: 'x'.repeat(10_000) }).title).toHaveLength(
      4096,
    );
  });

  it('[SUCCESS] keeps every field exactly as typed', () => {
    expect(
      readLinkForm({
        slug: ' promo ',
        destinationUrl: 'https://example.com',
        title: 'Promo',
        expiresAt: '2027-01-01T10:00',
        _csrf: 'token',
      }),
    ).toEqual({
      slug: ' promo ',
      destinationUrl: 'https://example.com',
      title: 'Promo',
      expiresAt: '2027-01-01T10:00',
    });
  });
});

describe('toLinkInput', () => {
  it('[ERROR] marks an unreadable expiry as NaN', () => {
    expect(
      toLinkInput({ ...EMPTY_LINK_FORM, expiresAt: 'soon' }, SANTIAGO)
        .expiresAt,
    ).toBeNaN();
  });

  it('[SUCCESS] leaves a blank expiry out', () => {
    expect(
      toLinkInput({ ...EMPTY_LINK_FORM, expiresAt: '  ' }, SANTIAGO),
    ).toEqual({
      slug: '',
      destinationUrl: '',
      title: '',
      expiresAt: undefined,
    });
  });

  it('[SUCCESS] reads the expiry in the panel time zone', () => {
    expect(
      toLinkInput(
        { ...EMPTY_LINK_FORM, expiresAt: '2026-12-17T10:00' },
        SANTIAGO,
      ).expiresAt,
    ).toBe(Date.UTC(2026, 11, 17, 13, 0));
  });
});

describe('linkFormValues', () => {
  const props = {
    id: 1,
    slug: Slug.create('promo'),
    destinationUrl: DestinationUrl.create('https://example.com/a'),
    isActive: true,
    createdAt: 0,
    updatedAt: 0,
  };
  const link = Link.fromProps(props);

  it('[SUCCESS] fills blanks for a link with no title or expiry', () => {
    expect(linkFormValues(link, SANTIAGO)).toEqual({
      slug: 'promo',
      destinationUrl: 'https://example.com/a',
      title: '',
      expiresAt: '',
    });
  });

  it('[SUCCESS] shows the expiry in the panel time zone', () => {
    const expiring = Link.fromProps({
      ...props,
      title: 'Promo',
      expiresAt: Date.UTC(2026, 11, 17, 13, 0),
    });

    expect(linkFormValues(expiring, SANTIAGO)).toMatchObject({
      title: 'Promo',
      expiresAt: '2026-12-17T10:00',
    });
  });
});

describe('parseNotice', () => {
  it.each([[undefined], [''], ['hacked'], ['Created']])(
    '[ERROR] ignores %j',
    value => {
      expect(parseNotice(value)).toBeUndefined();
    },
  );

  it('[SUCCESS] accepts a known notice', () => {
    expect(parseNotice('paused')).toBe('paused');
  });
});

describe('noticeHref', () => {
  it('[SUCCESS] encodes the slug', () => {
    expect(noticeHref('created', 'a&b')).toBe(
      '/admin?notice=created&slug=a%26b',
    );
  });
});
