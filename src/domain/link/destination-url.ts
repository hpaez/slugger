import { InvalidDestinationUrlError } from '../shared/errors';

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);

/** Longest destination accepted; longer URLs break in many browsers and tools. */
export const MAX_DESTINATION_URL_LENGTH = 2048;

/**
 * Where a short link sends visitors. Only absolute http(s) URLs are allowed, so a link can
 * never run `javascript:` or open other schemes.
 */
export class DestinationUrl {
  private constructor(readonly value: string) {}

  /**
   * Creates a destination URL.
   *
   * @throws InvalidDestinationUrlError when the value is not an absolute http(s) URL.
   */
  static create(value: string): DestinationUrl {
    if (value.length > MAX_DESTINATION_URL_LENGTH) {
      throw new InvalidDestinationUrlError(
        `URLs are limited to ${MAX_DESTINATION_URL_LENGTH.toString()} characters`,
      );
    }
    let url: URL;
    try {
      url = new URL(value);
    } catch {
      throw new InvalidDestinationUrlError(`"${value}" is not an absolute URL`);
    }
    if (!ALLOWED_PROTOCOLS.has(url.protocol)) {
      throw new InvalidDestinationUrlError(
        `"${url.protocol}" URLs are not allowed`,
      );
    }
    return new DestinationUrl(url.toString());
  }

  toString(): string {
    return this.value;
  }
}
