import { describe, expect, it } from 'vitest';
import { en } from '../../../../../src/infrastructure/i18n/catalogs/en';
import { es } from '../../../../../src/infrastructure/i18n/catalogs/es';
import type { MessageKey } from '../../../../../src/infrastructure/i18n/types/i18n.types';

const keys = Object.keys(en) as MessageKey[];

/**
 * Lists the placeholders of a message.
 *
 * @param message - The message text.
 * @returns Its `{name}` placeholders, sorted.
 */
function placeholders(message: string): string[] {
  return (message.match(/\{\w+\}/g) ?? []).sort();
}

describe('message catalogs', () => {
  it('[ERROR] Spanish defines no key that English lacks', () => {
    expect(Object.keys(es).sort()).toEqual([...keys].sort());
  });

  it.each(keys)('[ERROR] %s uses the same placeholders in Spanish', key => {
    expect(placeholders(es[key])).toEqual(placeholders(en[key]));
  });

  it.each(keys)('[SUCCESS] %s has text in every language', key => {
    expect(en[key].trim()).not.toBe('');
    expect(es[key].trim()).not.toBe('');
  });
});
