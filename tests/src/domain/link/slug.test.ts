import { describe, expect, it } from 'vitest';
import { Slug } from '../../../../src/domain/link/slug';
import { InvalidSlugError } from '../../../../src/domain/shared/errors';

describe('Slug', () => {
  it.each([
    '',
    '-start',
    '_start',
    'has space',
    'a/b',
    'ñandú',
    'x'.repeat(65),
  ])('[ERROR] rejects the invalid slug %j', value => {
    expect(() => Slug.create(value)).toThrow(InvalidSlugError);
  });

  it.each(['admin', 'ADMIN', 'healthz', 'assets'])(
    '[ERROR] rejects the reserved slug %j',
    value => {
      expect(() => Slug.create(value)).toThrow(/reserved/);
    },
  );

  it('[ERROR] parses an invalid slug as undefined', () => {
    expect(Slug.parse('bad slug')).toBeUndefined();
  });

  it.each(['a', 'launch', 'Black-Friday_2026', 'x'.repeat(64)])(
    '[SUCCESS] accepts %j',
    value => {
      expect(Slug.create(value).value).toBe(value);
    },
  );

  it('[SUCCESS] compares without regard to case', () => {
    expect(Slug.create('Launch').equals(Slug.create('launch'))).toBe(true);
    expect(Slug.create('launch').equals(Slug.create('launches'))).toBe(false);
  });

  it('[SUCCESS] prints its value', () => {
    expect(Slug.create('promo').toString()).toBe('promo');
  });
});
