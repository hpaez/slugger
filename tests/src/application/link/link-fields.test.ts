import { describe, expect, it } from 'vitest';
import { collect } from '../../../../src/application/link/link-fields';
import type { LinkFieldErrors } from '../../../../src/application/link/types/manage-link.types';
import { InvalidSlugError } from '../../../../src/domain/shared/errors';

describe('collect', () => {
  it('[ERROR] lets errors that are not domain rules surface', () => {
    expect(() =>
      collect({}, 'slug', () => {
        throw new TypeError('bug');
      }),
    ).toThrow(TypeError);
  });

  it('[ERROR] keeps the first error of a field', () => {
    const errors: LinkFieldErrors = { slug: 'slug-taken' };

    collect(errors, 'slug', () => {
      throw new InvalidSlugError('bad');
    });

    expect(errors).toEqual({ slug: 'slug-taken' });
  });

  it('[SUCCESS] returns the result of a passing validation', () => {
    const errors: LinkFieldErrors = {};

    expect(collect(errors, 'title', () => 'ok')).toBe('ok');
    expect(errors).toEqual({});
  });
});
