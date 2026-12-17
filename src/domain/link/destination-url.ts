import { InvalidDestinationUrlError } from '../shared/errors';

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);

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
