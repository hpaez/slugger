import { describe, expect, it } from 'vitest';
import {
  parsePeriod,
  periodHref,
} from '../../../../../src/infrastructure/http/admin/period-query';

describe('parsePeriod', () => {
  it('[ERROR] falls back to all time for unknown values', () => {
    expect(parsePeriod('7y', 'tomorrow')).toEqual({
      windowId: 'all',
      anchor: 'last',
    });
    expect(parsePeriod()).toEqual({ windowId: 'all', anchor: 'last' });
  });

  it('[SUCCESS] reads a window and its anchor', () => {
    expect(parsePeriod('24h', 'creation')).toEqual({
      windowId: '24h',
      anchor: 'creation',
    });
  });
});

describe('periodHref', () => {
  it('[SUCCESS] leaves out the default values', () => {
    expect(
      periodHref('/admin/links/7', { windowId: 'all', anchor: 'creation' }),
    ).toBe('/admin/links/7');
    expect(
      periodHref('/admin/links/7', { windowId: '1h', anchor: 'last' }),
    ).toBe('/admin/links/7?window=1h');
    expect(
      periodHref('/admin/links/7', { windowId: '3mo', anchor: 'creation' }),
    ).toBe('/admin/links/7?window=3mo&anchor=creation');
  });
});
