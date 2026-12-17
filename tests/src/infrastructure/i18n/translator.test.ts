import { describe, expect, it } from 'vitest';
import { createTranslator } from '../../../../src/infrastructure/i18n/translator';

describe('createTranslator', () => {
  it('[ERROR] leaves a placeholder without a value as it is', () => {
    const t = createTranslator('en');

    expect(t('footer.version', { other: 1 })).toBe('Version {version}');
  });

  it('[SUCCESS] translates into the bound locale', () => {
    expect(createTranslator('en')('nav.links')).toBe('Links');
    expect(createTranslator('es')('nav.links')).toBe('Enlaces');
  });

  it('[SUCCESS] fills placeholders', () => {
    const t = createTranslator('es');

    expect(t('footer.version', { version: '1.2.3' })).toBe('Versión 1.2.3');
  });
});
