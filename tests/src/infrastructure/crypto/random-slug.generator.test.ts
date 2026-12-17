import { describe, expect, it } from 'vitest';
import { Slug } from '../../../../src/domain/link/slug';
import {
  GENERATED_SLUG_LENGTH,
  RandomSlugGenerator,
  SLUG_ALPHABET,
} from '../../../../src/infrastructure/crypto/random-slug.generator';

describe('RandomSlugGenerator', () => {
  const generator = new RandomSlugGenerator();

  it('[ERROR] never uses look-alike characters', () => {
    expect(SLUG_ALPHABET).not.toMatch(/[0O1lI]/);
  });

  it('[SUCCESS] makes valid slugs of the configured length from the alphabet', () => {
    for (let i = 0; i < 200; i++) {
      const slug = generator.generate();

      expect(slug).toHaveLength(GENERATED_SLUG_LENGTH);
      expect([...slug].every(char => SLUG_ALPHABET.includes(char))).toBe(true);
      expect(() => Slug.create(slug)).not.toThrow();
    }
  });

  it('[SUCCESS] makes a different slug each time', () => {
    const slugs = new Set(
      Array.from({ length: 500 }, () => generator.generate()),
    );

    expect(slugs.size).toBe(500);
  });
});
