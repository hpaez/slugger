import { describe, expect, it } from 'vitest';
import { clipText } from '../../../../src/domain/click/click-text-limits';

describe('clipText', () => {
  it('[ERROR] shortens a text over the limit', () => {
    expect(clipText('abcdef', 4)).toBe('abcd');
  });

  it('[ERROR] does not split an emoji at the limit', () => {
    expect(clipText('abc😀', 4)).toBe('abc');
  });

  it.each([undefined, '', 'abcd', 'ab😀'])(
    '[SUCCESS] keeps %j, which fits',
    text => {
      expect(clipText(text, 4)).toBe(text);
    },
  );
});
