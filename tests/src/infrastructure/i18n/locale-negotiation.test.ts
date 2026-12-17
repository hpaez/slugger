import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LOCALE,
  isLocale,
  negotiateLocale,
  resolveLocale,
} from '../../../../src/infrastructure/i18n/locale-negotiation';

describe('isLocale', () => {
  it.each([['de'], ['EN'], [''], [undefined], [1]])(
    '[ERROR] rejects %j',
    value => {
      expect(isLocale(value)).toBe(false);
    },
  );

  it.each([['en'], ['es']])('[SUCCESS] accepts %s', value => {
    expect(isLocale(value)).toBe(true);
  });
});

describe('negotiateLocale', () => {
  it.each([
    [undefined],
    [''],
    ['fr-FR,de;q=0.9'],
    ['es;q=0'],
    ['es;q=abc'],
    [' , ;q=1'],
  ])('[ERROR] falls back to English for %j', header => {
    expect(negotiateLocale(header)).toBe(DEFAULT_LOCALE);
  });

  it.each([
    ['es-CL,es;q=0.9,en;q=0.8', 'es'],
    ['en-US,en;q=0.9,es;q=0.8', 'en'],
    ['fr-FR,fr;q=0.9,es;q=0.5', 'es'],
    ['en;q=0.2,es;q=0.8', 'es'],
    ['es;q=0,en', 'en'],
    ['ES-mx', 'es'],
    ['es, en', 'es'],
  ])('[SUCCESS] picks the best match for %j', (header, expected) => {
    expect(negotiateLocale(header)).toBe(expected);
  });
});

describe('resolveLocale', () => {
  it('[ERROR] ignores an unsupported chosen language', () => {
    expect(resolveLocale('de', 'es-CL')).toBe('es');
  });

  it('[SUCCESS] prefers the chosen language over the browser', () => {
    expect(resolveLocale('es', 'en-US')).toBe('es');
  });

  it('[SUCCESS] uses the browser language when none was chosen', () => {
    expect(resolveLocale(undefined, 'es')).toBe('es');
  });
});
