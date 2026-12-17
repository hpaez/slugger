import type { MessageKey } from '../../../i18n/types/i18n.types';

/** Translated message for each field error code the use cases report. */
const FIELD_ERROR_MESSAGES: Readonly<Record<string, MessageKey>> = {
  'invalid-slug': 'error.invalid-slug',
  'slug-taken': 'error.slug-taken',
  'invalid-destination-url': 'error.invalid-destination-url',
  'invalid-title': 'error.invalid-title',
  'invalid-expiry': 'error.invalid-expiry',
};

/**
 * Finds the message for a field error code.
 *
 * @param code - Error code, e.g. `slug-taken`.
 * @returns The message key; unknown codes fall back to the form summary.
 */
export function fieldErrorMessage(code: string): MessageKey {
  return FIELD_ERROR_MESSAGES[code] ?? 'form.errors';
}
