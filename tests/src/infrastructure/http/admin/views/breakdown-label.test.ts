import { describe, expect, it } from 'vitest';
import { breakdownLabel } from '../../../../../../src/infrastructure/http/admin/views/breakdown-label';
import { createTranslator } from '../../../../../../src/infrastructure/i18n/translator';

const en = createTranslator('en');
const es = createTranslator('es');

describe('breakdownLabel', () => {
  it('[ERROR] explains a missing value', () => {
    expect(breakdownLabel('country', undefined, 'en', en)).toBe('Unknown');
    expect(breakdownLabel('referrer', undefined, 'es', es)).toBe(
      'Directo u oculto',
    );
  });

  it('[ERROR] keeps values it cannot name as they are', () => {
    expect(breakdownLabel('country', 'XX', 'en', en)).toBe('XX');
    expect(breakdownLabel('language', '!!', 'en', en)).toBe('!!');
    expect(breakdownLabel('device', 'fridge', 'en', en)).toBe('fridge');
    expect(breakdownLabel('city', 'Nowhere, ?', 'en', en)).toBe('Nowhere, ?');
  });

  it('[SUCCESS] names countries, cities and languages in the page language', () => {
    expect(breakdownLabel('country', 'CL', 'es', es)).toBe('Chile');
    expect(breakdownLabel('country', 'DE', 'es', es)).toBe('Alemania');
    expect(breakdownLabel('city', 'Munich, DE', 'en', en)).toBe(
      'Munich, Germany',
    );
    expect(breakdownLabel('language', 'es-CL', 'en', en)).toBe(
      'Spanish (Chile)',
    );
  });

  it('[SUCCESS] translates device types and keeps other values', () => {
    expect(breakdownLabel('device', 'mobile', 'es', es)).toBe('Móvil');
    expect(breakdownLabel('browser', 'Firefox', 'es', es)).toBe('Firefox');
  });
});
