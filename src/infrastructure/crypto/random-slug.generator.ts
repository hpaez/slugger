import type { SlugGenerator } from '../../application/ports/slug-generator';

/** Letters and digits without look-alikes (0/O, 1/l/I), so slugs are easy to read aloud. */
export const SLUG_ALPHABET =
  'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Length of generated slugs: 57^7 is about 2 × 10^12 possible values. */
export const GENERATED_SLUG_LENGTH = 7;

/** Largest byte value that maps evenly onto the alphabet (avoids modulo bias). */
const UNBIASED_LIMIT = 256 - (256 % SLUG_ALPHABET.length);

/** Adapter: random slugs from the Web Crypto random number generator. */
export class RandomSlugGenerator implements SlugGenerator {
  generate(): string {
    let slug = '';
    while (slug.length < GENERATED_SLUG_LENGTH) {
      for (const byte of crypto.getRandomValues(new Uint8Array(16))) {
        if (byte < UNBIASED_LIMIT && slug.length < GENERATED_SLUG_LENGTH) {
          slug += SLUG_ALPHABET[byte % SLUG_ALPHABET.length];
        }
      }
    }
    return slug;
  }
}
