import { describe, expect, it } from 'vitest';
import {
  DestinationUrl,
  MAX_DESTINATION_URL_LENGTH,
} from '../../../../src/domain/link/destination-url';
import { InvalidDestinationUrlError } from '../../../../src/domain/shared/errors';

describe('DestinationUrl', () => {
  it.each(['not a url', '/relative/path', ''])(
    '[ERROR] rejects %j as not absolute',
    value => {
      expect(() => DestinationUrl.create(value)).toThrow(
        InvalidDestinationUrlError,
      );
    },
  );

  it.each([
    'javascript:alert(1)',
    'data:text/html,hi',
    'ftp://example.com',
    'mailto:a@b.c',
  ])('[ERROR] rejects the %j scheme', value => {
    expect(() => DestinationUrl.create(value)).toThrow(/not allowed/);
  });

  it('[ERROR] rejects a URL over the length limit', () => {
    const value = `https://example.com/${'a'.repeat(MAX_DESTINATION_URL_LENGTH)}`;

    expect(() => DestinationUrl.create(value)).toThrow(/limited to 2048/);
  });

  it('[SUCCESS] accepts and normalizes http(s) URLs', () => {
    expect(DestinationUrl.create('https://Example.com').value).toBe(
      'https://example.com/',
    );
    expect(DestinationUrl.create('http://example.com/a?b=1').toString()).toBe(
      'http://example.com/a?b=1',
    );
  });

  it('[SUCCESS] exposes a stable error code', () => {
    try {
      DestinationUrl.create('nope');
    } catch (error) {
      expect(error).toMatchObject({
        code: 'invalid-destination-url',
        name: 'InvalidDestinationUrlError',
      });
    }
  });
});
